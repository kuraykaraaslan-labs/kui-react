'use client';
import { memo, type ComponentType } from 'react';
import { cn } from '@/libs/utils/cn';
import { FaqAccordion } from '@/modules/domains/landing/faq/FaqAccordion';
import { FeatureGrid } from '@/modules/domains/landing/feature/FeatureGrid';
import { HeroSection } from '@/modules/domains/landing/hero/HeroSection';
import { OpeningHours } from '@/modules/domains/landing/hours/OpeningHours';
import { HowItWorksSection } from '@/modules/domains/landing/how-it-works/HowItWorksSection';
import { NewsletterSignup } from '@/modules/domains/landing/newsletter/NewsletterSignup';
import { PricingGrid } from '@/modules/domains/landing/pricing/PricingGrid';
import { StatsBar } from '@/modules/domains/landing/stat/StatsBar';
import { TestimonialGrid } from '@/modules/domains/landing/testimonial/TestimonialGrid';
import type { PlanInterval } from '@/modules/domains/landing/types';
import type { Block, BlockType } from './page';
import { PICTURE } from './pictures';
import { W, week, type Lang } from './words';

type Words = (typeof W)['en']['draw'];
type Item = Record<string, string> & { price?: unknown; popular?: unknown };
/** A block's settings as its component reads them; `page.ts` has checked them against the schema. */
type Settings = Record<string, string> & { items: Item[] };
type Drawing = ComponentType<{ id: string; p: Settings; w: Words }>;

const link = (label: string) => (label ? { label, href: '#' } : undefined);
const head = (p: Settings) => ({ eyebrow: p.small || undefined, title: p.title, subtitle: p.text || undefined });
const picture = (name: string) => PICTURE[name as keyof typeof PICTURE] as string | undefined;

/** Every type and the component that draws it: a new block is one line here and one schema in words.ts. */
const REGISTRY: Record<BlockType, Drawing> = {
  hero: ({ p }) => <HeroSection hero={{ eyebrow: p.small || undefined, headline: p.title, subheadline: p.text || undefined, primaryCta: link(p.button), secondaryCta: link(p.second), image: picture(p.picture) }} />,
  features: ({ id, p }) => <FeatureGrid {...head(p)} layout={p.layout as 'card'} columns={Number(p.columns) as 2 | 3 | 4} features={p.items.map((x, i) => ({ featureId: `${id}-${i}`, title: x.title, description: x.text, icon: x.icon }))} />,
  steps: ({ id, p }) => <HowItWorksSection {...head(p)} layout={p.layout as 'horizontal'} steps={p.items.map((x, i) => ({ stepId: `${id}-${i}`, order: i + 1, title: x.title, description: x.text }))} />,
  stats: ({ id, p }) => { const stats = p.items.map((x, i) => ({ statId: `${id}-${i}`, value: x.value, label: x.label })); return p.look === 'cards' ? <div className="mx-auto max-w-6xl px-6 py-10"><StatsBar variant="cards" stats={stats} /></div> : <StatsBar stats={stats} />; },
  voices: ({ id, p }) => <TestimonialGrid {...head(p)} testimonials={p.items.map((x, i) => ({ testimonialId: `${id}-${i}`, quote: x.quote, authorName: x.name, authorTitle: x.role }))} />,
  prices: ({ id, p, w }) => <PricingGrid {...head(p)} locale={w.locale} labels={{ popular: w.popular, monthly: w.monthly, once: w.once }} plans={p.items.map((x, i) => ({ planId: `${id}-${i}`, name: x.name, description: x.text || undefined, price: Number(x.price) || 0, currency: w.currency, interval: x.every as PlanInterval, isPopular: x.popular === true, cta: link(x.button), features: [...new Set(x.points.split('\n').map((s) => s.trim()).filter(Boolean))] }))} />,
  questions: ({ id, p }) => <FaqAccordion {...head(p)} items={p.items.map((x, i) => ({ faqId: `${id}-${i}`, question: x.question, answer: x.answer }))} />,
  hours: ({ p, w }) => <section className="mx-auto max-w-xl px-6 py-16"><OpeningHours title={p.title} hours={week(p.from, p.to, (p.sunday as unknown) === true)} showStatus={(p.status as unknown) === true} note={p.note || undefined} labels={w.hours} /></section>,
  newsletter: ({ p, w }) => <div className="px-6 py-16"><NewsletterSignup title={p.title} subtitle={p.text || undefined} labels={{ ...w.news, ...(p.button ? { button: p.button } : {}) }} onSubscribe={() => true} /></div>,
  // The demo's own three: what a project adds beside the library's.
  text: ({ p }) => <section className={cn('mx-auto max-w-3xl px-6 py-16', p.align === 'centre' && 'text-center')}>{p.title && <h2 className="text-3xl font-bold tracking-tight text-text-primary">{p.title}</h2>}{p.text && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-text-secondary">{p.text}</p>}</section>,
  image: ({ p }) => <figure className={p.width === 'full' ? '' : 'mx-auto max-w-6xl px-6 py-10'}><img src={picture(p.picture)} alt={p.caption} className={cn('w-full object-cover', p.width === 'full' ? 'max-h-[32rem]' : 'max-h-[36rem] rounded-2xl')} />{p.caption && <figcaption className="px-6 py-3 text-center text-sm text-text-secondary">{p.caption}</figcaption>}</figure>,
  call: ({ p }) => {
    const brand = p.tone === 'brand';
    return (
      <section className={cn('px-6 py-16 text-center', brand ? 'bg-primary text-primary-fg' : 'bg-surface-raised text-text-primary')}>
        <h2 className="text-3xl font-bold tracking-tight">{p.title}</h2>
        {p.text && <p className={cn('mx-auto mt-3 max-w-xl', !brand && 'text-text-secondary')}>{p.text}</p>}
        {p.button && <a href="#" className={cn('mt-6 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus', brand ? 'bg-surface-base text-text-primary' : 'bg-primary text-primary-fg')}>{p.button}</a>}
      </section>
    );
  },
};

/** One block of the page. Drawn again only when its own settings change. */
export const Draw = memo(function Draw({ block, lang }: { block: Block; lang: Lang }) {
  const Kind = REGISTRY[block.type];
  return <Kind id={block.id} p={block.props as Settings} w={W[lang].draw} />;
});
