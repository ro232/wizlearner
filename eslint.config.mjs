import { defineConfig, globalIgnores } from 'eslint/config';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

// Same rules as the old .eslintrc.json (next/core-web-vitals + next/typescript), as an ESLint flat config:
// Next.js 16 removed `next lint`, so `npm run lint` calls ESLint directly.
export default defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // New in eslint-plugin-react-hooks 7 (React Compiler checks). They flag patterns the site has used
    // on purpose for a long time (setState in effects, refs read during render); changing them is a
    // refactor of its own, not part of the Next.js upgrade, so they stay off for now.
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/immutability': 'off',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**']),
]);
