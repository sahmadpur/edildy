// @ts-check
import http from 'node:http';
import sitemap from '@astrojs/sitemap';
import { defineConfig, envField } from 'astro/config';

const locales = ['en', 'az', 'ru'];

/** @typedef {(req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void} Middleware */

/**
 * `astro dev` only: forwards /api/* to the local API, as deploy/Caddyfile does on edildy.com. Vite's own
 * `server.proxy` never sees these requests: Astro puts its trailing-slash check (a 404 for /api/v1/...) at the front
 * of the middleware stack after the other plugins have run. This `post` plugin goes in front of that.
 * @param {string} target
 */
function devApiProxy(target) {
  /** @type {Middleware} */
  const forward = (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next();
    const url = new URL(req.url, target);
    const headers = { ...req.headers, host: url.host };
    const upstream = http.request(url, { method: req.method, headers }, (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    });
    upstream.on('error', () => {
      res.statusCode = 502;
      res.end(`The API at ${target} is not answering. Start it, or set API_URL.`);
    });
    req.pipe(upstream);
  };
  return {
    name: 'edildy:dev-api-proxy',
    enforce: 'post',
    apply: 'serve',
    /** @param {{ middlewares: { stack: { route: string; handle: Middleware }[] } }} server */
    configureServer(server) {
      return () => {
        server.middlewares.stack.unshift({ route: '', handle: forward });
      };
    },
  };
}

export default defineConfig({
  site: 'https://edildy.com',
  output: 'static',
  trailingSlash: 'always',
  // English is at the root (/, /privacy/), Azerbaijani and Russian under /az/ and /ru/.
  i18n: {
    defaultLocale: 'en',
    locales,
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: Object.fromEntries(locales.map((l) => [l, l])) } })],
  // English used to live under /en/. The landing's Caddyfile answers these with a real 301; these pages cover
  // `astro dev` and any host without it.
  redirects: { '/en/': '/', '/en/privacy/': '/privacy/', '/en/terms/': '/terms/' },
  // The pilot request form posts to /api on the same origin: Caddy in production, this proxy locally.
  vite: { plugins: [devApiProxy(process.env.API_URL ?? 'http://localhost:3000')] },
  env: {
    schema: {
      /** The platform web app the Login and Sign up links go to: https://admin.edildy.com in production, the Vite dev server locally. */
      PLATFORM_URL: envField.string({ context: 'client', access: 'public', url: true, default: 'http://localhost:5173' }),
    },
  },
});
