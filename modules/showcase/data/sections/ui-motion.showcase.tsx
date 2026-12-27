'use client';
import { faCode, faDatabase, faKey, faLayerGroup, faRocket, faServer } from '@fortawesome/free-solid-svg-icons';
import { faCss3Alt, faJava, faNodeJs, faReact } from '@fortawesome/free-brands-svg-icons';
import { FlipTiles, type FlipTileItem } from '@/modules/ui/FlipTiles';
import { Terminal, type TerminalCommand } from '@/modules/ui/Terminal';
import { TypingText } from '@/modules/ui/TypingText';
import type { ShowcaseComponent } from '../showcase.types';

const WORDS = ['SaaS platforms', 'IoT systems', 'BIM automation'];

const MARKS: FlipTileItem[] = [
  { icon: faReact, title: 'React', text: 'Interfaces' },
  { icon: faCss3Alt, title: 'CSS', text: 'Layout and motion' },
  { icon: faJava, title: 'Java', text: 'Services' },
  { icon: faNodeJs, title: 'Node.js', text: 'APIs and tools' },
];
const SKILLS: FlipTileItem[] = [
  { icon: faCode, title: 'Clean code' },
  { icon: faKey, title: 'Authentication' },
  { icon: faDatabase, title: 'Data' },
  { icon: faServer, title: 'Servers' },
  { icon: faLayerGroup, title: 'Caching' },
  { icon: faRocket, title: 'Releases' },
];
const CARDS: FlipTileItem[] = [
  { icon: faLayerGroup, title: 'Platforms', text: 'Tenants, billing and permissions in one place.' },
  { icon: faServer, title: 'Operations', text: 'Logs, alarms and releases without surprises.', tone: 'secondary' },
  { icon: faRocket, title: 'Products', text: 'From the first sketch to people using it.', tone: 'accent' },
];

const COMMANDS: TerminalCommand[] = [
  { name: 'whoami', description: 'show who you are talking to', run: () => 'ada lovelace, engineer' },
  { name: 'status', description: 'current availability', run: () => ({ text: '✓ Open to new projects', tone: 'success' }) },
  { name: 'exit', description: 'close the terminal', aliases: ['logout'], run: () => "this terminal doesn't have a door." },
];

