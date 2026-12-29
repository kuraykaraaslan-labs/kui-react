import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { needsCrossOrigin } from './crossOrigin';
import { VideoPlayer } from './index';

const player = (subtitle?: string) => (
  <VideoPlayer src="https://videos.example.com/a.mp4" enableCast={false} subtitles={subtitle ? [{ label: 'English', srclang: 'en', src: subtitle }] : undefined} />
);

describe('VideoPlayer crossorigin', () => {
  it('is set only for subtitles of another origin, so that a video host without CORS still plays', () => {
    const attribute = (subtitle?: string) => render(player(subtitle)).container.querySelector('video')?.getAttribute('crossorigin');
    expect(attribute()).toBeNull();
    expect(attribute('/en.vtt')).toBeNull();
    expect(attribute(`${window.location.origin}/en.vtt`)).toBeNull();
    expect(attribute('https://cdn.example.com/en.vtt')).toBe('anonymous');
  });

  it('is decided by the shape of the address on the server', () => {
    expect(renderToString(player('/en.vtt'))).not.toMatch(/crossorigin/i);
    expect(renderToString(player('https://cdn.example.com/en.vtt'))).toMatch(/crossorigin="anonymous"/i);
  });

  it('is not fooled by an address that only begins like the page', () => {
    expect(needsCrossOrigin([{ src: 'https://a.example.com.evil.test/en.vtt' }], 'https://a.example.com')).toBe(true);
    expect(needsCrossOrigin([{ src: 'blob:https://a.example.com/1' }, { src: 'data:text/vtt,WEBVTT' }], 'https://a.example.com')).toBe(false);
  });
});
