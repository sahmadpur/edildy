import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { az, en, ru } from '@edildy/i18n';
import { describe, expect, it } from 'vitest';
import Landing from '../src/components/Landing.astro';
import LegalPage from '../src/components/LegalPage.astro';
import { LEGAL, linkEmails } from '../src/legal';

const render = async (lang: 'az' | 'en' | 'ru') => {
  const container = await AstroContainer.create();
  return container.renderToString(Landing, { props: { lang } });
};

describe('landing page', () => {
  it('renders every section, Mobile right after How', async () => {
    const html = await render('en');
    expect(html).toContain('<html lang="en"');
    expect(html).toContain(`<title>${en.landing.meta.title}</title>`);
    const order = ['how', 'mobile', 'proof', 'reports', 'faq'].map((id) => html.indexOf(`id="${id}"`));
    for (const at of order) expect(at).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain(en.landing.hero.title);
    expect(html).toContain(en.landing.faq.q1.q);
  });

  it('serves English at the root and the others under /az/ and /ru/, with matching hreflang links', async () => {
    const english = await render('en');
    expect(english).toContain(en.landing.hero.title);
    expect(english).not.toContain(az.landing.hero.title);
    const azerbaijani = await render('az');
    expect(azerbaijani).toContain('<html lang="az"');
    expect(azerbaijani).toContain(az.landing.hero.title);
    expect(azerbaijani).toContain(`<title>${az.landing.meta.title}</title>`);
    const russian = await render('ru');
    expect(russian).toContain(ru.landing.hero.title);
    for (const html of [english, azerbaijani, russian]) {
      expect(html).toContain('hreflang="en" href="https://edildy.com/"');
      expect(html).toContain('hreflang="az" href="https://edildy.com/az/"');
      expect(html).toContain('hreflang="ru" href="https://edildy.com/ru/"');
      expect(html).toContain('hreflang="x-default" href="https://edildy.com/"');
    }
    expect(azerbaijani).toContain('<link rel="canonical" href="https://edildy.com/az/"');
    // The switch itself: three links, the current one marked.
    expect(azerbaijani).toContain('href="/" hreflang="en"');
    expect(azerbaijani).toContain('href="/ru/" hreflang="ru"');
    expect(azerbaijani).toMatch(/href="\/az\/" hreflang="az"[^>]*aria-current="page"/);
    expect(english).toMatch(/href="\/" hreflang="en"[^>]*aria-current="page"/);
  });

  it('points Log in at the platform URL from the environment', async () => {
    const html = await render('az');
    expect(html).toContain('href="https://platform.example.test/login" data-testid="login"');
    // No self-registration.
    expect(html).not.toContain('/signup');
  });

  it('opens the pilot request dialog from every pilot button, mailto without JavaScript', async () => {
    const html = await render('az');
    for (const id of ['hero-contact', 'nav-pilot', 'close-pilot', 'faq-pilot'])
      expect(html).toMatch(new RegExp(`href="mailto:hello@edildy.com" data-testid="${id}" data-pilot-open aria-haspopup="dialog" aria-controls="pilot"`));
    expect(html).toContain('<dialog class="pilot" id="pilot" aria-labelledby="pilot-title"');
    expect(html).toContain(az.landing.pilot.title);
    for (const name of ['name', 'company', 'email', 'phone', 'country', 'teamSize', 'message', 'website'])
      expect(html).toContain(`name="${name}"`);
    // The honeypot is out of the tab order and hidden from screen readers.
    expect(html).toMatch(/class="pilot__hp" aria-hidden="true"[\s\S]*name="website" type="text" tabindex="-1" autocomplete="off"/);
  });

  it('lists every country in the page language, Azerbaijan first', async () => {
    const english = await render('en');
    const countries = [...english.matchAll(/<option value="([A-Z]{2})">([^<]+)<\/option>/g)];
    expect(countries[0]?.slice(1)).toEqual(['AZ', 'Azerbaijan']);
    expect(countries.length).toBeGreaterThan(240);
    expect(countries.map((c) => c[2])).toContain('Germany');
    const azerbaijani = await render('az');
    expect(azerbaijani).toContain('<option value="AZ">Azərbaycan</option>');
    const russian = await render('ru');
    expect(russian).toContain('<option value="AZ">Азербайджан</option>');
  });

  it('links both app downloads: the App Store listing and the Android APK redirect', async () => {
    const html = await render('en');
    expect(html).toContain('href="https://apps.apple.com/app/id6820003053" data-testid="download-ios"');
    expect(html).toContain('href="/download/android" data-testid="download-android"');
    expect(html).toContain(en.landing.mobile.androidMeta);
  });

});

