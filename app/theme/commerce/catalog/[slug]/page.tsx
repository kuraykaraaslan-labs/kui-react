import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFileInvoice,
  faFilePdf,
  faHeadset,
  faListCheck,
  faShieldHalved,
  faTruckFast,
  faArrowRight,
  faArrowUpRightFromSquare,
  faBook,
} from '@fortawesome/free-solid-svg-icons';
import { buildPageTitle, THEME_TITLES } from '@/libs/config/showcase.config';
import { Breadcrumb } from '@/modules/ui/Breadcrumb';
import { Button } from '@/modules/ui/Button';
import { ProductImageGallery } from '@/modules/domains/commerce/product/ProductImageGallery';
import { ProductKeyFacts } from '@/modules/domains/commerce/product/ProductKeyFacts';
import { ProductLifecycleBadge } from '@/modules/domains/commerce/product/ProductLifecycleBadge';
import { ProductCertificationList } from '@/modules/domains/commerce/product/ProductCertificationList';
import { ProductSectionNav } from '@/modules/domains/commerce/product/ProductSectionNav';
import { ProductSpecTable } from '@/modules/domains/commerce/product/ProductSpecTable';
import { ProductDownloadList } from '@/modules/domains/commerce/product/ProductDownloadList';
import { ProductOrderingTable } from '@/modules/domains/commerce/product/ProductOrderingTable';
import { CATALOG_PRODUCTS } from '../catalog.data';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return CATALOG_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = CATALOG_PRODUCTS.find((p) => p.slug === slug);
  return { title: buildPageTitle(product?.name ?? slug, THEME_TITLES['commerce']) };
}

/** A section of the long page: an anchor the section menu links to, scrolled into view below the sticky bars. */
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32 border-t border-border pt-10">
      <h2 id={`${id}-title`} className="mb-5 text-xl font-bold text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

/**
 * B2B / industrial catalogue product page: what a hardware maker's buyer (an engineer, a system integrator, a
 * purchaser) needs on one page: key facts, the full specification, every document, the order codes, the approvals and
 * a way to ask for a quote. No price and no cart: the quote list collects products for one request.
 */
