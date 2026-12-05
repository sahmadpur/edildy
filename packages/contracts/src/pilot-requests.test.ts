import { describe, expect, it } from 'vitest';
import { COUNTRY_CODES, PILOT_FIRST_COUNTRY, pilotRequestInputSchema } from './pilot-requests.js';

const valid = {
  name: 'Aysel Məmmədova',
  company: 'Caspian Foods',
  email: ' Aysel@Example.com ',
  country: 'AZ',
};

describe('pilot request input', () => {
  it('trims and lowercases the e-mail and drops empty optional fields', () => {
    const parsed = pilotRequestInputSchema.parse({ ...valid, phone: '  ', message: '', teamSize: '11-50' });
    expect(parsed).toMatchObject({ email: 'aysel@example.com', teamSize: '11-50' });
    expect(parsed.phone).toBeUndefined();
    expect(parsed.message).toBeUndefined();
  });

  it('accepts only known country codes and team sizes', () => {
    expect(pilotRequestInputSchema.safeParse({ ...valid, country: 'Azerbaijan' }).success).toBe(false);
    expect(pilotRequestInputSchema.safeParse({ ...valid, country: 'ZZ' }).success).toBe(false);
    expect(pilotRequestInputSchema.safeParse({ ...valid, teamSize: '5' }).success).toBe(false);
  });

  it('requires a name, a company and an e-mail', () => {
    for (const key of ['name', 'company', 'email'] as const) {
      expect(pilotRequestInputSchema.safeParse({ ...valid, [key]: '' }).success, key).toBe(false);
    }
  });

  it('accepts a filled honeypot, so a bot cannot tell it was caught', () => {
    expect(pilotRequestInputSchema.safeParse({ ...valid, website: 'https://spam.example' }).success).toBe(
      true,
    );
  });

  it('lists every country once, Azerbaijan among them, and names each one', () => {
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length);
    expect(COUNTRY_CODES).toContain(PILOT_FIRST_COUNTRY);
    const names = new Intl.DisplayNames('en', { type: 'region' });
    for (const code of COUNTRY_CODES) expect(names.of(code), code).not.toBe(code);
  });
});
