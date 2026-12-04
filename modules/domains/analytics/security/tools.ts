import type { SecurityActivityItem, SecurityFleetSite, SecurityScanRun } from './types'

/* =========================================================
   Pure helpers for the activity log, the scans and the blocking settings. The address and pattern rules mirror the
   WordPress port (kui-shield GeoPolicy::nets, BlockPolicy::agents), so what the view accepts is what the host saves.
========================================================= */

/** The group of an activity action: the part before the first dot (`user.role` → `user`). */
export function activityGroup(action: string): string {
  const i = action.indexOf('.')
  return i < 0 ? action : action.slice(0, i)
}

/** Lines of an activity log in one group ('' = all), newest first. */
export function filterActivity(items: SecurityActivityItem[], group: string): SecurityActivityItem[] {
  return items.filter((r) => group === '' || activityGroup(r.action) === group).slice().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
}

const V4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

/** Whether a text is an IPv6 address (full, compressed or with an IPv4 tail). */
export function isIpv6(s: string): boolean {
  if (!/^[0-9a-fA-F:.]+$/.test(s) || !s.includes(':')) return false
  const parts = s.split('::')
  if (parts.length > 2) return false
  const groups = (p: string) => (p === '' ? [] : p.split(':'))
  const all = [...groups(parts[0]), ...(parts.length === 2 ? groups(parts[1]) : [])]
  let n = 0
  for (let i = 0; i < all.length; i++) {
    const g = all[i]
    if (i === all.length - 1 && g.includes('.')) {
      if (!V4.test(g)) return false
      n += 2
    } else if (/^[0-9a-fA-F]{1,4}$/.test(g)) n += 1
    else return false
  }
  return parts.length === 2 ? n < 8 : n === 8
}

/** Whether a text is an address or a range (`203.0.113.7`, `198.51.100.0/24`, `2001:db8::/32`). */
export function isNet(s: string): boolean {
  const [ip, bits, extra] = s.split('/')
  if (extra !== undefined) return false
  const v4 = V4.test(ip)
  if (!v4 && !isIpv6(ip)) return false
  if (bits === undefined) return true
  return /^\d{1,3}$/.test(bits) && Number(bits) <= (v4 ? 32 : 128)
}

/** Addresses and ranges from free text (lines, spaces, commas): the valid ones, unique, and the lines that are not. */
export function parseNets(text: string): { nets: string[]; invalid: string[] } {
  const nets: string[] = []
  const invalid: string[] = []
  for (const raw of text.split(/[\s,;]+/)) {
    const p = raw.trim()
    if (!p) continue
    if (isNet(p)) {
      if (!nets.includes(p)) nets.push(p)
    } else if (!invalid.includes(p)) invalid.push(p)
  }
  return { nets, invalid }
}

/** User-agent patterns from free text, one per line: trimmed, lower case, 3 to 200 characters, unique. */
export function parseAgents(text: string): string[] {
  const out: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim().toLowerCase()
    if (l.length >= 3 && l.length <= 200 && !out.includes(l)) out.push(l)
  }
  return out
}

const v4num = (ip: string) => ip.split('.').reduce((n, o) => n * 256 + Number(o), 0)

/** Whether an address is inside one of the listed addresses or ranges (IPv4 ranges; IPv6 by exact address). */
export function netsContain(ip: string, nets: string[]): boolean {
  if (!ip) return false
  for (const net of nets) {
    const [base, bits] = net.split('/')
    if (V4.test(ip) && V4.test(base)) {
      const b = bits === undefined ? 32 : Number(bits)
      const size = 2 ** (32 - b)
      if (Math.floor(v4num(ip) / size) === Math.floor(v4num(base) / size)) return true
    } else if (bits === undefined && ip.toLowerCase() === base.toLowerCase()) return true
  }
  return false
}

/** Country codes from free text ("ru, KP ir"): two letters, upper case, unique, sorted (XX never). */
export function parseCountries(text: string): string[] {
  const out = new Set<string>()
  for (const raw of text.split(/[\s,;]+/)) {
    const c = raw.trim().toUpperCase()
    if (/^[A-Z]{2}$/.test(c) && c !== 'XX') out.add(c)
  }
  return [...out].sort()
}

export type ScanState = 'never' | 'clean' | 'findings'

/** A scan's state: never run, clean, or with findings. */
export function scanState(run: SecurityScanRun | undefined): ScanState {
  if (!run || !run.at) return 'never'
  return run.findings.length ? 'findings' : 'clean'
}

export type FleetState = 'ok' | 'off' | 'warning' | 'critical' | 'unreachable'

/** A site's state on the fleet line: unreachable first, then its own tone; scan findings make an ok site a warning. */
export function fleetState(site: SecurityFleetSite): FleetState {
  if (!site.reachable) return 'unreachable'
  if (site.tone === 'ok' && site.scans.some((s) => s.findings > 0)) return 'warning'
  return site.tone
}

const SEVERITY: Record<FleetState, number> = { unreachable: 0, critical: 1, warning: 2, off: 3, ok: 4 }

/** Sites, the ones that need attention first (unreachable, critical, warning, not reporting, fine), then by name. */
export function sortFleet(sites: SecurityFleetSite[]): SecurityFleetSite[] {
  return sites.slice().sort((a, b) => SEVERITY[fleetState(a)] - SEVERITY[fleetState(b)] || a.name.localeCompare(b.name))
}

/** How many sites are in each state. */
export function fleetCounts(sites: SecurityFleetSite[]): Record<FleetState, number> {
  const out: Record<FleetState, number> = { ok: 0, off: 0, warning: 0, critical: 0, unreachable: 0 }
  for (const s of sites) out[fleetState(s)]++
  return out
}
