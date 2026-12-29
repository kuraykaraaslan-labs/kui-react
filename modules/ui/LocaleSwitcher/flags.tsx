'use client';
// modules/ui/LocaleSwitcher/flags.tsx
//
// LocaleFlag: the small flag a language list shows beside a language's own name. Twenty-one flags drawn as plain SVG
// shapes on one 60 x 40 canvas (3:2), so they weigh a few hundred bytes each, need no asset pipeline and no emoji font
// (emoji flags show as two letters on Windows). The same drawings are used by kui-ejs and by the KUI WordPress theme
// (`.kui-flag`), so the three draw identical flags: change a drawing here and there together.
//
// A flag stands for a language here, which is always a simplification: English is drawn with the United Kingdom's
// flag, Portuguese with Brazil's (the variant these sites are written in), Arabic with Saudi Arabia's and Chinese with
// China's. An app that disagrees passes its own `LocaleOption.icon`, or turns the flags off.
//
// The colours are the flags' own, not theme tokens: a flag does not change with the theme.

import { cn } from '@/libs/utils/cn';

/** The drawings, by language (the part of the code before the first hyphen, lower case). Canvas: `0 0 60 40`. */
export const LOCALE_FLAGS: Record<string, React.ReactNode> = {
  en: (
    <>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#C8102E" strokeWidth="3" />
      <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="12" />
      <path d="M30 0v40M0 20h60" stroke="#C8102E" strokeWidth="7" />
    </>
  ),
  tr: (
    <>
      <rect width="60" height="40" fill="#E30A17" />
      <circle cx="22" cy="20" r="10" fill="#fff" />
      <circle cx="24.5" cy="20" r="8" fill="#E30A17" />
      <path d="M33.6 20l9.3-3-5.8 7.9V15.1l5.8 7.9z" fill="#fff" />
    </>
  ),
  de: (
    <>
      <rect width="60" height="40" fill="#FFCE00" />
      <rect width="60" height="26.7" fill="#DD0000" />
      <rect width="60" height="13.3" fill="#000" />
    </>
  ),
  fr: (
    <>
      <rect width="60" height="40" fill="#ED2939" />
      <rect width="40" height="40" fill="#fff" />
      <rect width="20" height="40" fill="#002395" />
    </>
  ),
  es: (
    <>
      <rect width="60" height="40" fill="#AA151B" />
      <rect y="10" width="60" height="20" fill="#F1BF00" />
    </>
  ),
  it: (
    <>
      <rect width="60" height="40" fill="#CE2B37" />
      <rect width="40" height="40" fill="#fff" />
      <rect width="20" height="40" fill="#009246" />
    </>
  ),
  pl: (
    <>
      <rect width="60" height="40" fill="#DC143C" />
      <rect width="60" height="20" fill="#fff" />
    </>
  ),
  ru: (
    <>
      <rect width="60" height="40" fill="#D52B1E" />
      <rect width="60" height="26.7" fill="#0039A6" />
      <rect width="60" height="13.3" fill="#fff" />
    </>
  ),
  kk: (
    <>
      <rect width="60" height="40" fill="#00AFCA" />
      <g stroke="#FEC50C" fill="none">
        <circle cx="31" cy="16" r="9.2" strokeWidth="3" strokeDasharray="1.5 1.39" />
        <path d="M17 25c4 5.6 9 5.4 14 8 5-2.6 10-2.4 14-8" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M5 3v34" strokeWidth="2.6" strokeDasharray="3 1.4" />
      </g>
      <circle cx="31" cy="16" r="6" fill="#FEC50C" />
    </>
  ),
  ky: (
    <>
      <rect width="60" height="40" fill="#E8112D" />
      <circle cx="30" cy="20" r="11.2" fill="none" stroke="#FFEF00" strokeWidth="3.6" strokeDasharray="1.8 1.72" />
      <circle cx="30" cy="20" r="8" fill="#FFEF00" />
      <g fill="none" stroke="#E8112D" strokeWidth="1.1">
        <circle cx="30" cy="20" r="5.4" />
        <path d="M25.4 17.2c3.6.4 6.8 2.6 8.2 7.2M34.6 17.2c-3.6.4-6.8 2.6-8.2 7.2" />
      </g>
    </>
  ),
  az: (
    <>
      <rect width="60" height="40" fill="#509E2F" />
      <rect width="60" height="26.7" fill="#EF3340" />
      <rect width="60" height="13.3" fill="#00B5E2" />
      <circle cx="28.5" cy="20" r="5.6" fill="#fff" />
      <circle cx="30.1" cy="20" r="4.6" fill="#EF3340" />
      <path d="M34.6 16.8l.7 1.5 1.6-.6-.6 1.6 1.5.7-1.5.7.6 1.6-1.6-.6-.7 1.5-.7-1.5-1.6.6.6-1.6-1.5-.7 1.5-.7-.6-1.6 1.6.6z" fill="#fff" />
    </>
  ),
  tk: (
    <>
      <rect width="60" height="40" fill="#00843D" />
      <rect x="8" width="11" height="40" fill="#D22630" />
      <path d="M13.5 2l3.6 3.6-3.6 3.6-3.6-3.6zM13.5 11.6l3.6 3.6-3.6 3.6-3.6-3.6zM13.5 21.2l3.6 3.6-3.6 3.6-3.6-3.6zM13.5 30.8l3.6 3.6-3.6 3.6-3.6-3.6z" fill="#FFC72C" />
      <path d="M13.5 4l1.6 1.6-1.6 1.6-1.6-1.6zM13.5 13.6l1.6 1.6-1.6 1.6-1.6-1.6zM13.5 23.2l1.6 1.6-1.6 1.6-1.6-1.6zM13.5 32.8l1.6 1.6-1.6 1.6-1.6-1.6z" fill="#00843D" />
      <circle cx="28.6" cy="10" r="6.2" fill="#fff" />
      <circle cx="30.8" cy="8.9" r="5.4" fill="#00843D" />
      <path d="M32 3.9l0.38 0.78 0.86 .1-0.62 0.59 0.16 0.86-0.77-0.4-0.77 0.4 0.16-0.86-0.62-0.59 0.86-.1zM35.4 3.3l0.38 0.78 0.86 .1-0.62 0.59 0.16 0.86-0.77-0.4-0.77 0.4 0.16-0.86-0.62-0.59 0.86-.1zM33.6 7.1l0.38 0.78 0.86 .1-0.62 0.59 0.16 0.86-0.77-0.4-0.77 0.4 0.16-0.86-0.62-0.59 0.86-.1zM37.2 6.7l0.38 0.78 0.86 .1-0.62 0.59 0.16 0.86-0.77-0.4-0.77 0.4 0.16-0.86-0.62-0.59 0.86-.1zM36 10.1l0.38 0.78 0.86 .1-0.62 0.59 0.16 0.86-0.77-0.4-0.77 0.4 0.16-0.86-0.62-0.59 0.86-.1z" fill="#fff" />
    </>
  ),
  uz: (
    <>
      <rect width="60" height="40" fill="#1EB53A" />
      <rect width="60" height="27.4" fill="#CE1126" />
      <rect width="60" height="26" fill="#fff" />
      <rect width="60" height="14" fill="#CE1126" />
      <rect width="60" height="12.6" fill="#0099B5" />
      <circle cx="11" cy="6.3" r="4.4" fill="#fff" />
      <circle cx="12.6" cy="6.3" r="4.4" fill="#0099B5" />
      <path d="M25 1.7l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM28.4 1.7l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM31.8 1.7l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM21.6 5.1l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM25 5.1l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM28.4 5.1l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM31.8 5.1l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM18.2 8.5l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM21.6 8.5l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM25 8.5l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM28.4 8.5l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1zM31.8 8.5l0.32 0.66 0.73 .1-0.53 0.5 0.13 0.73-0.65-0.34-0.65 0.34 0.13-0.73-0.53-0.5 0.73-.1z" fill="#fff" />
    </>
  ),
  // Portuguese is written for Brazil (pt-BR)
  pt: (
    <>
      <rect width="60" height="40" fill="#009C3B" />
      <path d="M30 5l24 15-24 15L6 20z" fill="#FFDF00" />
      <circle cx="30" cy="20" r="8.5" fill="#002776" />
      <path d="M21.8 18.2c5-1.4 11.4-.8 16.4 2.4" stroke="#fff" strokeWidth="1.6" fill="none" />
    </>
  ),
  ja: (
    <>
      <rect width="60" height="40" fill="#fff" />
      <circle cx="30" cy="20" r="12" fill="#BC002D" />
    </>
  ),
  ko: (
    <>
      <rect width="60" height="40" fill="#fff" />
      <g transform="rotate(33.69 30 20)">
        <path d="M20 20a10 10 0 0 1 20 0z" fill="#CD2E3A" />
        <path d="M20 20a10 10 0 0 0 20 0z" fill="#0047A0" />
        <circle cx="25" cy="20" r="5" fill="#CD2E3A" />
        <circle cx="35" cy="20" r="5" fill="#0047A0" />
      </g>
      <g stroke="#000" strokeWidth="1.7">
        <path transform="rotate(33.69 30 20)" d="M10.5 13v14M13 13v14M15.5 13v14M44.5 13v6M44.5 21v6M47 13v6M47 21v6M49.5 13v6M49.5 21v6" />
        <path transform="rotate(-33.69 30 20)" d="M10.5 13v14M13 13v6M13 21v6M15.5 13v14M44.5 13v6M44.5 21v6M47 13v14M49.5 13v6M49.5 21v6" />
      </g>
    </>
  ),
  nl: (
    <>
      <rect width="60" height="40" fill="#21468B" />
      <rect width="60" height="26.7" fill="#fff" />
      <rect width="60" height="13.3" fill="#AE1C28" />
    </>
  ),
  sv: (
    <>
      <rect width="60" height="40" fill="#006AA7" />
      <path d="M22.5 0v40M0 20h60" stroke="#FECC02" strokeWidth="8" />
    </>
  ),
  el: (
    <>
      <rect width="60" height="40" fill="#0D5EAF" />
      <path d="M0 6.67h60M0 15.56h60M0 24.44h60M0 33.33h60" stroke="#fff" strokeWidth="4.44" />
      <rect width="22.22" height="22.22" fill="#0D5EAF" />
      <path d="M11.11 0v22.22M0 11.11h22.22" stroke="#fff" strokeWidth="4.44" />
    </>
  ),
  // Arabic: Saudi Arabia's flag, its inscription and sword reduced to strokes (they cannot be drawn at this size)
  ar: (
    <>
      <rect width="60" height="40" fill="#006C35" />
      <path d="M20 11h20M16 16.5h28M21 22h18" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M17 29.5h25M40 27v5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  zh: (
    <>
      <rect width="60" height="40" fill="#EE1C25" />
      <path
        fill="#FFFF00"
        d="M10 4L11.3 8.1L15.7 8.1L12.2 10.7L13.5 14.9L10 12.3L6.5 14.9L7.8 10.7L4.3 8.1L8.7 8.1zM18.3 5L19.2 3.9L18.5 2.7L19.8 3.3L20.8 2.2L20.7 3.6L22 4.2L20.6 4.5L20.4 5.9L19.7 4.7zM22 8.3L23.3 7.6L23.1 6.2L24.1 7.2L25.4 6.6L24.8 7.9L25.8 8.9L24.3 8.7L23.7 10L23.5 8.5zM22.1 13.5L23.5 13.4L23.9 12L24.4 13.4L25.9 13.3L24.7 14.2L25.2 15.6L24 14.8L22.9 15.7L23.3 14.3zM18.4 16.8L19.8 17.3L20.7 16.1L20.6 17.6L22 18.1L20.6 18.5L20.5 19.9L19.7 18.7L18.3 19.1L19.2 18z"
      />
    </>
  ),
};

/** The key of a locale code in `LOCALE_FLAGS`: `pt-BR` and `PT` are `pt`. */
export function localeFlagKey(code: string): string {
  return code.split('-')[0].toLowerCase();
}

/** True when `LocaleFlag` has a drawing for this locale code. */
export function hasLocaleFlag(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(LOCALE_FLAGS, localeFlagKey(code));
}

export type LocaleFlagProps = {
  /** BCP 47 code: `en`, `pt-BR`. Only the language part is read. */
  code: string;
  className?: string;
};

/**
 * The flag of a language, 24 x 16 px (1.5rem x 1rem) with a 3 px corner and a hairline so a white flag keeps its edge
 * on a white surface. Decorative (`aria-hidden`): the language's name beside it is the label. Renders nothing for a
 * language it has no drawing for (ask `hasLocaleFlag` first to draw a stand-in).
 */
export function LocaleFlag({ code, className }: LocaleFlagProps) {
  if (!hasLocaleFlag(code)) return null;
  return (
    <svg
      data-flag={localeFlagKey(code)}
      viewBox="0 0 60 40"
      aria-hidden="true"
      focusable="false"
      className={cn('block h-4 w-6 flex-none rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.12)]', className)}
    >
      {LOCALE_FLAGS[localeFlagKey(code)]}
    </svg>
  );
}
