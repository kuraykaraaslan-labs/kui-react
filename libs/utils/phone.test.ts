import { describe, expect, it } from 'vitest';
import { countryOfPhone, DIAL_COUNTRIES, dialPlan, internationalPhone } from './phone';

describe('internationalPhone', () => {
  it.each([
    ['0532 123 45 67', 'TR', '+90 532 123 45 67'],
    ['5321234567', 'TR', '+90 532 123 45 67'],
    ['+90 (0) 532 123-45-67', 'US', '+90 532 123 45 67'],
    ['00 90 532 1234567', 'US', '+90 532 123 45 67'],
    ['(212) 555-0100', 'US', '+1 212 555 0100'],
    ['06 12345678', 'IT', '+39 06 12345678'], // Italy keeps its 0
    ['0171 1234567', 'DE', '+49 171 1234567'],
    ['８(９１２)3456789', 'RU', '+7 912 345 67 89'],
    ['+44 7400 123456', 'TR', '+44 7400 123456'],
    ['0212 555 00 00 ext 12', 'TR', '0212 555 00 00 ext 12'],
    ['+90 ', 'TR', ''],
    ['', 'TR', ''],
  ])('%s in %s is %s', (text, country, out) => expect(internationalPhone(text, country)).toBe(out));

  it('is stable: a number it wrote stays the same', () => {
    for (const c of DIAL_COUNTRIES) {
      const plan = dialPlan(c)!;
      const n = `+${plan.code} ${'5'.repeat(9)}`;
      expect(internationalPhone(internationalPhone(n, c), c)).toBe(internationalPhone(n, c));
    }
  });
});

describe('countryOfPhone', () => {
  it('knows the country by the longest code, and the largest one of a shared code', () => {
    expect(countryOfPhone('+355 66')).toBe('AL');
    expect(countryOfPhone('+1 555')).toBe('US');
    expect(countryOfPhone('+44 7')).toBe('GB');
  });
  it('keeps the chosen country while its code fits', () => {
    expect(countryOfPhone('+1 555', 'CA')).toBe('CA');
    expect(countryOfPhone('+49 1', 'CA')).toBe('DE');
  });
});
