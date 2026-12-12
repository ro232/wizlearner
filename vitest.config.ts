import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    // `server-only` throws outside a React Server build; in tests it is just a marker.
    alias: { 'server-only': fileURLToPath(new URL('./src/lib/__tests__/server-only-stub.ts', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // one macrotask between tests, so that a file of long synchronous tests does not starve the worker's RPC (yield-setup.ts)
    setupFiles: ['src/lib/__tests__/yield-setup.ts', 'src/lib/__tests__/icons-setup.ts'],
    // building the whole catalogue takes ~3 s; under a loaded CI runner the 5 s default is too tight
    testTimeout: 30000,
  },
});
