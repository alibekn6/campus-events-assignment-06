import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Content-Security-Policy for the built page (review R14). */
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";

/**
 * Inserts the CSP <meta> into dist/index.html. `apply: 'build'` keeps it out of the dev server, which needs
 * inline scripts and a WebSocket for hot reload.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'campus-events-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const charset = '<meta charset="UTF-8" />';
      if (!html.includes(charset)) throw new Error('campus-events-csp: <meta charset> not found in index.html');
      return html.replace(charset, `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}">`);
    },
  };
}

export default defineConfig({
  // Relative asset paths so the built page works from any sub-path.
  base: './',
  plugins: [contentSecurityPolicy()],
  test: {
    environment: 'jsdom',
  },
});
