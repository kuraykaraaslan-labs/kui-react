// Builds ../world-map.json for the WorldMap component: { source, viewBox, w, h, shapes: [[alpha2, d]], dots: [[alpha2, x, y]] }
// from Natural Earth (public domain) via world-atlas (ISC): countries-110m.json and countries-50m.json from the
// world-atlas package, plus codes.json, an array of [alpha2, alpha3, numeric] ISO 3166-1 rows.
// Usage: node modules/ui/WorldMap/scripts/build-world-map.mjs <dir with countries-110m.json, countries-50m.json, codes.json> modules/ui/WorldMap/world-map.json
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [dir, out] = process.argv.slice(2)
const load = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))
const codes = load('codes.json')
const byNum = new Map(codes.map(([a2, , num]) => [num, a2.toLowerCase()]))
const byName = { Kosovo: 'xk', 'N. Cyprus': 'cy', Somaliland: 'so' }

// Equal Earth projection (Šavrič, Patterson, Jenny 2018).
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2
function project(lon, lat) {
  const l = (lon * Math.PI) / 180, p = (lat * Math.PI) / 180
  const t = Math.asin(M * Math.sin(p)), t2 = t * t, t6 = t2 * t2 * t2
  const x = (l * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
  const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
  return [x, y]
}
const XMAX = project(180, 0)[0], YMAX = project(0, 90)[1]
const W = 1000, S = W / (2 * XMAX)
const YTOP = YMAX, YBOT = -project(0, -58)[1] // crop below 58°S (Antarctica dropped)
const H = Math.round((YTOP + YBOT) * S)
const px = (lon, lat) => { const [x, y] = project(lon, lat); return [(x + XMAX) * S, (YTOP - y) * S] }

function decodeArcs(topo) {
  const { scale, translate } = topo.transform
  return topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]] }) })
}
function rings(geom, arcs) {
  const ring = (ids) => { const pts = []; ids.forEach((i, n) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; pts.push(...(n ? a.slice(1) : a)) }); return pts }
  if (geom.type === 'Polygon') return geom.arcs.map(ring)
  if (geom.type === 'MultiPolygon') return geom.arcs.flatMap((poly) => poly.map(ring))
  return []
}
const r1 = (v) => Math.round(v * 10) / 10
// A ring that jumps across the antimeridian (Russia, Fiji): move its western points east and clamp at 180°.
function unwrap(r) {
  let jumps = false
  for (let i = 1; i < r.length; i++) if (Math.abs(r[i][0] - r[i - 1][0]) > 180) { jumps = true; break }
  if (!jumps) return r
  const east = r.filter(([lon]) => lon > 0).length >= r.length / 2
  return r.map(([lon, lat]) => east ? [lon < 0 ? 180 : lon, lat] : [lon > 0 ? -180 : lon, lat])
}
function pathOf(rs) {
  let d = ''
  for (const raw of rs) {
    const r = unwrap(raw)
    let last = null, seg = ''
    let count = 0
    for (const [lon, lat] of r) {
      const [x, y] = px(lon, lat).map(r1)
      if (last && last[0] === x && last[1] === y) continue
      seg += (count ? 'L' : 'M') + x + ' ' + y
      last = [x, y]; count++
    }
    if (count >= 3) d += seg + 'Z'
  }
  return d.replace(/L/g, ' ').replace(/ -/g, '-')
}
function area(r) { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a / 2 }
function centroid(rs) {
  const big = rs.map((r) => r.map(([lon, lat]) => px(lon, lat))).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0]
  let cx = 0, cy = 0; for (const [x, y] of big) { cx += x; cy += y }
  return [r1(cx / big.length), r1(cy / big.length)]
}
const key = (g) => byNum.get(g.id) ?? byName[g.properties?.name] ?? ''

const t110 = load('countries-110m.json'), a110 = decodeArcs(t110)
const shapes = new Map()
for (const g of t110.objects.countries.geometries) {
  if (g.id === '010') continue // Antarctica
  const k = key(g), d = pathOf(rings(g, a110))
  if (!d) continue
  shapes.set(k || '_' + shapes.size, (shapes.get(k) ?? '') + d)
}
const t50 = load('countries-50m.json'), a50 = decodeArcs(t50)
const dots = []
for (const g of t50.objects.countries.geometries) {
  const k = key(g)
  if (!k || shapes.has(k) || g.id === '010') continue
  const rs = rings(g, a50); if (!rs.length) continue
  const [x, y] = centroid(rs); if (y > H) continue
  dots.push([k, x, y])
}
const json = { source: 'Natural Earth 1:110m and 1:50m (public domain) via world-atlas 2.0.2 (ISC), Equal Earth projection', viewBox: `0 0 ${W} ${H}`, w: W, h: H, shapes: [...shapes].map(([k, d]) => [k.startsWith('_') ? '' : k, d]), dots: dots.sort((a, b) => a[0].localeCompare(b[0])) }
writeFileSync(out, JSON.stringify(json))
console.log(`shapes ${json.shapes.length}, dots ${dots.length}, ${H}px high, ${(JSON.stringify(json).length / 1024).toFixed(1)} KB`)
console.log('no code:', t110.objects.countries.geometries.filter((g) => !key(g)).map((g) => g.properties.name).join(', '))