export function buildMotionData(): ShowcaseComponent[] {
  return [
    {
      id: 'typing-text',
      title: 'TypingText',
      category: 'Atom',
      abbr: 'Ty',
      description:
        'A line whose last words are typed, held, erased and replaced by the next phrase. The line keeps room for its longest phrase, so nothing below moves. The server renders the first phrase as plain text; screen readers and reduced motion keep it. Pointing at the line or `paused` stops it; `loop={false}` ends on the last phrase.',
      filePath: 'modules/ui/TypingText.tsx',
      since: '2026-12',
      whenToUse: 'One headline of a personal or marketing page that names several things one after another.',
      whenNotToUse: 'Text people must read in full (list the phrases instead), more than one line on a page, or streamed answers (ChatThread `pending`).',
      relatedTo: ['flip-tiles', 'terminal', 'countdown'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['Decorative motion (aria-hidden) beside steady text'],
        notes: 'Screen readers get the first phrase only. Reduced motion shows it without typing. It moves for longer than 5 seconds, so WCAG 2.2.2 wants a way to stop it: wire `paused` to a visible pause control, or use `loop={false}` with few phrases.',
      },
      designTokens: ['--primary'],
      sourceCode: `'use client';
import { TypingText } from '@/modules/ui/TypingText';

<TypingText as="h1" before="I build " words={['SaaS platforms', 'IoT systems', 'BIM automation']} />`,
      variants: [
        {
          title: 'Headline',
          preview: <TypingText as="p" className="text-3xl font-bold text-text-primary" before="I build " words={WORDS} />,
          code: `<TypingText as="h1" className="text-3xl font-bold" before="I build " words={['SaaS platforms', 'IoT systems', 'BIM automation']} />`,
        },
        {
          title: 'Once, with its own colour',
          preview: <TypingText as="p" className="text-xl font-semibold text-text-primary" before="Ready for " words={['a sketch', 'a prototype', 'production']} after="." loop={false} wordClassName="text-secondary" />,
          code: `<TypingText as="p" before="Ready for " words={['a sketch', 'a prototype', 'production']} after="." loop={false} wordClassName="text-secondary" />`,
        },
        {
          title: 'Paused',
          preview: <TypingText as="p" className="text-xl font-semibold text-text-primary" before="I build " words={WORDS} paused />,
          code: `<TypingText as="p" before="I build " words={words} paused={paused} />`,
        },
      ],
    },
    {
      id: 'flip-tiles',
      title: 'FlipTiles',
      category: 'Molecule',
      abbr: 'Fl',
      description:
        'A grid of tiles that turn from an icon to their words on hover, keyboard focus or a tap. Columns follow the width of the group\'s own place. Three sizes: `lg` marks, `sm` marks six to a row, and `card` with the title in front and the text behind. The first time the group comes into view its tiles turn once, one after another (`introduce`).',
      filePath: 'modules/ui/FlipTiles.tsx',
      since: '2026-12',
      whenToUse: 'Technologies, skills or services where the icon carries the page and the words are a detail.',
      whenNotToUse: 'Content people must compare or read at once (Card, DescriptionList), or tiles that lead somewhere (Card with a link).',
      relatedTo: ['card', 'typing-text', 'terminal'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['List with focusable items'],
        notes: 'The words are ordinary text in a list whichever side shows; the icon side is hidden from screen readers. Each tile takes keyboard focus and turns with it. Reduced motion: no introduction, and a tile changes sides without the turn.',
      },
      designTokens: ['--primary', '--primary-hover', '--primary-fg', '--primary-subtle', '--secondary-hover', '--secondary-fg', '--accent-hover', '--accent-fg', '--surface-base', '--surface-sunken', '--text-primary'],
      sourceCode: `'use client';
import { FlipTiles } from '@/modules/ui/FlipTiles';
import { faReact } from '@fortawesome/free-brands-svg-icons';

<FlipTiles items={[{ icon: faReact, title: 'React', text: 'Interfaces' }]} />`,
      variants: [
        {
          title: 'Large marks',
          layout: 'stack',
          preview: <FlipTiles items={MARKS} />,
          code: `<FlipTiles items={[{ icon: faReact, title: 'React', text: 'Interfaces' }, …]} />`,
        },
        {
          title: 'Small marks',
          layout: 'stack',
          preview: <FlipTiles items={SKILLS} size="sm" introduce={false} />,
          code: `<FlipTiles items={skills} size="sm" introduce={false} />`,
        },
        {
          title: 'Cards, one colour each',
          layout: 'stack',
          preview: <FlipTiles items={CARDS} size="card" introduce={false} />,
          code: `<FlipTiles size="card" items={[{ icon: faServer, title: 'Operations', text: '…', tone: 'secondary' }, …]} />`,
        },
      ],
    },
    {
      id: 'terminal',
      title: 'Terminal',
      category: 'Organism',
      abbr: 'Tm',
      description:
        'A small shell for a page. The app gives its own commands (text, lines, a tone, or a promise); built in are help, clear, echo, date and history, and with `files` a made-up tree in memory with ls, cd, pwd, cat, mkdir, touch and rm. Arrow keys recall lines, Tab completes, Ctrl+L clears. It runs nothing on a machine. Always dark, from the theme\'s dark tokens.',
      filePath: 'modules/ui/Terminal/Terminal.tsx',
      since: '2026-12',
      whenToUse: 'A playful introduction on a personal or developer page, or a small command surface the app answers itself.',
      whenNotToUse: 'Code to copy (CodeBlock), logs (LogViewer), a real remote shell, or the only way to reach something: say it on the page too.',
      relatedTo: ['code-block', 'log-viewer', 'typing-text', 'flip-tiles'],
      a11y: {
        wcagLevel: 'AA',
        ariaPatterns: ['Log (role="log")', 'Labelled text field'],
        notes: 'New output is announced politely by the log. Tab completes only when something is typed, so an empty prompt never traps the keyboard; Shift+Tab always leaves. The frame shows the focus. Hide it on phones where a keyboard would cover it.',
      },
      designTokens: ['--surface-base', '--surface-raised', '--border', '--border-focus', '--text-primary', '--text-secondary', '--primary', '--success', '--warning', '--error'],
      sourceCode: `'use client';
import { Terminal } from '@/modules/ui/Terminal';

<Terminal
  title="about.sh"
  seed={[{ command: 'whoami', output: 'ada lovelace, engineer' }]}
  commands={[{ name: 'whoami', description: 'show who you are talking to', run: () => 'ada lovelace, engineer' }]}
  files={{ 'projects/engine.md': 'The analytical engine.', 'about.md': 'Notes and numbers.' }}
/>`,
      variants: [
        {
          title: 'Own commands and files',
          layout: 'stack',
          preview: (
            <Terminal
              title="about.sh"
              className="mx-auto w-full max-w-md"
              commands={COMMANDS}
              seed={[
                { command: 'whoami', output: 'ada lovelace, engineer' },
                { command: 'status', output: { text: '✓ Open to new projects', tone: 'success' } },
              ]}
              files={{ 'projects/engine.md': 'The analytical engine.', 'about.md': 'Notes and numbers.' }}
            />
          ),
          code: `<Terminal
  title="about.sh"
  commands={[
    { name: 'whoami', description: 'show who you are talking to', run: () => 'ada lovelace, engineer' },
    { name: 'status', description: 'current availability', run: () => ({ text: '✓ Open to new projects', tone: 'success' }) },
  ]}
  seed={[{ command: 'whoami', output: 'ada lovelace, engineer' }]}
  files={{ 'projects/engine.md': 'The analytical engine.', 'about.md': 'Notes and numbers.' }}
/>`,
        },
        {
          title: 'Built-in commands only, lower',
          layout: 'stack',
          preview: <Terminal className="mx-auto w-full max-w-md" bodyClassName="h-40" prompt=">" seed={[{ command: 'echo hello', output: 'hello' }]} />,
          code: `<Terminal bodyClassName="h-40" prompt=">" seed={[{ command: 'echo hello', output: 'hello' }]} />`,
        },
      ],
    },
  ];
}
