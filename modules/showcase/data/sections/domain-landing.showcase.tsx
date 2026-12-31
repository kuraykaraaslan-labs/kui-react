'use client';
import type { ShowcaseComponent } from '../showcase.types';
import { AnnouncementBar } from '@/modules/domains/landing/nav/AnnouncementBar';
import { MegaMenu, useMegaMenu } from '@/modules/domains/landing/nav/MegaMenu';
import { HeroSection } from '@/modules/domains/landing/hero/HeroSection';
import { FeatureCard } from '@/modules/domains/landing/feature/FeatureCard';
import { FeatureGrid } from '@/modules/domains/landing/feature/FeatureGrid';
import { PricingPlanCard } from '@/modules/domains/landing/pricing/PricingPlanCard';
import { PricingGrid } from '@/modules/domains/landing/pricing/PricingGrid';
import { TestimonialCard } from '@/modules/domains/landing/testimonial/TestimonialCard';
import { TestimonialGrid } from '@/modules/domains/landing/testimonial/TestimonialGrid';
import { FaqAccordion } from '@/modules/domains/landing/faq/FaqAccordion';
import { StatsBar } from '@/modules/domains/landing/stat/StatsBar';
import { TeamMemberCard } from '@/modules/domains/landing/team/TeamMemberCard';
import { PartnerLogosStrip } from '@/modules/domains/landing/partner/PartnerLogosStrip';
import { HowItWorksSection } from '@/modules/domains/landing/how-it-works/HowItWorksSection';
import { OpeningHours, type OpeningHoursRow } from '@/modules/domains/landing/hours/OpeningHours';
import { ListingCards, type Listing } from '@/modules/domains/landing/listing/ListingCards';
import { Timetable, type TimetableSession } from '@/modules/domains/landing/schedule/Timetable';
import { ImageMarks } from '@/modules/domains/landing/media/ImageMarks';
import { Branches, type Branch } from '@/modules/domains/landing/locations/Branches';
import { BeforeAfter } from '@/modules/domains/landing/media/BeforeAfter';
import { CompareLists } from '@/modules/domains/landing/feature/CompareLists';
import { TopicPicker, type PickerTopic } from '@/modules/domains/landing/listing/TopicPicker';
import { QuoteCalculator } from '@/modules/domains/landing/pricing/QuoteCalculator';
import { EventDates } from '@/modules/domains/landing/events/EventDates';
import { CareersSection } from '@/modules/domains/landing/careers/CareersSection';
import { Downloads } from '@/modules/domains/landing/downloads/Downloads';
import { DownloadsSignIn } from '@/modules/domains/landing/downloads/DownloadsSignIn';
import { Certificates } from '@/modules/domains/landing/trust/Certificates';
import { GiftVoucher } from '@/modules/domains/landing/gift/GiftVoucher';
import { QrCodes } from '@/modules/domains/landing/media/QrCodes';
import { NewsletterSignup } from '@/modules/domains/landing/newsletter/NewsletterSignup';
import { ReviewsStrip } from '@/modules/domains/landing/reviews/ReviewsStrip';
import { faBed, faBath, faRulerCombined, faUsers, faGasPump, faGear, faCalendar } from '@fortawesome/free-solid-svg-icons';
import {
  faBullhorn, faTag,
  faRocket, faCodeBranch, faChartLine, faPlug,
  faBook, faRss, faClockRotateLeft, faCircleCheck,
} from '@fortawesome/free-solid-svg-icons';
import type {
  Hero,
  Feature,
  PricingPlan,
  Testimonial,
  FaqItem,
  Stat,
  TeamMember,
  PartnerLogo,
  HowItWorksStep,
} from '@/modules/domains/landing/types';

/* ─── demo data ─── */

