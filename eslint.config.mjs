// ESLint do monorepo: uma configuração para o client (React, módulos ES) e o
// server (Node, CommonJS). A formatação fica com o Prettier.
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['**/node_modules/', '**/dist/', '**/build/', '**/coverage/', '.agents/']),

  js.configs.recommended,
  {
    rules: {
      // "_" marca o que fica sem uso de propósito; o resto de um destructuring
      // (const { password, ...rest }) também não conta.
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },

  // ── client ──────────────────────────────────────────────────
  {
    files: ['client/**/*.{js,jsx}'],
    extends: [reactHooks.configs.flat.recommended],
    rules: {
      // As telas carregam dados num useEffect e marcam "carregando" no começo
      // dele (Home, usePost, AuthContext...). A regra pede outro padrão; trocar
      // é uma mudança à parte, não de lint.
      'react-hooks/set-state-in-effect': 'off',
    },
    languageOptions: {
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    files: ['client/vite.config.js'],
    languageOptions: { globals: globals.node },
  },

  // ── server ──────────────────────────────────────────────────
  {
    files: ['server/**/*.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['server/**/*.mjs', '*.mjs'],
    languageOptions: { sourceType: 'module', globals: globals.node },
  },
  {
    // Os testes do server usam describe, it, expect... sem import.
    files: ['server/test/**/*.js'],
    languageOptions: { globals: globals.vitest },
  },

  // Por último: desliga as regras de estilo que o Prettier já cuida.
  prettier,
]);
