'use client';
import { useState } from 'react';
import { PromoBanner } from '@/modules/domains/landing/promo/PromoBanner';
import { PromoTicket } from '@/modules/domains/landing/promo/PromoTicket';
import { PromoImageDialog } from '@/modules/domains/landing/promo/PromoImageDialog';
import { PromoTicketDialog } from '@/modules/domains/landing/promo/PromoTicketDialog';
import { Button } from '@/modules/ui/Button';
import { PricingPlanCard } from '@/modules/domains/landing/pricing/PricingPlanCard';
import type { ImagePromo, Promo, TicketPromo } from '@/modules/domains/landing/types';
import type { ShowcaseComponent } from '../showcase.types';

// A fixed end date keeps the server and client renders equal; the countdown ticks on the client.
const ENDS_AT = '2027-01-01T00:00:00Z';

const IMAGE = '/assets/img/screenshot-landing.png';

const SUMMER: Promo = {
  id: 'summer-2026',
  eyebrow: 'Summer sale',
  headline: '20% off your first year',
  body: 'Every yearly plan, for new workspaces. Ends at midnight on 31 December.',
  cta: { label: 'See plans', href: '#pricing' },
  image: { src: IMAGE, alt: '' },
  endsAt: ENDS_AT,
  couponCode: 'SUMMER20',
};

const EXPO: TicketPromo = {
  id: 'industry-expo-2027',
  tag: 'Trade show',
  eyebrow: 'Industry Expo 2027',
  headline: 'See the platform live at stand 317',
  body: 'Come to our stand in Hall 4. What you can see there:',
  points: ['Live dashboards and 2D or 3D SCADA screens', 'Devices connected over MQTT, LoRaWAN or HTTP', 'Rules and alarms that act before small problems grow'],
  details: [
    { label: 'Dates', values: ['3–4 February 2027'] },
    { label: 'Venue', values: ['Expo Centre, Hall 4'] },
    { label: 'Hall hours', values: ['3 Feb 08:30–18:00', '4 Feb 09:00–16:00'] },
  ],
  cta: { label: 'Book a meeting', href: '#contact' },
  secondaryCta: { label: 'Free expo pass', href: 'https://example.org/pass', external: true },
  stub: { label: 'Stand', big: '317', pill: '3–4 Feb 2027', line: 'Hall 4', link: { label: 'Explore the platform', href: '#platform' } },
  event: { starts: '2027-02-03', ends: '2027-02-04', place: 'Expo Centre, Hall 4', label: 'Add to calendar' },
};

const LOGO = <span className="text-lg font-bold tracking-tight">acme</span>;

const FUAR: TicketPromo = {
  id: 'fuar-2027',
  tag: 'Fuar',
  eyebrow: 'Sanayi Fuarı 2027',
  headline: 'Londra’da standa bekliyoruz',
  body: 'Cihazlarımızı elinize alın, verilerinin canlı aktığını görün.',
  details: [
    { label: 'Tarih', values: ['3–4 Şubat 2027'] },
    { label: 'Salon saatleri', values: ['3 Şub 08.30–18.00', '4 Şub 09.00–16.00'] },
  ],
  cta: { label: 'Görüşme planlayın', href: '#iletisim' },
  stub: { label: 'Stant', big: '317', pill: '3–4 Şub 2027', line: 'Londra' },
  event: { starts: '2027-02-03', ends: '2027-02-04', label: 'Takvime ekle' },
  pattern: 'plain',
};

function TicketDialogDemo({ ticket = EXPO, label = 'Open the ticket popup', closeLabel }: { ticket?: TicketPromo; label?: string; closeLabel?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      <PromoTicketDialog open={open} onClose={() => setOpen(false)} ticket={ticket} logo={LOGO} closeLabel={closeLabel} />
    </>
  );
}

function ImageDialogDemo({ promo, label }: { promo: ImagePromo; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      <PromoImageDialog open={open} onClose={() => setOpen(false)} promo={promo} />
    </>
  );
}