export default async function CatalogProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = CATALOG_PRODUCTS.find((p) => p.slug === slug);
  if (!product) notFound();

  const datasheet = product.documents.find((d) => d.kind === 'DATASHEET');
  const sections = [
    { id: 'overview', label: 'Overview' },
    { id: 'specifications', label: 'Specifications' },
    { id: 'downloads', label: 'Downloads' },
    { id: 'ordering', label: 'Ordering' },
    { id: 'certifications', label: 'Certifications' },
    { id: 'use-cases', label: 'Use cases' },
  ];

  return (
    <div className="min-h-screen bg-surface-base">
      <div className="mx-auto max-w-7xl px-6 py-6">
        <Breadcrumb
          items={[
            { label: 'Home', href: '/theme/commerce' },
            { label: 'Products', href: '/theme/commerce/products' },
            { label: product.category.label, href: product.category.href },
            { label: product.model },
          ]}
          maxItems={4}
          className="mb-6"
        />

        {/* ── Hero: pictures | name, facts, actions ── */}
        <div className="grid gap-10 lg:grid-cols-2">
          <ProductImageGallery images={product.images} thumbsVisible={4} />

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <a href={product.category.href} className="text-sm font-medium text-primary hover:underline">
                {product.category.label}
              </a>
              <ProductLifecycleBadge status={product.lifecycle} compact />
            </div>

            <div>
              <h1 className="text-3xl font-bold leading-tight text-text-primary">{product.name}</h1>
              <p className="mt-1 text-sm text-text-secondary">
                Model <span className="font-mono font-semibold text-text-primary">{product.model}</span>
                {' · '}
                {product.orderCodes.length} order codes
              </p>
            </div>

            <p className="text-sm leading-relaxed text-text-secondary">{product.summary}</p>

            <ProductKeyFacts facts={product.keyFacts} columns={2} />

            <ProductCertificationList certifications={product.certifications} variant="badges" aria-label="Certifications" />

            <div className="flex flex-wrap gap-3 border-t border-border pt-5">
              <Button as="a" href="#quote" variant="primary" size="lg" iconLeft={<FontAwesomeIcon icon={faFileInvoice} className="h-4 w-4" />}>
                Request a quote
              </Button>
              <Button as="a" href="#quote-list" variant="outline" size="lg" iconLeft={<FontAwesomeIcon icon={faListCheck} className="h-4 w-4" />}>
                Add to quote list
              </Button>
              {datasheet && (
                <Button as="a" href={datasheet.href} variant="ghost" size="lg" iconLeft={<FontAwesomeIcon icon={faFilePdf} className="h-4 w-4" />}>
                  Datasheet <span className="text-xs font-normal text-text-secondary">PDF · {datasheet.size}</span>
                </Button>
              )}
              {product.docsUrl && (
                <Button
                  as="a"
                  href={product.docsUrl}
                  target="_blank"
                  rel="noopener"
                  variant="ghost"
                  size="lg"
                  iconLeft={<FontAwesomeIcon icon={faBook} className="h-4 w-4" />}
                  iconRight={<FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3.5 w-3.5" />}
                >
                  Documentation<span className="sr-only"> (opens in a new tab)</span>
                </Button>
              )}
            </div>

            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-text-secondary">
              <li className="flex items-center gap-1.5"><FontAwesomeIcon icon={faShieldHalved} className="h-3.5 w-3.5" aria-hidden="true" />{product.warranty}</li>
              <li className="flex items-center gap-1.5"><FontAwesomeIcon icon={faTruckFast} className="h-3.5 w-3.5" aria-hidden="true" />{product.leadTime}</li>
              <li className="flex items-center gap-1.5"><FontAwesomeIcon icon={faHeadset} className="h-3.5 w-3.5" aria-hidden="true" />Engineering support</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── The rest of the page: one document, a sticky menu over it ── */}
      <div className="mx-auto mt-10 max-w-7xl px-6">
        <ProductSectionNav sections={sections} top={64} label="Product sections" />
      </div>

      <div className="mx-auto max-w-7xl space-y-12 px-6 py-10">
        <Section id="overview" title="Overview">
          <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-text-secondary">
            {product.overview.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {product.features.map((f) => (
              <li key={f.title} className="rounded-xl border border-border bg-surface-raised p-4">
                <p className="text-sm font-semibold text-text-primary">{f.title}</p>
                <p className="mt-1 text-sm text-text-secondary">{f.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="specifications" title="Specifications">
          <ProductSpecTable groups={product.specs} columns={2} />
        </Section>

        <Section id="downloads" title="Downloads">
          <ProductDownloadList documents={product.documents} grouped />
        </Section>

        <Section id="ordering" title="Ordering information">
          <ProductOrderingTable
            variants={product.orderCodes}
            columns={product.orderColumns}
            current={product.orderCodes[0]?.code}
            note="Other band sets, housings and custom firmware are available for project quantities. Ask for a quote with your requirements."
          />
        </Section>

        <Section id="certifications" title="Certifications">
          <ProductCertificationList certifications={product.certifications} />
        </Section>

        <Section id="use-cases" title="Use cases and accessories">
          <ul className="grid gap-4 sm:grid-cols-3">
            {product.useCases.map((u) => (
              <li key={u.title}>
                <a
                  href={u.href}
                  className="group block h-full rounded-xl border border-border p-4 transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <p className="flex items-center justify-between text-sm font-semibold text-text-primary">
                    {u.title}
                    <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5 text-text-secondary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </p>
                  <p className="mt-1 text-sm text-text-secondary">{u.text}</p>
                </a>
              </li>
            ))}
          </ul>
          <h3 className="mb-3 mt-8 text-xs font-semibold uppercase tracking-wide text-text-secondary">Accessories</h3>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {product.accessories.map((a) => (
              <li key={a.code} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <a href={a.href} className="font-medium text-text-primary hover:underline">{a.name}</a>
                <code className="font-mono text-xs text-text-secondary">{a.code}</code>
              </li>
            ))}
          </ul>
        </Section>

        {/* ── Help band ── */}
        <section id="quote" className="flex flex-col items-start gap-4 rounded-2xl bg-surface-raised p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-primary">Not sure which variant you need?</h2>
            <p className="mt-1 text-sm text-text-secondary">Tell us about your devices and network. An engineer replies within one working day.</p>
          </div>
          <Button as="a" href="#quote" variant="primary" iconLeft={<FontAwesomeIcon icon={faHeadset} className="h-4 w-4" />}>
            Talk to an engineer
          </Button>
        </section>
      </div>
    </div>
  );
}
