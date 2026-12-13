import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

const eslintConfig = [
  ...nextVitals,
  ...nextTypeScript,
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'out/**',
      'next-env.d.ts',
      'tsconfig.tsbuildinfo',
    ],
  },
  {
    rules: {
      // Legacy turntable/showcase components use external CDN URLs directly.
      '@next/next/no-img-element': 'off',
      // App Router loads Google Fonts in app/layout.tsx without pages/_document.js.
      '@next/next/no-page-custom-font': 'off',
    },
  },
  {
    files: ['tests/**/*.{ts,tsx}'],
    rules: {
      // Tests intentionally exercise invalid inputs and dynamic SQL strings.
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      sourceType: 'module',
    },
  },
];

export default eslintConfig;
