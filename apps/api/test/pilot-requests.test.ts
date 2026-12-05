import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './app';

const URL = '/api/v1/public/pilot-requests';
const valid = {
  name: 'Aysel Məmmədova',
  company: 'Caspian Foods',
  email: 'Aysel@Example.com',
  phone: '+994 50 123 45 67',
  country: 'AZ',
  teamSize: '51-200',
  message: 'Five branches in Baku.',
  language: 'en',
  website: '',
};

describe('POST /public/pilot-requests', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('mails the request to PILOT_REQUEST_EMAIL without a login, the country in the subject and Reply-To the sender', async () => {
    const res = await t.http().post(URL).send(valid);
    expect(res.status).toBe(204);
    const mail = t.mailer.lastTo('pilots@edildy.test');
    expect(mail).toMatchObject({
      subject: 'Pilot request · Azerbaijan · Caspian Foods',
      replyTo: 'aysel@example.com',
    });
    for (const line of [
      'Name: Aysel Məmmədova',
      'Phone: +994 50 123 45 67',
      'Country: Azerbaijan (AZ)',
      'Team size: 51-200',
      'Five branches in Baku.',
    ])
      expect(mail?.text).toContain(line);
  });

  it('sends every country, not only Azerbaijan', async () => {
    const res = await t
      .http()
      .post(URL)
      .send({ ...valid, country: 'DE', company: 'Berlin GmbH', phone: '', message: '' });
    expect(res.status).toBe(204);
    const mail = t.mailer.lastTo('pilots@edildy.test');
    expect(mail?.subject).toBe('Pilot request · Germany · Berlin GmbH');
    expect(mail?.text).not.toContain('Phone:');
  });

  it('answers a filled honeypot with the same success and sends nothing', async () => {
    const before = t.mailer.sent.length;
    const res = await t
      .http()
      .post(URL)
      .send({ ...valid, website: 'https://spam.example' });
    expect(res.status).toBe(204);
    expect(t.mailer.sent.length).toBe(before);
  });

  it('refuses a bad body with VALIDATION_FAILED', async () => {
    const res = await t
      .http()
      .post(URL)
      .send({ ...valid, email: 'not-an-email', country: 'Azerbaijan' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('fails, rather than thanking, when the mail cannot be sent', async () => {
    t.mailer.failFor.add('pilots@edildy.test');
    try {
      const res = await t.http().post(URL).send(valid);
      expect(res.status).toBe(500);
    } finally {
      t.mailer.failFor.delete('pilots@edildy.test');
    }
  });
});

describe('POST /public/pilot-requests limits and configuration', () => {
  it('rate-limits by IP', async () => {
    const t = await createTestApp({ RL_PILOT_IP_PER_HOUR: '2', TRUST_PROXY: 'true' });
    try {
      // Behind one trusted proxy the client IP is the last X-Forwarded-For entry. Random per run, as the counters live
      // in Postgres.
      const octet = () => Math.floor(Math.random() * 250) + 1;
      const ip = `203.0.113.${octet()}`;
      const ip2 = `198.51.100.${octet()}`;
      const post = (from: string) => t.http().post(URL).set('X-Forwarded-For', from).send(valid);
      expect((await post(ip)).status).toBe(204);
      expect((await post(ip)).status).toBe(204);
      const limited = await post(ip);
      expect(limited.status).toBe(429);
      expect(limited.body.error.code).toBe('RATE_LIMITED');
      expect((await post(ip2)).status).toBe(204);
    } finally {
      await t.close();
    }
  });

  it('answers with an error and sends nothing while PILOT_REQUEST_EMAIL is unset (an empty value counts as unset)', async () => {
    const t = await createTestApp({ PILOT_REQUEST_EMAIL: '' });
    try {
      const res = await t.http().post(URL).send(valid);
      expect(res.status).toBe(500);
      expect(t.mailer.sent).toHaveLength(0);
    } finally {
      await t.close();
    }
  });
});