export function buildLandingPromoData(): ShowcaseComponent[] {
  return [
    {
      id: 'landing-promo-banner',
      title: 'PromoBanner',
      category: 'Domain',
      abbr: 'Pm',
      description:
        'A time-boxed campaign in three layouts: `banner` (image beside the text, stacks on phones, image box keeps its aspect ratio so a late banner does not shift the page), `strip` (a one-line top bar, closable through `onDismiss`) and `ribbon` (a badge for pricing cards). Eyebrow, headline, body, a button, a Countdown to `endsAt` and a coupon code with a copy button, in the primary, success, warning, info or neutral tone.',
      filePath: 'modules/domains/landing/promo/PromoBanner.tsx',
      since: '2026-11',
      whenToUse: 'Marketing campaigns and limited offers on a public site: above the header, between sections, on a pricing plan.',
      whenNotToUse: 'Product or system notices (use AlertBanner or AnnouncementBar), cookie or consent notices.',
      composes: ['button', 'badge', 'countdown'],
      relatedTo: ['landing-announcement-bar', 'landing-pricing-plan-card', 'landing-hero-section'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['Region (banner, strip)', 'Timer (aria-live off)', 'Status (copied)'],
        notes: 'The banner is a section named by its heading; the strip a region named by its headline. The close and copy buttons have names; a copy is announced through a polite status line.',
      },
      designTokens: ['--primary-subtle', '--success-subtle', '--warning-subtle', '--info-subtle', '--surface-raised', '--border-strong', '--text-primary', '--text-secondary'],
      sourceCode: `import { PromoBanner } from '@/modules/domains/landing';

<PromoBanner promo={campaign} />
<PromoBanner promo={campaign} layout="strip" onDismiss={() => remember(campaign.id)} />
<PromoBanner promo={{ headline: 'Summer: −20% first year' }} layout="ribbon" tone="warning" />`,
      variants: [
        {
          title: 'Banner (image, countdown, coupon)',
          layout: 'stack',
          preview: <PromoBanner promo={SUMMER} className="w-full" />,
          code: `<PromoBanner promo={{
  eyebrow: 'Summer sale',
  headline: '20% off your first year',
  body: 'Every yearly plan, for new workspaces.',
  cta: { label: 'See plans', href: '/pricing' },
  image: { src: '/promo.jpg', mobileSrc: '/promo-phone.jpg' },
  endsAt: '2027-01-01T00:00:00Z',
  couponCode: 'SUMMER20',
}} />`,
        },
        {
          title: 'Banner tones (no image)',
          layout: 'stack',
          preview: (
            <div className="flex w-full flex-col gap-4">
              <PromoBanner promo={{ eyebrow: 'Black Friday', headline: 'Two months free on Pro', cta: { label: 'Upgrade', href: '#' } }} tone="warning" />
              <PromoBanner promo={{ eyebrow: 'New region', headline: 'Now hosted in Frankfurt', body: 'Move your workspace in one click.' }} tone="info" headingLevel={3} />
              <PromoBanner promo={{ headline: 'Yaz kampanyası', couponCode: 'YAZ20', endsAt: ENDS_AT }} tone="neutral" locale="tr" headingLevel={3} />
            </div>
          ),
          code: `<PromoBanner promo={promo} tone="warning" />\n<PromoBanner promo={promo} tone="info" headingLevel={3} />\n<PromoBanner promo={promo} tone="neutral" locale="tr" />`,
        },
        {
          title: 'Strip (top bar, closable)',
          layout: 'stack',
          preview: (
            <div className="flex w-full flex-col gap-3">
              <PromoBanner promo={SUMMER} layout="strip" onDismiss={() => {}} />
              <PromoBanner promo={{ headline: 'Free shipping this weekend', cta: { label: 'Shop now', href: '#' } }} layout="strip" tone="success" />
            </div>
          ),
          code: `<PromoBanner promo={campaign} layout="strip" onDismiss={() => localStorage.setItem('promo:' + campaign.id, '1')} />`,
        },
        {
          title: 'Ribbon (pricing cards)',
          preview: (
            <div className="flex flex-col items-start gap-4">
              <div className="flex flex-wrap gap-2">
                <PromoBanner promo={{ headline: 'Summer: −20% first year' }} layout="ribbon" />
                <PromoBanner promo={{ headline: 'Last 3 days' }} layout="ribbon" tone="warning" />
                <PromoBanner promo={{ headline: 'Free setup' }} layout="ribbon" tone="success" />
              </div>
              <div className="relative w-72">
                <PromoBanner promo={{ headline: 'Summer: −20% first year' }} layout="ribbon" tone="warning" className="absolute -top-3 inset-e-4 z-10" />
                <PricingPlanCard plan={{ planId: 'pro', name: 'Pro', price: 29, currency: 'USD', interval: 'MONTHLY', features: ['Unlimited projects', 'Priority support'] }} />
              </div>
            </div>
          ),
          code: `<PromoBanner promo={{ headline: 'Summer: −20% first year' }} layout="ribbon" tone="warning" />`,
        },
      ],
    },
    {
      id: 'landing-promo-ticket',
      title: 'PromoTicket',
      category: 'Domain',
      abbr: 'Pt',
      description:
        'An event invitation drawn as a ticket: a main part (logo, tag, eyebrow, headline, body, up to 6 points, up to 3 detail rows of one or more lines, a button, a second outlined button and "Add to calendar", an .ics file of the event\'s whole days) and a perforated stub in the brand colour (a small line, a big text such as a stand number, a pill in the second colour, a line, an image and a link). The perforation is a CSS mask, so the page or a backdrop shows through the holes. It lays itself out by its own width: the stub on the right from 42rem, on top below. Pattern over the brand colour: dots, stripes or plain.',
      filePath: 'modules/domains/landing/promo/PromoTicket.tsx',
      since: '2026-12',
      whenToUse: 'Inviting visitors to a trade show stand, a launch, a webinar or a meetup, inline on a page or as a popup (PromoTicketDialog).',
      whenNotToUse: 'Discounts and time-limited offers (PromoBanner), real tickets with seats or a QR code (event TicketCard).',
      composes: ['button'],
      relatedTo: ['landing-promo-ticket-dialog', 'landing-promo-banner', 'ticket-card'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['Heading names the ticket', 'Description list (detail rows)', 'Links open another tab only when marked external (rel noopener)'],
        notes: 'The stub number keeps to its word (no widow). Points are a list, details a description list. Icons are hidden from assistive technology; the calendar control is a button, the rest are links.',
      },
      designTokens: ['--primary', '--primary-active', '--primary-fg', '--primary-subtle', '--secondary', '--secondary-fg', '--surface-raised', '--surface-base', '--border', '--border-strong', '--text-primary', '--text-secondary', '--text-disabled'],
      sourceCode: `import { PromoTicket } from '@/modules/domains/landing';

<PromoTicket ticket={expo} logo={<img src="/logo.svg" alt="Acme" />} />`,
      variants: [
        {
          title: 'Dots (stub on the right from 42rem)',
          layout: 'stack',
          preview: <PromoTicket ticket={EXPO} logo={LOGO} className="mx-auto max-w-3xl" />,
          code: `<PromoTicket ticket={{
  tag: 'Trade show',
  eyebrow: 'Industry Expo 2027',
  headline: 'See the platform live at stand 317',
  points: ['Live dashboards', 'Rules and alarms'],
  details: [{ label: 'Dates', values: ['3–4 February 2027'] }, { label: 'Hall hours', values: ['3 Feb 08:30–18:00', '4 Feb 09:00–16:00'] }],
  cta: { label: 'Book a meeting', href: '/contact' },
  secondaryCta: { label: 'Free expo pass', href: 'https://…', external: true },
  stub: { label: 'Stand', big: '317', pill: '3–4 Feb 2027', line: 'Hall 4', link: { label: 'Explore the platform', href: '/platform' } },
  event: { starts: '2027-02-03', ends: '2027-02-04', place: 'Expo Centre, Hall 4', label: 'Add to calendar' },
}} logo={logo} />`,
        },
        {
          title: 'Stripes with an image, and plain (narrow: stub on top)',
          layout: 'stack',
          preview: (
            <div className="flex w-full flex-wrap items-start justify-center gap-6">
              <PromoTicket
                ticket={{ ...EXPO, points: undefined, pattern: 'stripes', stub: { label: 'Stand', big: '317', pill: '3–4 Feb 2027', line: 'Hall 4' }, image: { src: '/assets/img/screenshot-iot.png' } }}
                logo={LOGO}
                headingLevel={3}
                className="max-w-sm"
              />
              <PromoTicket
                ticket={{ headline: 'Meet us at gate B12', eyebrow: 'Launch day', body: 'Coffee, demos and the new release.', cta: { label: 'Save a seat', href: '#' }, pattern: 'plain', stub: { label: 'Gate', big: 'B12', pill: '14 March', line: 'Main hall' } }}
                headingLevel={3}
                className="max-w-sm"
              />
            </div>
          ),
          code: `<PromoTicket ticket={{ ...expo, pattern: 'stripes', image: { src: '/device.webp' } }} />\n<PromoTicket ticket={{ headline: 'Meet us at gate B12', pattern: 'plain', stub: { label: 'Gate', big: 'B12' } }} />`,
        },
      ],
    },
    {
      id: 'landing-promo-ticket-dialog',
      title: 'PromoTicketDialog',
      category: 'Domain',
      abbr: 'Td',
      description:
        'A PromoTicket as a popup: the Modal\'s overlay (backdrop, focus trap, Escape, scroll lock, portal, the grace period that ignores the double click that opened it) with the ticket as the panel and the close button on the stub. Bottom of the screen on phones, centred from `sm`. The focus starts on the ticket itself, so no button shows a focus ring the visitor did not ask for. A link that opens another tab closes it; `onLinkClick` reports every link, to remember that the visitor answered. When to open it (once per visitor, after the cookie banner) is the host\'s decision.',
      filePath: 'modules/domains/landing/promo/PromoTicketDialog.tsx',
      since: '2026-12',
      whenToUse: 'A one-time invitation over a public site (a trade show stand), opened by the host after consent.',
      whenNotToUse: 'Anything the visitor must read before going on (use a Modal or ConfirmDialog), or repeated on every page view.',
      composes: ['landing-promo-ticket'],
      relatedTo: ['landing-promo-ticket', 'landing-promo-image-dialog', 'modal'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['Dialog (modal), named by the headline and described by the body', 'Focus trap with Escape'],
        notes: 'The close button has a name (closeLabel, default "Close"). Focus returns to where it was on close.',
      },
      designTokens: ['--primary', '--primary-active', '--primary-fg', '--surface-raised'],
      sourceCode: `import { PromoTicketDialog } from '@/modules/domains/landing';

<PromoTicketDialog open={open} onClose={() => { setOpen(false); remember(ticket.id); }} ticket={ticket} logo={logo} closeLabel="Close" />`,
      variants: [
        {
          title: 'Popup',
          preview: <TicketDialogDemo />,
          code: `const [open, setOpen] = useState(true);\n<PromoTicketDialog open={open} onClose={() => setOpen(false)} ticket={expo} logo={logo} />`,
        },
        {
          title: 'Plain, Turkish, no points',
          preview: <TicketDialogDemo ticket={FUAR} label="Bilet penceresini aç" closeLabel="Kapat" />,
          code: `<PromoTicketDialog open={open} onClose={close} ticket={{ ...fuar, pattern: 'plain' }} closeLabel="Kapat" />`,
        },
      ],
    },
    {
      id: 'landing-promo-image-dialog',
      title: 'PromoImageDialog',
      category: 'Domain',
      abbr: 'Pi',
      description:
        'A picture as a popup, as large as the screen allows, on the same overlay as PromoTicketDialog. A second picture for phones (`image.mobileSrc`). With a body or a button, the headline, text and buttons stand under it; without, the picture is alone, and `link` makes it the link. It opens once the picture has loaded and stays shut when it cannot be (`onImageError`). When to open it is the host\'s decision.',
      filePath: 'modules/domains/landing/promo/PromoImageDialog.tsx',
      since: '2026-12',
      whenToUse: 'A poster, an announcement or a message that is a finished picture, over a public site.',
      whenNotToUse: 'Looking at photos (ImageGallery), an event with details and a calendar entry (PromoTicketDialog), text that must be read (Modal).',
      composes: ['button'],
      relatedTo: ['landing-promo-ticket-dialog', 'landing-promo-banner', 'modal'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['Dialog (modal), named by the headline and described by the body', 'Focus trap with Escape'],
        notes: 'The headline describes the picture unless `image.alt` says otherwise: words drawn in the picture belong there. The focus starts on the panel and returns to where it was on close.',
      },
      designTokens: ['--surface-raised', '--text-primary', '--text-secondary', '--border-focus'],
      sourceCode: `import { PromoImageDialog } from '@/modules/domains/landing';

<PromoImageDialog
  open={open}
  onClose={() => { setOpen(false); remember(promo.id); }}
  promo={{ headline: 'The new office opens at 9', image: { src: '/poster.png', mobileSrc: '/poster-phone.png' } }}
/>`,
      variants: [
        {
          title: 'The picture alone',
          preview: <ImageDialogDemo label="Open the picture" promo={{ headline: 'The platform on every screen', image: { src: IMAGE } }} />,
          code: `<PromoImageDialog open={open} onClose={close} promo={{ headline: 'The platform on every screen', image: { src: '/poster.png' } }} />`,
        },
        {
          title: 'With text and buttons',
          preview: <ImageDialogDemo label="Open the picture with text" promo={{ headline: 'The platform on every screen', body: 'New dashboards for phones and wall displays.', image: { src: IMAGE }, cta: { label: 'See what is new', href: '#new' }, secondaryCta: { label: 'Release notes', href: 'https://example.org/notes', external: true } }} />,
          code: `<PromoImageDialog open={open} onClose={close} promo={{ headline: '…', body: '…', image: { src: '/poster.png' }, cta: { label: 'See what is new', href: '/new' } }} />`,
        },
      ],
    },
  ];
}
