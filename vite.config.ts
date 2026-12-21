import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { APP_NAME } from './src/config.ts';

// On GitHub the path follows the repository name, so renaming the repository needs no edit here.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? pkg.name;
const base = `/${repo}/`;

/**
 * The browser itself guarantees that no financial data leaves the device: the built page may not
 * talk to any other server. Only in the build, because Vite's dev server needs inline scripts.
 */
function contentSecurityPolicy(): Plugin {
  const csp = [
    "default-src 'self'", "script-src 'self'", "connect-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
  ].join('; ');
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' }],
  };
}

const icon = (src: string, sizes: string, purpose?: 'maskable') => ({ src, sizes, type: 'image/png', ...(purpose ? { purpose } : {}) });

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwindcss(),
    contentSecurityPolicy(),
    { name: 'app-name', transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', APP_NAME) },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'theme.js'],
      manifest: {
        id: base,
        name: APP_NAME,
        short_name: APP_NAME,
        description: 'Bewusst ausgeben: erst warten, dann eintragen, später zurückblicken.',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f1513',
        theme_color: '#0f1513',
        icons: [icon('icon-192.png', '192x192'), icon('icon-512.png', '512x512'), icon('icon-maskable-512.png', '512x512', 'maskable')],
        shortcuts: [
          { name: 'Ausgabe eintragen', short_name: 'Ausgabe', url: `${base}?neu=ausgabe`, icons: [icon('icon-192.png', '192x192')] },
          { name: 'Erst warten', short_name: 'Erst warten', url: `${base}?neu=wunsch`, icons: [icon('icon-192.png', '192x192')] },
        ],
        share_target: { action: base, method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: `${base}index.html` },
    }),
  ],
  test: {
    include: ['src/**/__tests__/**/*.test.ts'],
    environment: 'node',
    css: { include: [/tokens\.css/] },
  },
});