const PICKER_TOPICS: PickerTopic[] = [
  { id: 'water', title: 'Water, pumps and tanks', hint: 'Level, pumps, flow', href: '?topic=water', image: 'https://images.unsplash.com/photo-1581093450021-4a7360e9a6b5?w=600&q=70' },
  { id: 'meters', title: 'Meters and energy', hint: 'Electricity, water, gas', href: '?topic=meters', image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=600&q=70' },
  { id: 'production', title: 'Production line', hint: 'Downtime, counts, MES', href: '?topic=production', image: 'https://images.unsplash.com/photo-1565043666747-69f6646db940?w=600&q=70' },
  { id: 'cold', title: 'Cold chain', hint: 'Temperature alarms', href: '?topic=cold', image: null },
  { id: 'farming', title: 'Farming and irrigation', hint: 'Soil, valves, weather', href: '?topic=farming', image: null },
  { id: 'rooms', title: 'Server rooms', hint: 'Heat, humidity, leaks', href: '?topic=rooms', image: null },
];

const HOURS_SHOP: OpeningHoursRow[] = [
  ...(['mo', 'tu', 'we', 'th', 'fr'] as const).map((day) => ({ day, open: '09:00', close: '18:00' })),
  { day: 'sa', open: '10:00', close: '16:00' },
  { day: 'su', closed: true },
];

const HOURS_RESTAURANT: OpeningHoursRow[] = [
  { day: 'tu', open: '12:00', close: '15:00' }, { day: 'tu', open: '18:00', close: '23:00' },
  { day: 'we', open: '12:00', close: '23:00' }, { day: 'th', open: '12:00', close: '23:00' },
  { day: 'fr', open: '12:00', close: '01:00' }, { day: 'sa', open: '12:00', close: '01:00' },
  { day: 'su', open: '12:00', close: '22:00' },
];

const LISTINGS_ESTATE: Listing[] = [
  { title: '3+1 flat with a sea view', price: '₺8,450,000', location: 'Karşıyaka, İzmir', status: 'For sale', href: '#', imageUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80', facts: [{ icon: faBed, text: '3 bedrooms' }, { icon: faBath, text: '2 bathrooms' }, { icon: faRulerCombined, text: '135 m²' }] },
  { title: '2+1 flat near the metro', price: '₺32,000', period: '/ month', location: 'Bornova, İzmir', status: 'For rent', href: '#', imageUrl: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80', facts: [{ icon: faBed, text: '2 bedrooms' }, { icon: faRulerCombined, text: '95 m²' }] },
  { title: 'Detached house with a garden', location: 'Urla, İzmir', status: 'Sold', imageUrl: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&q=80', facts: [{ icon: faBed, text: '4 bedrooms' }, { icon: faRulerCombined, text: '210 m²' }] },
];
const LISTINGS_ROOMS: Listing[] = [
  { title: 'Double room, sea view', price: '€89', period: '/ night', href: '#', imageUrl: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=800&q=80', facts: [{ icon: faUsers, text: '2 guests' }, { icon: faBed, text: 'Double bed' }] },
  { title: 'Suite with a terrace', price: '€149', period: '/ night', status: 'Booked', imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80', facts: [{ icon: faUsers, text: '2 guests' }, { icon: faBed, text: 'King bed' }] },
];
const LISTINGS_CARS: Listing[] = [
  { title: 'Hatchback 1.5, 2021', price: '₺1,190,000', location: '48,000 km', status: 'For sale', href: '#', imageUrl: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80', facts: [{ icon: faGasPump, text: 'Diesel' }, { icon: faGear, text: 'Automatic' }, { icon: faCalendar, text: '2021' }] },
  { title: 'Estate 1.6, 2019', price: '₺925,000', location: '91,000 km', status: 'Reserved', imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=80', facts: [{ icon: faGasPump, text: 'Petrol' }, { icon: faGear, text: 'Manual' }] },
];
const TIMETABLE_GYM: TimetableSession[] = [
  { day: 0, start: '07:00', end: '08:00', name: 'Spin', who: 'Ayşe', where: 'Studio 1' },
  { day: 0, start: '19:00', end: '20:00', name: 'Yoga', who: 'Ece', where: 'Studio 2' },
  { day: 1, start: '18:30', end: '19:30', name: 'Strength', who: 'Mert', where: 'Gym floor' },
  { day: 2, start: '07:00', end: '08:00', name: 'Spin', who: 'Ayşe', where: 'Studio 1' },
  { day: 3, start: '19:00', end: '20:00', name: 'Pilates', who: 'Ece', where: 'Studio 2' },
  { day: 5, start: '10:00', end: '11:00', name: 'HIIT', who: 'Mert', where: 'Studio 1' },
];

const BRANCHES: Branch[] = [
  { name: 'City centre', address: 'Istiklal Cd. 120, Beyoğlu, Istanbul', phone: '+90 212 555 01 01', hours: ['Mon–Sat 08:00–20:00', 'Sun 10:00–18:00'], position: [41.0336, 28.9770] },
  { name: 'Airport', address: 'Istanbul Airport, arrivals hall', phone: '+90 212 555 01 02', hours: ['Every day 06:00–24:00'], position: [41.2620, 28.7420], note: 'Desk next to exit 8' },
  { name: 'Kadıköy', address: 'Moda Cd. 45, Kadıköy, Istanbul', phone: '+90 216 555 01 03', hours: ['Mon–Fri 09:00–19:00'], position: [40.9870, 29.0270] },
];

const HERO_WITH_IMAGE: Hero = {
  eyebrow: 'Now in public beta',
  headline: 'Ship better products, faster.',
  subheadline: 'Velox gives your team a single workspace for planning, building, and shipping.',
  primaryCta: { label: 'Start for free', href: '#' },
  secondaryCta: { label: 'Watch demo', href: '#' },
  image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80',
};

const HERO_NO_IMAGE: Hero = {
  eyebrow: 'New feature',
  headline: 'The fastest way to go from idea to production.',
  subheadline: 'Automated deployments, real-time analytics, and 100+ integrations in one platform.',
  primaryCta: { label: 'Get started', href: '#' },
  secondaryCta: { label: 'View docs', href: '#', external: true },
};

const FEATURES: Feature[] = [
  { featureId: 'f1', icon: 'bolt',         title: 'Blazing fast deploys', description: 'Push to production in under 60 seconds with zero-downtime rolling releases.' },
  { featureId: 'f2', icon: 'shield-halved',title: 'SOC 2 compliant',      description: 'Enterprise-grade security with end-to-end encryption and audit logs.' },
  { featureId: 'f3', icon: 'chart-line',   title: 'Real-time analytics',  description: 'Monitor performance, errors, and user behaviour from a single pane of glass.' },
  { featureId: 'f4', icon: 'code-branch',  title: 'Git-native workflow',  description: 'Connect any repo. Preview branches auto-deploy and expire on merge.' },
  { featureId: 'f5', icon: 'users',        title: 'Team collaboration',   description: 'Built-in review flows, comments, and approval gates — no extra tooling.' },
  { featureId: 'f6', icon: 'plug',         title: '100+ integrations',    description: 'Slack, GitHub, Jira, PagerDuty, and more — connect your stack in minutes.' },
];

const PLAN_FREE: PricingPlan = {
  planId: 'starter',
  name: 'Starter',
  description: 'Perfect for indie hackers and small projects.',
  price: 0,
  currency: 'USD',
  interval: 'MONTHLY',
  features: ['1 project', '3 team members', '1 GB storage', 'Community support'],
  cta: { label: 'Get started free', href: '#' },
};

const PLAN_PRO: PricingPlan = {
  planId: 'pro',
  name: 'Pro',
  description: 'For growing teams that need more power.',
  price: 29,
  currency: 'USD',
  interval: 'MONTHLY',
  features: ['Unlimited projects', '10 team members', '50 GB storage', 'Priority support', 'Custom domains'],
  isPopular: true,
  cta: { label: 'Start free trial', href: '#' },
};

const PLAN_SCALE: PricingPlan = {
  planId: 'scale',
  name: 'Scale',
  description: 'For larger teams with advanced needs.',
  price: 99,
  currency: 'USD',
  interval: 'MONTHLY',
  features: ['Unlimited everything', 'Dedicated support', 'SSO & SAML', 'SLA guarantee'],
  cta: { label: 'Talk to sales', href: '#' },
};

const PLAN_BASIC: PricingPlan = {
  planId: 'basic',
  name: 'Basic',
  description: 'For small teams getting started.',
  price: 9,
  currency: 'USD',
  interval: 'MONTHLY',
  features: ['3 projects', '5 team members', '10 GB storage', 'E-mail support'],
  cta: { label: 'Start free trial', href: '#' },
};

const PLAN_ENTERPRISE: PricingPlan = {
  planId: 'enterprise',
  name: 'Enterprise',
  description: 'For large organisations.',
  price: 0,
  currency: 'USD',
  interval: 'MONTHLY',
  contactSales: true,
  features: ['Unlimited projects', 'Unlimited members', 'SSO & SAML', 'SLA guarantee', 'Dedicated support', 'On-premises option'],
  cta: { label: 'Contact sales', href: '#' },
};

const PLAN_PRO_YEARLY: PricingPlan = { ...PLAN_PRO, planId: 'pro-y', price: 23, interval: 'YEARLY' };
const PLAN_FREE_YEARLY: PricingPlan = { ...PLAN_FREE, planId: 'starter-y', interval: 'YEARLY' };
const PLAN_SCALE_YEARLY: PricingPlan = { ...PLAN_SCALE, planId: 'scale-y', price: 79, interval: 'YEARLY' };

const TESTIMONIAL_FULL: Testimonial = {
  testimonialId: 't1',
  quote: 'Velox cut our deployment pipeline from 20 minutes to under 60 seconds. The team adopted it the same afternoon.',
  authorName: 'Sarah Chen',
  authorTitle: 'CTO',
  companyName: 'Luminary Labs',
  rating: 5,
};

const TESTIMONIAL_MINIMAL: Testimonial = {
  testimonialId: 't2',
  quote: "We evaluated six platforms. Velox was the only one that didn't require us to rewrite our CI config from scratch.",
  authorName: 'Marcus Webb',
  authorTitle: 'Lead Engineer',
  companyName: 'Stackable',
};

const TESTIMONIALS: Testimonial[] = [
  TESTIMONIAL_FULL,
  TESTIMONIAL_MINIMAL,
  { testimonialId: 't3', quote: 'The branch preview feature alone saves us three back-and-forth review cycles per sprint.', authorName: 'Priya Kapoor', authorTitle: 'Head of Product', companyName: 'Nodo', rating: 5 },
  { testimonialId: 't4', quote: "Analytics are finally in one place. I stopped stitching dashboards together at 2 AM.", authorName: 'Tom Alvarez', authorTitle: 'Founding Engineer', companyName: 'Warpgate', rating: 4 },
  { testimonialId: 't5', quote: 'SOC 2 compliance was a blocker for our enterprise sales. Velox resolved that in a week.', authorName: 'Amira Hassan', authorTitle: 'VP Engineering', companyName: 'ClearBridge', rating: 5 },
];

const FAQ_ITEMS: FaqItem[] = [
  { faqId: 'q1', question: 'How does the free trial work?', answer: 'You get 14 days of the Pro plan with no credit card required. At the end of your trial you can downgrade to Starter or pick a paid plan.' },
  { faqId: 'q2', question: 'Can I change my plan at any time?', answer: 'Yes. Upgrades take effect immediately and are prorated. Downgrades apply at the start of your next billing cycle.' },
  { faqId: 'q3', question: 'Which git providers do you support?', answer: 'GitHub, GitLab, and Bitbucket. Self-hosted GitLab is available on the Scale plan.' },
  { faqId: 'q4', question: 'Is there a limit on build minutes?', answer: 'Starter includes 500 min/month, Pro 5 000 min/month, and Scale is unlimited.' },
];

const STATS: Stat[] = [
  { statId: 's1', value: '5 000+', label: 'Teams shipped',   description: 'Across 90 countries' },
  { statId: 's2', value: '99.98%', label: 'Uptime SLA',      description: 'Last 12 months' },
  { statId: 's3', value: '<60s',   label: 'Avg. deploy',     description: 'p95 across regions' },
  { statId: 's4', value: '4.9/5',  label: 'Customer rating', description: '800+ reviews' },
];

const TEAM: TeamMember[] = [
  { memberId: 'm1', name: 'Elena Markov', role: 'CEO & Co-founder', bio: 'Ex-Vercel, ex-Stripe.', socialLinks: [{ platform: 'twitter', url: '#' }, { platform: 'linkedin', url: '#' }] },
  { memberId: 'm2', name: 'David Park',   role: 'CTO & Co-founder', bio: 'Infrastructure at Shopify.', socialLinks: [{ platform: 'github', url: '#' }] },
  { memberId: 'm3', name: 'Fatima Al-Rashid', role: 'Head of Design', bio: 'Ex-Linear.',          socialLinks: [{ platform: 'twitter', url: '#' }] },
  { memberId: 'm4', name: 'Lucas Brandt', role: 'Head of Growth',   bio: 'PLG specialist.',       socialLinks: [{ platform: 'linkedin', url: '#' }] },
];

const PARTNERS: PartnerLogo[] = [
  { partnerId: 'p1', name: 'GitHub',     logo: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Octicons-mark-github.svg' },
  { partnerId: 'p2', name: 'Stripe',     logo: 'https://upload.wikimedia.org/wikipedia/commons/b/ba/Stripe_Logo%2C_revised_2016.svg' },
  { partnerId: 'p3', name: 'Cloudflare', logo: 'https://upload.wikimedia.org/wikipedia/commons/4/4b/Cloudflare_Logo.svg' },
  { partnerId: 'p4', name: 'Datadog',    logo: 'https://imgix.datadoghq.com/img/about/presskit/logo-v/dd_vertical_purple.png' },
];

const STEPS: HowItWorksStep[] = [
  { stepId: 'h1', order: 1, icon: 'plug',                 title: 'Connect your repo',       description: 'Link GitHub, GitLab, or Bitbucket in under 30 seconds. No YAML required.' },
  { stepId: 'h2', order: 2, icon: 'wand-magic-sparkles',  title: 'Auto-detect your stack',  description: 'Velox reads your repo and configures the right build pipeline automatically.' },
  { stepId: 'h3', order: 3, icon: 'rocket',               title: 'Ship on every push',      description: 'Every branch gets a preview URL. Merge to main and go live instantly.' },
];

/* ─── demo wrappers ─── */

function HeroWithImageDemo() {
  return <HeroSection hero={HERO_WITH_IMAGE} />;
}
function HeroNoImageDemo() {
  return <div className="bg-surface-base"><HeroSection hero={HERO_NO_IMAGE} /></div>;
}

function FeatureCardDefaultDemo() {
  return (
    <div className="p-6 max-w-xs">
      <FeatureCard feature={FEATURES[0]} />
    </div>
  );
}
function FeatureCardInlineDemo() {
  return (
    <div className="p-6 max-w-sm space-y-4">
      {FEATURES.slice(0, 3).map((f) => <FeatureCard key={f.featureId} feature={f} layout="inline" />)}
    </div>
  );
}

function FeatureGridCardsDemo() {
  return (
    <FeatureGrid
      eyebrow="Everything you need"
      title="Built for teams that move fast"
      subtitle="No more juggling five tabs."
      features={FEATURES}
      columns={3}
    />
  );
}
function FeatureGridInlineDemo() {
  return (
    <FeatureGrid
      title="Core capabilities"
      features={FEATURES.slice(0, 4)}
      layout="inline"
      columns={2}
    />
  );
}

function PricingPlanCardPopularDemo() {
  return (
    <div className="p-6 max-w-xs">
      <PricingPlanCard plan={PLAN_PRO} />
    </div>
  );
}
function PricingPlanCardAllDemo() {
  return (
    <div className="p-6 grid sm:grid-cols-3 gap-4 max-w-3xl">
      <PricingPlanCard plan={PLAN_FREE} />
      <PricingPlanCard plan={PLAN_PRO} />
      <PricingPlanCard plan={PLAN_SCALE} />
    </div>
  );
}

function PricingGridMonthlyDemo() {
  return (
    <PricingGrid
      eyebrow="Simple pricing"
      title="Start free, scale when ready"
      plans={[PLAN_FREE, PLAN_PRO, PLAN_SCALE]}
      showIntervalToggle={false}
    />
  );
}
function PricingGridFivePlansDemo() {
  return (
    <PricingGrid
      eyebrow="Simple pricing"
      title="A plan for every size"
      plans={[PLAN_FREE, PLAN_BASIC, PLAN_PRO, PLAN_SCALE, PLAN_ENTERPRISE]}
      showIntervalToggle={false}
    />
  );
}
function PricingGridWithToggleDemo() {
  return (
    <PricingGrid
      eyebrow="Simple pricing"
      title="Start free, scale when ready"
      subtitle="Switch between monthly and yearly billing."
      plans={[PLAN_FREE, PLAN_PRO, PLAN_SCALE, PLAN_FREE_YEARLY, PLAN_PRO_YEARLY, PLAN_SCALE_YEARLY]}
      showIntervalToggle
    />
  );
}

function TestimonialCardFullDemo() {
  return (
    <div className="p-6 max-w-sm">
      <TestimonialCard testimonial={TESTIMONIAL_FULL} />
    </div>
  );
}
function TestimonialCardMinimalDemo() {
  return (
    <div className="p-6 max-w-sm">
      <TestimonialCard testimonial={TESTIMONIAL_MINIMAL} />
    </div>
  );
}

function TestimonialGridDemo() {
  return (
    <TestimonialGrid
      eyebrow="What teams say"
      title="Loved by engineers worldwide"
      testimonials={TESTIMONIALS}
    />
  );
}

function FaqAccordionSingleDemo() {
  return (
    <FaqAccordion
      eyebrow="FAQ"
      title="Common questions"
      items={FAQ_ITEMS}
    />
  );
}
function FaqAccordionMultiDemo() {
  return (
    <FaqAccordion
      title="Common questions"
      items={FAQ_ITEMS}
      allowMultiple
    />
  );
}

function StatsBarBandDemo() {
  return <StatsBar stats={STATS} variant="band" />;
}
function StatsBarCardsDemo() {
  return (
    <div className="p-6">
      <StatsBar stats={STATS} variant="cards" />
    </div>
  );
}

function TeamMemberCardWithSocialDemo() {
  return (
    <div className="p-6 grid sm:grid-cols-2 gap-4 max-w-md">
      <TeamMemberCard member={TEAM[0]} />
      <TeamMemberCard member={TEAM[1]} />
    </div>
  );
}
function TeamMemberCardGridDemo() {
  return (
    <div className="p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {TEAM.map((m) => <TeamMemberCard key={m.memberId} member={m} />)}
    </div>
  );
}
function TeamMemberCardTopDemo() {
  return (
    <div className="p-6 grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {TEAM.map((m) => <TeamMemberCard key={m.memberId} member={m} variant="top" fallback="silhouette" />)}
    </div>
  );
}
function TeamMemberCardFullDemo() {
  return (
    <div className="p-6 grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {TEAM.map((m) => <TeamMemberCard key={m.memberId} member={m} variant="full" fallback="silhouette" />)}
    </div>
  );
}
function TeamMemberCardSilhouetteDemo() {
  return (
    <div className="p-6 grid sm:grid-cols-2 gap-4 max-w-md">
      <TeamMemberCard member={TEAM[0]} fallback="silhouette" />
      <TeamMemberCard member={TEAM[1]} fallback="silhouette" />
    </div>
  );
}

function PartnerLogosStripDemo() {
  return (
    <PartnerLogosStrip label="Trusted by teams at" partners={PARTNERS} />
  );
}
function PartnerLogosNoLabelDemo() {
  return <PartnerLogosStrip partners={PARTNERS} />;
}

function HowItWorksHorizontalDemo() {
  return (
    <HowItWorksSection
      eyebrow="Getting started"
      title="From repo to production in 3 steps"
      steps={STEPS}
      layout="horizontal"
    />
  );
}
function HowItWorksVerticalDemo() {
  return (
    <HowItWorksSection
      title="How it works"
      steps={STEPS}
      layout="vertical"
    />
  );
}

/* ─── AnnouncementBar demos ─── */

function AnnouncementBarDefaultDemo() {
  return (
    <AnnouncementBar
      icon={faBullhorn}
      message={<><span className="font-semibold">Velox 2.0 is here</span> — faster builds, smarter branch previews.</>}
      cta={{ label: 'Read the announcement', href: '#' }}
    />
  );
}

function AnnouncementBarNoDismissDemo() {
  return (
    <AnnouncementBar
      icon={faTag}
      message="Black Friday — 40% off all plans this week only."
      cta={{ label: 'Claim offer', href: '#' }}
      dismissible={false}
    />
  );
}

function AnnouncementBarDarkDemo() {
  return (
    <AnnouncementBar
      variant="dark"
      message="New release: faster dashboards and smarter rules."
      cta={{ label: 'See what is new', href: '#' }}
    />
  );
}

/* ─── MegaMenu demos ─── */

const DEMO_PRODUCT_ITEMS = [
  { icon: faRocket,     label: 'Deployments',     description: 'Zero-downtime rolling releases',   href: '#' },
  { icon: faCodeBranch, label: 'Branch Previews', description: 'Auto-deploy on every push',        href: '#' },
  { icon: faChartLine,  label: 'Analytics',       description: 'Performance & error monitoring',   href: '#' },
  { icon: faPlug,       label: 'Integrations',    description: '100+ tools in one click',          href: '#' },
];

const DEMO_RESOURCES_ITEMS = [
  { icon: faBook,            label: 'Documentation', description: 'Guides and API references', href: '#' },
  { icon: faRss,             label: 'Blog',          description: 'News and engineering posts', href: '#' },
  { icon: faClockRotateLeft, label: 'Changelog',     description: 'Every release, documented', href: '#' },
  { icon: faCircleCheck,     label: 'System Status', description: 'Live uptime & incidents',   href: '#' },
];

function MegaMenuProductDemo() {
  const { openId, open, scheduleClose } = useMegaMenu();
  return (
    <div className="flex justify-center py-8" style={{ minHeight: 340 }}>
      <MegaMenu.Root id="product" openId={openId} onOpen={open} onScheduleClose={scheduleClose}>
        <MegaMenu.Trigger label="Product" isOpen={openId === 'product'} />
        {openId === 'product' && (
          <MegaMenu.Panel id="product" onOpen={open} onScheduleClose={scheduleClose} width="w-[560px]" align="left">
            <div className="grid grid-cols-[1fr_176px]">
              <MegaMenu.Section label="Platform">
                {DEMO_PRODUCT_ITEMS.map((item) => (
                  <MegaMenu.Item key={item.label} {...item} iconVariant="primary" />
                ))}
                <MegaMenu.Footer label="See all features" href="#" />
              </MegaMenu.Section>
              <MegaMenu.FeaturedCard
                eyebrow="What's new"
                title="Velox 2.0"
                description="Faster builds, smarter previews, zero-config monorepo."
                secondaryCta={{ label: 'Read announcement', href: '#' }}
                primaryCta={{ label: 'Start free', href: '#' }}
              />
            </div>
          </MegaMenu.Panel>
        )}
      </MegaMenu.Root>
    </div>
  );
}

function MegaMenuResourcesDemo() {
  const { openId, open, scheduleClose } = useMegaMenu();
  return (
    <div className="flex justify-center py-8" style={{ minHeight: 260 }}>
      <MegaMenu.Root id="resources" openId={openId} onOpen={open} onScheduleClose={scheduleClose}>
        <MegaMenu.Trigger label="Resources" isOpen={openId === 'resources'} />
        {openId === 'resources' && (
          <MegaMenu.Panel id="resources" onOpen={open} onScheduleClose={scheduleClose} width="w-[380px]" align="center">
            <MegaMenu.Section label="Resources">
              <div className="grid grid-cols-2 gap-0.5">
                {DEMO_RESOURCES_ITEMS.map((item) => (
                  <MegaMenu.Item key={item.label} {...item} iconVariant="neutral" />
                ))}
              </div>
            </MegaMenu.Section>
          </MegaMenu.Panel>
        )}
      </MegaMenu.Root>
    </div>
  );
}

/* ─── builder ─── */

export function buildLandingDomainData(): ShowcaseComponent[] {
  return [
    {
      id: 'landing-hero-section',
      title: 'HeroSection',
      category: 'Domain',
      abbr: 'LA',
      description: 'Full-width landing hero with eyebrow label, headline, subheadline, dual CTAs, and an optional right-column image. Gradient blobs are applied in-component.',
      filePath: 'modules/domains/landing/hero/HeroSection.tsx',
      sourceCode: `'use client';
import { HeroSection } from '@/modules/domains/landing/hero/HeroSection';

const hero = {
  eyebrow: 'Now in public beta',
  headline: 'Ship better products, faster.',
  subheadline: 'One workspace for planning, building, and shipping.',
  primaryCta:   { label: 'Start for free', href: '/signup' },
  secondaryCta: { label: 'Watch demo',     href: '#demo'   },
  image: '/hero.png',
};

<HeroSection hero={hero} />`,
      variants: [
        { title: 'With image', layout: 'stack', preview: <HeroWithImageDemo />, code: `<HeroSection hero={{ headline: 'Ship better products, faster.', primaryCta: { label: 'Start for free', href: '#' }, image: '/hero.png' }} />` },
        { title: 'Text only', layout: 'stack', preview: <HeroNoImageDemo />, code: `<HeroSection hero={{ eyebrow: 'New feature', headline: 'The fastest way to go from idea to production.', primaryCta: { label: 'Get started', href: '#' } }} />` },
      ],
    },
    {
      id: 'landing-feature-card',
      title: 'FeatureCard',
      category: 'Domain',
      abbr: 'FC',
      description: 'Single feature item with Font Awesome icon, title, and description. layout="card" renders a raised card with hover border; layout="inline" renders a compact horizontal row.',
      filePath: 'modules/domains/landing/feature/FeatureCard.tsx',
      sourceCode: `'use client';
import { FeatureCard } from '@/modules/domains/landing/feature/FeatureCard';

// Card layout (default)
<FeatureCard feature={{ featureId: 'f1', icon: 'bolt', title: 'Fast deploys', description: 'Push in under 60s.' }} />

// Inline layout
<FeatureCard feature={feature} layout="inline" />`,
      variants: [
        { title: 'Card layout', preview: <FeatureCardDefaultDemo />, code: `<FeatureCard feature={{ featureId: 'f1', icon: 'bolt', title: 'Fast deploys', description: 'Push in under 60s.' }} />` },
        { title: 'Inline layout', layout: 'stack', preview: <FeatureCardInlineDemo />, code: `<FeatureCard feature={feature} layout="inline" />` },
      ],
    },
    {
      id: 'landing-feature-grid',
      title: 'FeatureGrid',
      category: 'Domain',
      abbr: 'FG',
      description: 'Section wrapper that renders a heading block and a responsive grid of FeatureCard components. columns prop controls breakpoints; layout prop is passed down to each card.',
      filePath: 'modules/domains/landing/feature/FeatureGrid.tsx',
      sourceCode: `'use client';
import { FeatureGrid } from '@/modules/domains/landing/feature/FeatureGrid';

<FeatureGrid
  eyebrow="Everything you need"
  title="Built for teams that move fast"
  subtitle="One platform for the entire workflow."
  features={features}
  columns={3}
/>`,
      variants: [
        { title: '3-column cards', layout: 'stack', preview: <FeatureGridCardsDemo />, code: `<FeatureGrid title="Built for teams" features={features} columns={3} />` },
        { title: '2-column inline', layout: 'stack', preview: <FeatureGridInlineDemo />, code: `<FeatureGrid title="Core capabilities" features={features} layout="inline" columns={2} />` },
      ],
    },
    {
      id: 'landing-pricing-plan-card',
      title: 'PricingPlanCard',
      category: 'Domain',
      abbr: 'PP',
      description: 'Marketing-oriented pricing card with formatted price, interval label, feature checklist, and a CTA link. isPopular adds a "Most Popular" badge and primary border highlight.',
      filePath: 'modules/domains/landing/pricing/PricingPlanCard.tsx',
      sourceCode: `'use client';
import { PricingPlanCard } from '@/modules/domains/landing/pricing/PricingPlanCard';

// Popular plan (highlighted)
<PricingPlanCard plan={{ planId: 'pro', name: 'Pro', price: 29, interval: 'MONTHLY', isPopular: true, features: ['...'], cta: { label: 'Start trial', href: '#' } }} />`,
      variants: [
        { title: 'Popular plan', preview: <PricingPlanCardPopularDemo />, code: `<PricingPlanCard plan={{ ...plan, isPopular: true }} />` },
        { title: 'All plans', layout: 'stack', preview: <PricingPlanCardAllDemo />, code: `<PricingPlanCard plan={freePlan} />\n<PricingPlanCard plan={{ ...proPlan, isPopular: true }} />\n<PricingPlanCard plan={scalePlan} />` },
      ],
    },
    {
      id: 'landing-pricing-grid',
      title: 'PricingGrid',
      category: 'Domain',
      abbr: 'PG',
      description: 'Pricing section that wraps PricingPlanCard in a responsive grid. showIntervalToggle renders a Monthly/Yearly switch and filters plans by the selected interval. With more than four plans, a single contactSales plan leaves the row and becomes a full-width band under it.',
      filePath: 'modules/domains/landing/pricing/PricingGrid.tsx',
      sourceCode: `'use client';
import { PricingGrid } from '@/modules/domains/landing/pricing/PricingGrid';

// With interval toggle — provide monthly AND yearly plan variants
<PricingGrid
  title="Start free, scale when ready"
  plans={[...monthlyPlans, ...yearlyPlans]}
  showIntervalToggle
/>`,
      variants: [
        { title: 'Monthly only', layout: 'stack', preview: <PricingGridMonthlyDemo />, code: `<PricingGrid title="Pricing" plans={monthlyPlans} showIntervalToggle={false} />` },
        { title: 'With interval toggle', layout: 'stack', preview: <PricingGridWithToggleDemo />, code: `<PricingGrid title="Pricing" plans={[...monthlyPlans, ...yearlyPlans]} showIntervalToggle />` },
        { title: 'Five plans, contact-sales band', layout: 'stack', preview: <PricingGridFivePlansDemo />, code: `<PricingGrid title="Pricing" plans={[free, basic, pro, scale, { ...enterprise, contactSales: true }]} showIntervalToggle={false} />` },
      ],
    },
    {
      id: 'landing-testimonial-card',
      title: 'TestimonialCard',
      category: 'Domain',
      abbr: 'LN',
      description: 'Customer quote card with optional star rating, author initials fallback avatar, name, title, company, and company logo. All fields except quote and authorName are optional.',
      filePath: 'modules/domains/landing/testimonial/TestimonialCard.tsx',
      sourceCode: `'use client';
import { TestimonialCard } from '@/modules/domains/landing/testimonial/TestimonialCard';

<TestimonialCard testimonial={{
  testimonialId: 't1',
  quote: 'Velox cut our deploy time from 20 min to 60 s.',
  authorName: 'Sarah Chen',
  authorTitle: 'CTO',
  companyName: 'Luminary Labs',
  rating: 5,
}} />`,
      variants: [
        { title: 'With rating & company', preview: <TestimonialCardFullDemo />, code: `<TestimonialCard testimonial={{ ...testimonial, rating: 5 }} />` },
        { title: 'Minimal', preview: <TestimonialCardMinimalDemo />, code: `<TestimonialCard testimonial={{ testimonialId: 't1', quote: '...', authorName: 'Marcus Webb' }} />` },
      ],
    },
    {
      id: 'landing-testimonial-grid',
      title: 'TestimonialGrid',
      category: 'Domain',
      abbr: 'TG',
      description: 'Masonry columns grid of TestimonialCard components with a centred heading block. Uses CSS columns for the masonry effect — cards automatically balance across columns.',
      filePath: 'modules/domains/landing/testimonial/TestimonialGrid.tsx',
      sourceCode: `'use client';
import { TestimonialGrid } from '@/modules/domains/landing/testimonial/TestimonialGrid';

<TestimonialGrid
  eyebrow="What teams say"
  title="Loved by engineers worldwide"
  testimonials={testimonials}
/>`,
      variants: [
        { title: 'Masonry grid', layout: 'stack', preview: <TestimonialGridDemo />, code: `<TestimonialGrid title="What teams say" testimonials={testimonials} />` },
      ],
    },
    {
      id: 'landing-faq-accordion',
      title: 'FaqAccordion',
      category: 'Domain',
      abbr: 'FA',
      description: 'Accessible accordion for FAQ items using aria-expanded + aria-controls. By default only one item is open at a time; allowMultiple enables concurrent open items. First item is pre-opened.',
      filePath: 'modules/domains/landing/faq/FaqAccordion.tsx',
      sourceCode: `'use client';
import { FaqAccordion } from '@/modules/domains/landing/faq/FaqAccordion';

// Single open (default)
<FaqAccordion title="Common questions" items={faqItems} />

// Multiple open
<FaqAccordion title="Common questions" items={faqItems} allowMultiple />`,
      variants: [
        { title: 'Single open', layout: 'stack', preview: <FaqAccordionSingleDemo />, code: `<FaqAccordion eyebrow="FAQ" title="Common questions" items={faqItems} />` },
        { title: 'Allow multiple open', layout: 'stack', preview: <FaqAccordionMultiDemo />, code: `<FaqAccordion title="Common questions" items={faqItems} allowMultiple />` },
      ],
    },
    {
      id: 'landing-stats-bar',
      title: 'StatsBar',
      category: 'Domain',
      abbr: 'LD',
      description: 'Social proof stats display in two variants. band renders a full-width <dl> grid with dividers; cards renders a grid of bordered stat cards.',
      filePath: 'modules/domains/landing/stat/StatsBar.tsx',
      sourceCode: `'use client';
import { StatsBar } from '@/modules/domains/landing/stat/StatsBar';

// Full-width band (default)
<StatsBar stats={stats} />

// Card grid
<StatsBar stats={stats} variant="cards" />`,
      variants: [
        { title: 'Band variant', layout: 'stack', preview: <StatsBarBandDemo />, code: `<StatsBar stats={stats} variant="band" />` },
        { title: 'Cards variant', layout: 'stack', preview: <StatsBarCardsDemo />, code: `<StatsBar stats={stats} variant="cards" />` },
      ],
    },
    {
      id: 'landing-team-member-card',
      title: 'TeamMemberCard',
      category: 'Domain',
      abbr: 'LI',
      description: 'Team card: name, role, optional bio and social link icons (LinkedIn, X, GitHub), with a round photo above them, a photo across the card\'s top (variant top) or a photo that fills the card behind them (variant full). A missing photo becomes the first letter or a silhouette (fallback). Cards take the full height of their grid cell; auto-rows-fr on the grid makes every row equal.',
      filePath: 'modules/domains/landing/team/TeamMemberCard.tsx',
      sourceCode: `'use client';
import { TeamMemberCard } from '@/modules/domains/landing/team/TeamMemberCard';

<TeamMemberCard member={{
  memberId: 'm1',
  name: 'Elena Markov',
  role: 'CEO & Co-founder',
  bio: 'Ex-Vercel, ex-Stripe.',
  socialLinks: [
    { platform: 'twitter',  url: 'https://x.com/elena' },
    { platform: 'linkedin', url: 'https://linkedin.com/in/elena' },
  ],
}} />`,
      variants: [
        { title: 'Two cards', layout: 'stack', preview: <TeamMemberCardWithSocialDemo />, code: `<TeamMemberCard member={member} />` },
        { title: 'Four-column grid', layout: 'stack', preview: <TeamMemberCardGridDemo />, code: `{team.map((m) => <TeamMemberCard key={m.memberId} member={m} />)}` },
        { title: 'Full card', layout: 'stack', preview: <TeamMemberCardFullDemo />, code: `<div className="grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-4 gap-4">\n  {team.map((m) => <TeamMemberCard key={m.memberId} member={m} variant="full" fallback="silhouette" />)}\n</div>` },
        { title: 'Photo on top', layout: 'stack', preview: <TeamMemberCardTopDemo />, code: `<div className="grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-4 gap-4">\n  {team.map((m) => <TeamMemberCard key={m.memberId} member={m} variant="top" fallback="silhouette" />)}\n</div>` },
        { title: 'Silhouette for a missing photo', layout: 'stack', preview: <TeamMemberCardSilhouetteDemo />, code: `<TeamMemberCard member={member} fallback="silhouette" />` },
      ],
    },
    {
      id: 'landing-partner-logos-strip',
      title: 'PartnerLogosStrip',
      category: 'Domain',
      abbr: 'PL',
      description: 'Horizontal strip of grayscale partner logos. On hover the logo transitions to full colour. Logos with a url prop are wrapped in an accessible <a>.',
      filePath: 'modules/domains/landing/partner/PartnerLogosStrip.tsx',
      sourceCode: `'use client';
import { PartnerLogosStrip } from '@/modules/domains/landing/partner/PartnerLogosStrip';

<PartnerLogosStrip
  label="Trusted by teams at"
  partners={[
    { partnerId: 'p1', name: 'GitHub', logo: '/logos/github.svg', url: 'https://github.com' },
  ]}
/>`,
      variants: [
        { title: 'With label', layout: 'stack', preview: <PartnerLogosStripDemo />, code: `<PartnerLogosStrip label="Trusted by teams at" partners={partners} />` },
        { title: 'Without label', layout: 'stack', preview: <PartnerLogosNoLabelDemo />, code: `<PartnerLogosStrip partners={partners} />` },
      ],
    },
    {
      id: 'landing-how-it-works',
      title: 'HowItWorksSection',
      category: 'Domain',
      abbr: 'HW',
      description: 'Process steps section in two layouts. horizontal shows numbered/icon circles in a row connected by a dashed line. vertical stacks them with a timeline connector.',
      filePath: 'modules/domains/landing/how-it-works/HowItWorksSection.tsx',
      sourceCode: `'use client';
import { HowItWorksSection } from '@/modules/domains/landing/how-it-works/HowItWorksSection';

// Horizontal (default)
<HowItWorksSection
  eyebrow="Getting started"
  title="From repo to production in 3 steps"
  steps={steps}
  layout="horizontal"
/>

// Vertical timeline
<HowItWorksSection title="How it works" steps={steps} layout="vertical" />`,
      variants: [
        { title: 'Horizontal layout', layout: 'stack', preview: <HowItWorksHorizontalDemo />, code: `<HowItWorksSection title="3 simple steps" steps={steps} layout="horizontal" />` },
        { title: 'Vertical timeline', layout: 'stack', preview: <HowItWorksVerticalDemo />, code: `<HowItWorksSection title="How it works" steps={steps} layout="vertical" />` },
      ],
    },
    {
      id: 'landing-announcement-bar',
      title: 'AnnouncementBar',
      category: 'Domain',
      abbr: 'LG',
      description: 'Dismissible top-of-page banner for promotions and announcements. Supports an optional icon, rich message content, a CTA link, and a dismiss button. Renders null once dismissed.',
      filePath: 'modules/domains/landing/nav/AnnouncementBar.tsx',
      sourceCode: `'use client';
import { AnnouncementBar } from '@/modules/domains/landing/nav/AnnouncementBar';
import { faBullhorn } from '@fortawesome/free-solid-svg-icons';

<AnnouncementBar
  icon={faBullhorn}
  message={<><span className="font-semibold">Velox 2.0 is here</span> — faster builds, smarter branch previews.</>}
  cta={{ label: 'Read the announcement', href: '#' }}
/>

// Non-dismissible promotional bar
<AnnouncementBar
  message="Black Friday — 40% off all plans this week only."
  cta={{ label: 'Claim offer', href: '#' }}
  dismissible={false}
/>`,
      variants: [
        { title: 'Default (dismissible)', layout: 'stack', preview: <AnnouncementBarDefaultDemo />, code: `<AnnouncementBar icon={faBullhorn} message={<><span className="font-semibold">Velox 2.0 is here</span> — faster builds, smarter previews.</>} cta={{ label: 'Read the announcement', href: '#' }} />` },
        { title: 'Dark (black bar)', layout: 'stack', preview: <AnnouncementBarDarkDemo />, code: `<AnnouncementBar variant="dark" message="New release: faster dashboards and smarter rules." cta={{ label: 'See what is new', href: '#' }} />` },
        { title: 'Non-dismissible promo', layout: 'stack', preview: <AnnouncementBarNoDismissDemo />, code: `<AnnouncementBar message="Black Friday — 40% off all plans." cta={{ label: 'Claim offer', href: '#' }} dismissible={false} />` },
      ],
    },
    {
      id: 'landing-mega-menu',
      title: 'MegaMenu',
      category: 'Domain',
      abbr: 'MM',
      description: 'Compound component for hover-activated mega menus. Composed of MegaMenu.Root, Trigger, Panel, Section, Item, Footer, and FeaturedCard sub-components. Use useMegaMenu() to share open/close state across multiple menus. Includes an invisible hover bridge that prevents the gap between the trigger and panel from closing the menu.',
      filePath: 'modules/domains/landing/nav/MegaMenu.tsx',
      sourceCode: `'use client';
import { MegaMenu, useMegaMenu } from '@/modules/domains/landing/nav/MegaMenu';

function Nav() {
  const { openId, open, scheduleClose, close } = useMegaMenu();
  return (
    <MegaMenu.Root id="product" openId={openId} onOpen={open} onScheduleClose={scheduleClose}>
      <MegaMenu.Trigger label="Product" isOpen={openId === 'product'} />
      {openId === 'product' && (
        <MegaMenu.Panel id="product" onOpen={open} onScheduleClose={scheduleClose} width="w-[560px]">
          <div className="grid grid-cols-[1fr_176px]">
            <MegaMenu.Section label="Platform">
              {items.map((item) => (
                <MegaMenu.Item key={item.label} {...item} iconVariant="primary" onClick={close} />
              ))}
              <MegaMenu.Footer label="See all features" href="/features" onClick={close} />
            </MegaMenu.Section>
            <MegaMenu.FeaturedCard
              eyebrow="What's new"
              title="Velox 2.0"
              description="Faster builds, smarter previews."
              primaryCta={{ label: 'Start free', href: '/pricing', onClick: close }}
            />
          </div>
        </MegaMenu.Panel>
      )}
    </MegaMenu.Root>
  );
}`,
      variants: [
        { title: 'Product menu (with FeaturedCard)', layout: 'stack', preview: <MegaMenuProductDemo />, code: `<MegaMenu.Root id="product" openId={openId} onOpen={open} onScheduleClose={scheduleClose}>\n  <MegaMenu.Trigger label="Product" isOpen={openId === 'product'} />\n  {openId === 'product' && (\n    <MegaMenu.Panel id="product" onOpen={open} onScheduleClose={scheduleClose} width="w-[560px]">\n      ...\n    </MegaMenu.Panel>\n  )}\n</MegaMenu.Root>` },
        { title: 'Resources menu (2-column grid)', layout: 'stack', preview: <MegaMenuResourcesDemo />, code: `<MegaMenu.Section label="Resources">\n  <div className="grid grid-cols-2 gap-0.5">\n    {items.map((item) => <MegaMenu.Item key={item.label} {...item} iconVariant="neutral" />)}\n  </div>\n</MegaMenu.Section>` },
      ],
    },
    {
      id: 'landing-opening-hours',
      title: 'OpeningHours',
      category: 'Domain',
      abbr: 'OH',
      description: "A business's weekly opening hours: split days, spans past midnight, today marked and an \"open now\" line in the business's own time zone.",
      filePath: 'modules/domains/landing/hours/OpeningHours.tsx',
      sourceCode: `import { OpeningHours } from '@/modules/domains/landing/hours/OpeningHours';
<OpeningHours hours={hours} timeZone="Europe/Istanbul" />`,
      variants: [
        {
          title: 'Card with "open now"',
          preview: <div className="max-w-md"><OpeningHours hours={HOURS_SHOP} timeZone="Europe/Istanbul" note="Closed on public holidays." /></div>,
          code: `<OpeningHours hours={hours} timeZone="Europe/Istanbul" note="Closed on public holidays." />`,
        },
        {
          title: 'Plain, split day and late nights',
          preview: <div className="max-w-md"><OpeningHours variant="plain" title="Kitchen hours" hours={HOURS_RESTAURANT} timeZone="Europe/Istanbul" /></div>,
          code: `<OpeningHours variant="plain" title="Kitchen hours" hours={[{ day: 'tu', open: '12:00', close: '15:00' }, { day: 'tu', open: '18:00', close: '23:00' }]} />`,
        },
        {
          title: 'Turkish labels, no status',
          preview: (
            <div className="max-w-md">
              <OpeningHours
                title="Çalışma saatleri" hours={HOURS_SHOP} showStatus={false}
                labels={{ closed: 'Kapalı', mo: 'Pazartesi', tu: 'Salı', we: 'Çarşamba', th: 'Perşembe', fr: 'Cuma', sa: 'Cumartesi', su: 'Pazar' }}
              />
            </div>
          ),
          code: `<OpeningHours title="Çalışma saatleri" showStatus={false} labels={{ closed: 'Kapalı', mo: 'Pazartesi' /* … */ }} hours={hours} />`,
        },
      ],
    },
    {
      id: 'landing-listing-cards',
      title: 'ListingCards',
      category: 'Domain',
      abbr: 'LC',
      description: 'Website listing cards for a property, a vehicle or a room: picture, status, a free-text price and period, location and key facts. A sold or booked listing stays, dimmed.',
      filePath: 'modules/domains/landing/listing/ListingCards.tsx',
      sourceCode: `import { ListingCards } from '@/modules/domains/landing/listing/ListingCards';
<ListingCards title="Current listings" listings={listings} footnote="Authorisation certificate no. 3500123" />`,
      variants: [
        {
          title: 'Estate agent, with the authorisation footnote',
          preview: <ListingCards title="Current listings" listings={LISTINGS_ESTATE} footnote="Ege Emlak · Real estate authorisation certificate no. 3500123 · Prices exclude VAT." />,
          code: `<ListingCards title="Current listings" listings={[{ title: '3+1 flat with a sea view', price: '₺8,450,000', status: 'For sale', facts: [{ icon: faBed, text: '3 bedrooms' }] }]} footnote="…" />`,
        },
        {
          title: 'Hotel rooms, wide pictures, two columns',
          preview: <ListingCards title="Rooms" listings={LISTINGS_ROOMS} columns={2} imageShape="wide" linkLabel="Ask for dates" />,
          code: `<ListingCards title="Rooms" columns={2} imageShape="wide" linkLabel="Ask for dates" listings={[{ title: 'Double room', price: '€89', period: '/ night' }]} />`,
        },
        {
          title: 'Cars for sale, with marks on the picture',
          preview: <ListingCards listings={LISTINGS_CARS.map((l, i) => (i === 0 ? { ...l, marks: ['360° view'] } : l))} columns={2} imageShape="wide" />,
          code: `<ListingCards columns={2} imageShape="wide" listings={[{ title: 'Hatchback 1.5, 2021', marks: ['360° view'], status: 'For sale' }]} />`,
        },
      ],
    },
    {
      id: 'landing-timetable',
      title: 'Timetable',
      category: 'Domain',
      abbr: 'TT',
      description: 'A weekly class or lesson timetable: a column per day, time, class, who and where, with chips that filter by class.',
      filePath: 'modules/domains/landing/schedule/Timetable.tsx',
      sourceCode: `import { Timetable } from '@/modules/domains/landing/schedule/Timetable';
<Timetable title="This week" sessions={[{ day: 0, start: '07:00', end: '08:00', name: 'Spin', who: 'Ayşe' }]} />`,
      variants: [
        {
          title: 'Gym week with a class filter',
          preview: <Timetable title="This week" sessions={TIMETABLE_GYM} note="Book your place at the front desk or in the app." />,
          code: `<Timetable title="This week" sessions={sessions} note="Book your place at the front desk." />`,
        },
        {
          title: 'Turkish, empty days left out',
          preview: <Timetable sessions={TIMETABLE_GYM} hideEmptyDays days={['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']} labels={{ all: 'Tümü', none: 'Ders yok', filter: 'Dersleri göster' }} />,
          code: `<Timetable sessions={sessions} hideEmptyDays days={['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']} labels={{ all: 'Tümü', none: 'Ders yok' }} />`,
        },
      ],
    },
    {
      id: 'landing-image-marks',
      title: 'ImageMarks',
      category: 'Domain',
      abbr: 'IM',
      description: 'Large marks set into a picture (2D, 3D, Map, Live), so a card says what kind of screen it shows. Dark glass, white text, real text for screen readers.',
      filePath: 'modules/domains/landing/media/ImageMarks.tsx',
      sourceCode: `import { ImageMarks } from '@/modules/domains/landing/media/ImageMarks';
<div className="relative"><img src="…" alt="" /><ImageMarks marks={['2D', '3D']} /></div>`,
      variants: [
        {
          title: 'On a screenshot, large and medium',
          preview: (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="relative overflow-hidden rounded-xl"><img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80" alt="" className="aspect-[16/10] w-full object-cover" /><ImageMarks marks={['2D', '3D']} /></div>
              <div className="relative overflow-hidden rounded-xl"><img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80" alt="" className="aspect-[16/10] w-full object-cover" /><ImageMarks marks={['Map', 'Live']} size="md" position="top-left" /></div>
            </div>
          ),
          code: `<ImageMarks marks={['2D', '3D']} />\n<ImageMarks marks={['Map', 'Live']} size="md" position="top-left" />`,
        },
        {
          title: 'One mark, bottom right',
          preview: (
            <div className="relative max-w-md overflow-hidden rounded-xl"><img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80" alt="" className="aspect-[16/10] w-full object-cover" /><ImageMarks marks={['Live']} size="md" position="bottom-right" /></div>
          ),
          code: `<ImageMarks marks={['Live']} size="md" position="bottom-right" />`,
        },
      ],
    },

    {
      id: 'landing-branches',
      title: 'Branches',
      category: 'Domain',
      abbr: 'BR',
      description: "A business's branches: cards with address, phone, hours and directions, and every branch as a pin on one map; picking a card moves the map, clicking a pin picks the card.",
      filePath: 'modules/domains/landing/locations/Branches.tsx',
      sourceCode: `import { Branches } from '@/modules/domains/landing/locations/Branches';
<Branches title="Our branches" branches={[{ name: 'City centre', address: '…', position: [41.03, 28.97] }]} />`,
      variants: [
        {
          title: 'Three branches on one map',
          preview: <Branches title="Our branches" branches={BRANCHES} />,
          code: `<Branches title="Our branches" branches={branches} />`,
        },
        {
          title: 'Cards only, Turkish labels',
          preview: <Branches showMap={false} branches={BRANCHES} labels={{ directions: 'Yol tarifi' }} />,
          code: `<Branches showMap={false} branches={branches} labels={{ directions: 'Yol tarifi' }} />`,
        },
      ],
    },
    {
      id: 'landing-before-after',
      title: 'BeforeAfter',
      category: 'Domain',
      abbr: 'BA',
      description: 'Before / after pictures as a keyboard-operable slider or side by side, with captions and a note on what the pictures are.',
      filePath: 'modules/domains/landing/media/BeforeAfter.tsx',
      sourceCode: `import { BeforeAfter } from '@/modules/domains/landing/media/BeforeAfter';
<BeforeAfter pairs={[{ before: '/old.jpg', after: '/new.jpg', caption: 'Kitchen' }]} note="Our own jobs." />`,
      variants: [
        {
          title: 'Slider',
          preview: <BeforeAfter title="Before and after" note="Our own jobs, photographed on site." pairs={[{ before: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=900&q=80&sat=-100', after: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=900&q=80', caption: 'Kitchen, two weeks' }]} />,
          code: `<BeforeAfter title="Before and after" pairs={[{ before: '/old.jpg', after: '/new.jpg', caption: 'Kitchen, two weeks' }]} />`,
        },
        {
          title: 'Side by side, Turkish labels',
          preview: <BeforeAfter mode="side-by-side" labels={{ before: 'Önce', after: 'Sonra' }} pairs={[{ before: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80&sat=-100', after: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80', caption: 'Fade and beard' }]} />,
          code: `<BeforeAfter mode="side-by-side" labels={{ before: 'Önce', after: 'Sonra' }} pairs={pairs} />`,
        },
      ],
    },
    {
      id: 'landing-compare-lists',
      title: 'CompareLists',
      category: 'Domain',
      abbr: 'Cx',
      description: 'Two short lists side by side, how a job is done today (crosses, muted) and with the product (ticks, primary colour). Sells the result instead of the parts; stacks on a narrow container.',
      filePath: 'modules/domains/landing/feature/CompareLists.tsx',
      sourceCode: `import { CompareLists } from '@/modules/domains/landing/feature/CompareLists';
<CompareLists before={{ label: 'Today', items: ['Someone drives out to read the meter'] }} after={{ label: 'With us', items: ['Every reading on one screen'] }} />`,
      variants: [
        {
          title: 'Today / with us',
          preview: (
            <CompareLists
              className="max-w-2xl"
              before={{ label: 'Today', items: ['Someone drives out to read each meter', 'A fault is noticed when customers call', 'Reports are typed into a spreadsheet'] }}
              after={{ label: 'With us', items: ['Every reading live on one screen', 'An alarm the moment a limit is crossed', 'Reports ready on their own'] }}
            />
          ),
          code: `<CompareLists before={{ label: 'Today', items: today }} after={{ label: 'With us', items: withUs }} />`,
        },
        {
          title: 'Lists of different length',
          preview: (
            <CompareLists
              className="max-w-2xl"
              before={{ label: 'By hand', items: ['Two people, one day a month'] }}
              after={{ label: 'Automatic', items: ['A report every morning', 'Sent to whoever needs it', 'With the days that stood out'] }}
            />
          ),
          code: `<CompareLists before={{ label: 'By hand', items: byHand }} after={{ label: 'Automatic', items: automatic }} />`,
        },
      ],
    },
    {
      id: 'landing-topic-picker',
      title: 'TopicPicker',
      category: 'Domain',
      abbr: 'Tc',
      description: 'Picture tiles a visitor recognises their own work in, each a link that filters the list below; the chosen one is marked aria-current. Six in a row on a wide container, two on a phone; smaller topics follow as chips.',
      filePath: 'modules/domains/landing/listing/TopicPicker.tsx',
      sourceCode: `import { TopicPicker } from '@/modules/domains/landing/listing/TopicPicker';
<TopicPicker topics={topics} activeId="water" more={[{ label: 'Smart parking', href: '?topic=parking' }]} />`,
      variants: [
        {
          title: 'Use cases by topic',
          layout: 'stack' as const,
          preview: <TopicPicker topics={PICKER_TOPICS} activeId="water" moreLabel="More" more={[{ label: 'Smart parking', href: '?topic=parking' }, { label: 'Vehicle tracking', href: '?topic=vehicles' }, { label: 'All', href: '?' }]} />,
          code: `<TopicPicker topics={topics} activeId={current} more={smallTopics} />`,
        },
        {
          title: 'Nothing chosen, three topics',
          layout: 'stack' as const,
          preview: <TopicPicker topics={PICKER_TOPICS.slice(0, 3)} />,
          code: `<TopicPicker topics={topics.slice(0, 3)} />`,
        },
      ],
    },
    {
      id: 'landing-quote-calculator',
      title: 'QuoteCalculator',
      category: 'Domain',
      abbr: 'QC',
      description: 'Sliders and extras that add up to an estimate with the sum written out, and a button to the quote form with the estimate in the address.',
      filePath: 'modules/domains/landing/pricing/QuoteCalculator.tsx',
      sourceCode: `import { QuoteCalculator } from '@/modules/domains/landing/pricing/QuoteCalculator';
<QuoteCalculator currency="€" baseFee={150} inputs={[{ label: 'Home size', unit: 'm²', min: 20, max: 300, rate: 4 }]} ctaHref="/contact" />`,
      variants: [
        {
          title: 'A mover',
          preview: (
            <QuoteCalculator
              title="What will it cost?" subtitle="Move the sliders for an estimate." currency="€" baseFee={150} roundTo={10} ctaHref="#"
              inputs={[{ label: 'Home size', unit: 'm²', min: 20, max: 300, step: 5, value: 80, rate: 4 }, { label: 'Floors without a lift', min: 0, max: 10, value: 0, rate: 25 }, { label: 'Distance', unit: 'km', min: 0, max: 100, step: 5, value: 10, rate: 2 }]}
              extras={[{ label: 'Packing service', price: 150 }, { label: 'Move-out cleaning', price: 120 }]}
              note="An estimate, not a binding price: the quote after the survey is the price."
            />
          ),
          code: `<QuoteCalculator currency="€" baseFee={150} roundTo={10} inputs={[…]} extras={[…]} ctaHref="/contact" />`,
        },
        {
          title: 'A cleaning service, Turkish lira, no extras',
          preview: (
            <QuoteCalculator
              title="Temizlik ne tutar?" currency="₺" locale="tr-TR" baseFee={500} roundTo={50}
              inputs={[{ label: 'Alan', unit: 'm²', min: 30, max: 400, step: 10, value: 120, rate: 18 }, { label: 'Banyo sayısı', min: 1, max: 6, value: 2, rate: 250 }]}
              labels={{ estimate: 'Tahmini tutar', base: 'Sabit ücret', cta: 'Teklif iste' }}
              ctaHref="#"
            />
          ),
          code: `<QuoteCalculator currency="₺" locale="tr-TR" baseFee={500} roundTo={50} inputs={[…]} labels={{ estimate: 'Tahmini tutar', cta: 'Teklif iste' }} />`,
        },
      ],
    },
    {
      id: 'landing-event-dates',
      title: 'EventDates',
      category: 'Domain',
      abbr: 'ED',
      description: "Tour dates, fixtures or performances: a calendar badge, the venue, a status and a ticket link; past dates drop off in the visitor's browser.",
      filePath: 'modules/domains/landing/events/EventDates.tsx',
      sourceCode: `import { EventDates } from '@/modules/domains/landing/events/EventDates';\n<EventDates title="Tour dates" dates={dates} />`,
      variants: [
        {
          title: 'Tour dates',
          preview: <EventDates title="Tour dates" dates={[{ date: '2030-10-02', time: '20:00', title: 'Live at the Arena', venue: 'Arena', city: 'Lisbon', href: '#' }, { date: '2030-10-04', time: '21:00', title: 'Club night', venue: 'Lux', city: 'Porto', status: 'Sold out' }, { date: '2030-10-09', time: '20:00', title: 'Festival', venue: 'Main stage', city: 'Madrid', status: 'Few left', href: '#' }]} />,
          code: `<EventDates title="Tour dates" dates={[{ date: '2030-10-02', time: '20:00', title: 'Live at the Arena', venue: 'Arena', city: 'Lisbon', href: '/tickets' }]} />`,
        },
        {
          title: 'Nothing coming up (past dates hidden)',
          preview: <EventDates title="Upcoming events" dates={[{ date: '2020-05-01', time: '19:00', title: 'Spring opening', city: 'Lisbon' }]} labels={{ none: 'No dates announced yet. Follow us to hear first.' }} />,
          code: `<EventDates title="Upcoming events" dates={pastDates} labels={{ none: 'No dates announced yet.' }} />`,
        },
      ],
    },
    {
      id: 'landing-careers',
      title: 'CareersSection',
      category: 'Domain',
      abbr: 'LE',
      description: 'Open positions with team, place, contract and an apply link, a team filter and an open application.',
      filePath: 'modules/domains/landing/careers/CareersSection.tsx',
      sourceCode: `import { CareersSection } from '@/modules/domains/landing/careers/CareersSection';\n<CareersSection title="Work with us" roles={roles} generalHref="/contact" />`,
      variants: [
        {
          title: 'Two teams',
          preview: <CareersSection title="Work with us" generalHref="#" roles={[{ title: 'Chef de partie', team: 'Kitchen', location: 'City centre', type: 'Full-time', description: 'Hot section, modern Mediterranean.', href: '#' }, { title: 'Host', team: 'Floor', location: 'City centre', type: 'Part-time', href: '#' }, { title: 'Pastry chef', team: 'Kitchen', location: 'Bakery', type: 'Full-time', href: '#' }]} />,
          code: `<CareersSection title="Work with us" roles={roles} generalHref="/contact" />`,
        },
        {
          title: 'No open roles, general application',
          preview: <CareersSection title="Careers" subtitle="We hire a few times a year." roles={[]} generalHref="#" />,
          code: `<CareersSection title="Careers" roles={[]} generalHref="/contact" />`,
        },
      ],
    },
    {
      id: 'landing-downloads',
      title: 'Downloads',
      category: 'Domain',
      abbr: 'DL',
      description: 'Files to download with an icon for their kind, their size and a named download link; link items, thumbnails, restricted badges, groups, a cards layout and a signed-out DownloadsSignIn box.',
      filePath: 'modules/domains/landing/downloads/Downloads.tsx',
      sourceCode: `import { Downloads } from '@/modules/domains/landing/downloads/Downloads';\n<Downloads files={[{ title: 'Catalogue 2026', href: '/catalogue.pdf', size: '2.4 MB' }]} />`,
      variants: [
        {
          title: 'Brochures and forms',
          preview: <Downloads title="Downloads" files={[{ title: 'Catalogue 2026', href: '/files/catalogue.pdf', size: '2.4 MB', description: 'All products' }, { title: 'Price list', href: '/files/prices.xlsx', size: '120 KB' }, { title: 'Press kit', href: '/files/press.zip', size: '18 MB' }]} />,
          code: `<Downloads title="Downloads" files={files} />`,
        },
        {
          title: 'Cards with covers, a restricted badge and a link',
          preview: <Downloads layout="cards" title="Resources" files={[
            { title: 'Product catalogue 2026', href: '/files/catalogue.pdf', size: '2.4 MB', thumbnail: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&q=80', thumbnailAlt: 'Catalogue cover' },
            { title: 'Installation guide', href: '/files/install.pdf', size: '860 KB', badge: 'Employees', thumbnail: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&q=80' },
            { title: 'Price list', href: '/files/prices.xlsx', size: '120 KB', badge: 'Dealers' },
            { title: 'Online documentation', href: 'https://example.com/docs', kind: 'link', description: 'Always up to date' },
          ]} />,
          code: `<Downloads layout="cards" files={[\n  { title: 'Product catalogue 2026', href: '/files/catalogue.pdf', size: '2.4 MB', thumbnail: '/img/catalogue.jpg' },\n  { title: 'Installation guide', href: '/files/install.pdf', badge: 'Employees' },\n  { title: 'Online documentation', href: 'https://example.com/docs', kind: 'link' },\n]} />`,
        },
        {
          title: 'Grouped list',
          preview: <Downloads title="Documents" files={[
            { title: 'Brochure', href: '/files/brochure.pdf', size: '1.1 MB', group: 'Sales' },
            { title: 'Handbook', href: '/files/handbook.pdf', size: '3 MB', group: 'HR', badge: 'Employees' },
            { title: 'Price list', href: '/files/prices.xlsx', size: '120 KB', group: 'Sales', thumbnail: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&q=80' },
            { title: 'Leave request form', href: '/files/leave.docx', size: '40 KB', group: 'HR', badge: 'Employees' },
            { title: 'Benefits portal', href: 'https://example.com/benefits', kind: 'link', group: 'HR' },
          ]} />,
          code: `<Downloads files={[\n  { title: 'Brochure', href: '/files/brochure.pdf', group: 'Sales' },\n  { title: 'Handbook', href: '/files/handbook.pdf', group: 'HR', badge: 'Employees' },\n]} />`,
        },
        {
          title: 'Signed out (DownloadsSignIn)',
          preview: <DownloadsSignIn title="Employee documents" heading="These files are for employees" text="Sign in with your work account to see and download them." signInLabel="Sign in" signInHref="/login" />,
          code: `import { DownloadsSignIn } from '@/modules/domains/landing/downloads/DownloadsSignIn';\n<DownloadsSignIn heading="These files are for employees" text="Sign in with your work account to see and download them." signInLabel="Sign in" signInHref="/login" />`,
        },
      ],
    },
    {
      id: 'landing-certificates',
      title: 'Certificates',
      category: 'Domain',
      abbr: 'La',
      description: 'Certificates, memberships and awards as badges with issuer, year, number and a verify link.',
      filePath: 'modules/domains/landing/trust/Certificates.tsx',
      sourceCode: `import { Certificates } from '@/modules/domains/landing/trust/Certificates';\n<Certificates items={[{ title: 'ISO 9001', issuer: 'Bureau', year: '2025', verifyHref: 'https://…' }]} />`,
      variants: [
        {
          title: 'Licences and awards',
          preview: <Certificates title="Licences and awards" items={[{ title: 'ISO 9001', issuer: 'Certification body', year: '2025', number: 'Q-4411', verifyHref: 'https://example.com' }, { title: 'Hygiene rating 5', issuer: 'Food agency', year: '2026' }, { title: 'Best new studio', issuer: 'Design awards', year: '2024' }, { title: 'Member', issuer: 'Trade association' }]} />,
          code: `<Certificates title="Licences and awards" items={items} />`,
        },
        {
          title: 'Two items, no section title',
          preview: <Certificates items={[{ title: 'ISO 27001', issuer: 'Certification body', year: '2026', number: 'IS-2081', verifyHref: 'https://example.com' }, { title: 'GDPR compliant', issuer: 'External audit', year: '2026' }]} />,
          code: `<Certificates items={[{ title: 'ISO 27001', issuer: '…', year: '2026', verifyHref: '…' }, …]} />`,
        },
      ],
    },
    {
      id: 'landing-gift-voucher',
      title: 'GiftVoucher',
      category: 'Domain',
      abbr: 'GV',
      description: 'A gift voucher card in the brand colours, amount buttons and a buy link with the amount filled in.',
      filePath: 'modules/domains/landing/gift/GiftVoucher.tsx',
      sourceCode: `import { GiftVoucher } from '@/modules/domains/landing/gift/GiftVoucher';\n<GiftVoucher businessName="Serene Spa" currency="€" amounts={[50, 100, 150]} buyHref="/shop/voucher" />`,
      variants: [
        {
          title: 'A spa voucher',
          preview: <GiftVoucher title="Give a day of calm" subtitle="A voucher for any treatment." businessName="Serene Spa" currency="€" amounts={[50, 100, 150]} buyHref="#" terms="Valid for 12 months. Not exchangeable for cash." />,
          code: `<GiftVoucher businessName="Serene Spa" currency="€" amounts={[50, 100, 150]} buyHref="/shop/voucher" terms="Valid for 12 months." />`,
        },
        {
          title: 'A restaurant, Turkish lira and labels',
          preview: <GiftVoucher title="Bir akşam yemeği hediye edin" businessName="Meyhane Ada" currency="₺" locale="tr-TR" amounts={[500, 1000, 2000]} buyHref="#" terms="12 ay geçerlidir." labels={{ card: 'Hediye çeki', buy: 'Satın al', amount: 'Tutar' }} />,
          code: `<GiftVoucher businessName="Meyhane Ada" currency="₺" locale="tr-TR" amounts={[500, 1000, 2000]} labels={{ card: 'Hediye çeki', buy: 'Satın al' }} />`,
        },
      ],
    },
    {
      id: 'landing-qr-codes',
      title: 'QrCodes',
      category: 'Domain',
      abbr: 'QR',
      description: 'QR codes to any page, or one per table for a table menu, drawn in the browser and ready to print.',
      filePath: 'modules/domains/landing/media/QrCodes.tsx',
      sourceCode: `import { QrCodes } from '@/modules/domains/landing/media/QrCodes';\n<QrCodes url="/menu" tables={6} />`,
      variants: [
        {
          title: 'One code',
          preview: <QrCodes url="/menu" caption="Scan for the menu" showPrint={false} />,
          code: `<QrCodes url="/menu" caption="Scan for the menu" />`,
        },
        {
          title: 'One per table',
          preview: <QrCodes url="/menu" tables={4} labels={{ table: 'Masa' }} />,
          code: `<QrCodes url="/menu" tables={4} labels={{ table: 'Masa' }} />`,
        },
      ],
    },
    {
      id: 'landing-newsletter',
      title: 'NewsletterSignup',
      category: 'Domain',
      abbr: 'NL',
      description: 'An e-mail sign-up with a required consent box and a privacy link; the host sends the address on. A centred page section, or a row for a site footer (layout="footer").',
      filePath: 'modules/domains/landing/newsletter/NewsletterSignup.tsx',
      sourceCode: `import { NewsletterSignup } from '@/modules/domains/landing/newsletter/NewsletterSignup';\n<NewsletterSignup onSubscribe={async (email) => subscribe(email)} privacyHref="/privacy" />`,
      variants: [
        {
          title: 'Sign-up',
          preview: <NewsletterSignup title="Stay in the loop" subtitle="News and offers, about once a month." privacyHref="#" onSubscribe={async () => true} />,
          code: `<NewsletterSignup title="Stay in the loop" privacyHref="/privacy" onSubscribe={async (email) => subscribe(email)} />`,
        },
        {
          title: 'The service refuses (shows the error)',
          preview: <NewsletterSignup title="Stay in the loop" onSubscribe={async () => false} labels={{ failed: 'That did not work. Please try again later.' }} />,
          code: `<NewsletterSignup onSubscribe={async (email) => subscribe(email)} labels={{ failed: 'That did not work.' }} />`,
        },
        {
          title: 'In a site footer (layout="footer")',
          preview: <NewsletterSignup layout="footer" title="Stay in the loop" subtitle="Product news and practical guides, about once a month." privacyHref="#" onSubscribe={async () => true} />,
          code: `<NewsletterSignup layout="footer" title="Stay in the loop" subtitle="Product news and practical guides, about once a month." privacyHref="/privacy" onSubscribe={async (email) => subscribe(email)} />`,
        },
      ],
    },
    {
      id: 'landing-reviews-strip',
      title: 'ReviewsStrip',
      category: 'Domain',
      abbr: 'RS',
      description: 'Reviews copied from Google, Instagram, Facebook or Tripadvisor with stars and source, the overall score and a link to the source.',
      filePath: 'modules/domains/landing/reviews/ReviewsStrip.tsx',
      sourceCode: `import { ReviewsStrip } from '@/modules/domains/landing/reviews/ReviewsStrip';\n<ReviewsStrip score={4.8} count={120} source="google" reviews={reviews} />`,
      variants: [
        {
          title: 'Google reviews',
          preview: <ReviewsStrip title="What guests say" score={4.8} count={128} source="google" profileHref="https://example.com" reviews={[{ name: 'Ada', rating: 5, text: 'Lovely staff and the best coffee in town.', date: 'Oct 2026' }, { name: 'Mert', rating: 5, text: 'Booked a birthday, everything was perfect.', source: 'instagram' }, { name: 'Lea', rating: 4, text: 'Great food, a little busy on Saturdays.', source: 'tripadvisor' }]} />,
          code: `<ReviewsStrip title="What guests say" score={4.8} count={128} source="google" reviews={reviews} />`,
        },
        {
          title: 'Tripadvisor, without a score',
          preview: <ReviewsStrip title="Reviews" source="tripadvisor" profileHref="https://example.com" reviews={[{ name: 'Tom', rating: 5, text: 'Our best dinner of the trip.', date: 'Sep 2026' }, { name: 'Ines', rating: 4, text: 'Friendly and fresh, book ahead.' }]} />,
          code: `<ReviewsStrip title="Reviews" source="tripadvisor" reviews={reviews} />`,
        },
      ],
    },
  ];
}
