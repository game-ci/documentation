import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    setupFiles: ['./src/test/setup.ts'],
    globals: false,
    include: ['tests/**/*.test.tsx', 'tests/**/*.test.ts', 'src/**/*.test.tsx', 'src/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/build/**', '**/.docusaurus/**', 'e2e/**'],
    coverage: {
      // v8 instead of istanbul because the docusaurus + antd + redux
      // codebase contains plenty of JSX shapes that trip up istanbul's
      // FileCoverage validator ("Invalid file coverage object, missing
      // keys"). v8 reads native node coverage and is more forgiving.
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.tsx', 'src/**/*.ts'],
      exclude: ['src/**/*.test.tsx', 'src/**/*.test.ts'],
    },
  },
  resolve: {
    // Docusaurus resolves these at build time; resolving them the same way lets Vitest load (and
    // measure coverage of) files that use the theme or the client API.
    alias: [
      { find: '@site', replacement: new URL('./', import.meta.url).pathname },
      {
        find: /^@theme\/(.*)$/,
        replacement: new URL(
          './node_modules/@docusaurus/theme-classic/lib/theme/$1',
          import.meta.url,
        ).pathname,
      },
      {
        find: /^@docusaurus\/((?:[A-Z]|use[A-Z])[^/]*)$/,
        replacement: new URL(
          './node_modules/@docusaurus/core/lib/client/exports/$1',
          import.meta.url,
        ).pathname,
      },
    ],
  },
});
