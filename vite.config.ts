import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** The license of axe-core asks that its notice stays in every copy. Making the file small takes it out. */
function notice(): string {
  const [first] =
    /^\/\*![\s\S]*?\*\//.exec(readFileSync('node_modules/axe-core/axe.js', 'utf8')) ?? [];
  if (!first?.includes('Copyright')) throw new Error('axe-core has no notice where it used to be');
  return `${first}\n`;
}

/** The checks become one plain file with a known address, so the closed frame can allow exactly this file. */
async function buildRunner(): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    build: {
      write: false,
      sourcemap: false,
      lib: { entry: 'src/audit/runner.ts', formats: ['iife'], name: 'runner' },
    },
  });
  const [first] = [result].flat();
  const chunk = first && 'output' in first ? first.output[0] : undefined;
  if (!chunk) throw new Error('The runner was not built');
  return notice() + chunk.code;
}

function runner(): Plugin {
  return {
    name: 'runner',
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'runner.js', source: await buildRunner() });
    },
    configureServer(server) {
      const code = buildRunner();
      server.middlewares.use('/runner.js', (_, res) => {
        void code.then((text) => res.setHeader('content-type', 'text/javascript').end(text));
      });
    },
  };
}

/**
 * The policy of the tool’s own page. The closed frame inherits it, so it has to allow what the frame needs:
 * styles inside the page, and pictures and fonts that are inside the text. “frame-src” keeps the frame from ever
 * opening an address, also when a tag that moves the page gets through.
 */
function pagePolicy(): Plugin {
  return {
    name: 'page-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
          (m) =>
            `'sha256-${createHash('sha256')
              .update(m[1] ?? '')
              .digest('base64')}'`,
        );
        const rules = [
          "default-src 'none'",
          `script-src 'self' ${scripts.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self' data:",
          "manifest-src 'self'",
          "frame-src 'none'",
          "form-action 'none'",
          "base-uri 'none'",
        ];
        return html.replace(
          '<meta charset="utf-8" />',
          (charset) =>
            `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${rules.join('; ')}" />`,
        );
      },
    },
  };
}

// base './' lets the build run from any folder, including GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react(), runner(), pagePolicy()],
  build: { outDir: 'dist', sourcemap: false },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    // The rules. The browser tests cover the screens and the frame.
    coverage: {
      provider: 'v8',
      include: ['src/*.ts', 'src/audit/*.ts'],
      // These four need a real browser, so the tests in e2e run them.
      exclude: ['src/audit/runner.ts', 'src/save.ts', 'src/snapshot.ts', 'src/useAudits.ts'],
      reporter: ['text'],
      thresholds: { lines: 95, branches: 88 },
    },
  },
});