describe('legal pages', () => {
  const renderLegal = async (lang: 'az' | 'en' | 'ru', kind: 'privacy' | 'terms') => {
    const container = await AstroContainer.create();
    return container.renderToString(LegalPage, { props: { lang, kind } });
  };

  it('renders the privacy policy with every section, the date and mailto links', async () => {
    const html = await renderLegal('en', 'privacy');
    expect(html).toContain('<html lang="en"');
    expect(html).toContain(en.landing.legal.privacyTitle);
    expect(html).toContain('Last updated: 11 November 2026');
    for (const s of LEGAL.en.privacy.sections) {
      expect(html).toContain(`id="${s.id}"`);
      expect(html).toContain(`href="#${s.id}"`);
    }
    expect(html).toContain('href="mailto:sohrab.ahmadpur@gmail.com"');
    expect(html).toContain('href="mailto:hello@edildy.com"');
    expect(html).not.toContain('being written');
  });

  it('has the account deletion section the stores look for, in every language', async () => {
    for (const lang of ['az', 'en', 'ru'] as const) {
      const html = await renderLegal(lang, 'privacy');
      const section = LEGAL[lang].privacy.sections.find((s) => s.id === 'delete');
      expect(section, lang).toBeDefined();
      expect(html).toContain('id="delete"');
      expect(html).toContain(section?.title);
    }
    expect(LEGAL.en.privacy.sections.find((s) => s.id === 'delete')?.title).toBe('How to delete your account / data');
  });

  it('renders the Azerbaijani terms', async () => {
    const html = await renderLegal('az', 'terms');
    expect(html).toContain('<html lang="az"');
    expect(html).toContain(az.landing.legal.termsTitle);
    expect(html).toContain('Son yenilənmə: 11 noyabr 2026');
    expect(html).toContain('Azərbaycan Respublikasının');
  });

  it('keeps the same sections, in the same order, in all three languages', () => {
    for (const kind of ['privacy', 'terms'] as const) {
      const ids = LEGAL.az[kind].sections.map((s) => s.id);
      expect(new Set(ids).size, kind).toBe(ids.length);
      expect(LEGAL.en[kind].sections.map((s) => s.id), kind).toEqual(ids);
      expect(LEGAL.ru[kind].sections.map((s) => s.id), kind).toEqual(ids);
      for (const lang of ['az', 'en', 'ru'] as const)
        for (const s of LEGAL[lang][kind].sections) expect(s.body.length, `${lang} ${kind} ${s.id}`).toBeGreaterThan(0);
    }
    // No Azerbaijani letters left in the other two languages (the name of the country is written in each language).
    expect(JSON.stringify([LEGAL.en, LEGAL.ru])).not.toMatch(/[əƏğĞışŞ]/u);
    expect(ru.landing.legal.updated).toContain('{{date}}');
  });

  it('turns e-mail addresses into separate parts without eating the punctuation', () => {
    expect(linkEmails('Write to a.b@example.com. Thanks')).toEqual([
      { text: 'Write to ', email: false },
      { text: 'a.b@example.com', email: true },
      { text: '. Thanks', email: false },
    ]);
  });
});
