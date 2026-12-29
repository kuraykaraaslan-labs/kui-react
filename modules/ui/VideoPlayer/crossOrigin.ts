import type { SubtitleTrack } from './types';

/**
 * Whether the `<video>` needs `crossorigin="anonymous"`: only when a subtitle comes from another origin, where browsers
 * require it. The attribute applies to the video too, so setting it for more blocks every video host that sends no
 * Access-Control-Allow-Origin. `origin` is that of the page, or null while it is not known (server rendering).
 */
export const needsCrossOrigin = (subtitles: readonly Pick<SubtitleTrack, 'src'>[] | undefined, origin: string | null): boolean =>
  !!subtitles?.some(({ src }) => /^(https?:)?\/\//i.test(src) && !(origin && src.startsWith(`${origin}/`)));
