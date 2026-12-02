import pluginJs from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import pluginNode from 'eslint-plugin-n';
import perfectionist from 'eslint-plugin-perfectionist';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import pluginReact from 'eslint-plugin-react';
import pluginReactHooks from 'eslint-plugin-react-hooks';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const unicornRules = { ...(unicorn.configs?.recommended?.rules ?? {}) };

delete unicornRules['unicorn/logical-assignment-operators'];

export default defineConfig([
  // Node environment
  { languageOptions: { globals: { ...globals.node } } },

  // Recommended JS rules
  pluginJs.configs.recommended,

  // Perfectionist (Frontend & Backend)
  perfectionist.configs['recommended-natural'],

  // Backend configuration
  {
    files: ['packages/backend/src/**/*.{js,mjs,cjs}'],
    ...pluginNode.configs['flat/recommended-script'],
    plugins: {
      ...pluginNode.configs['flat/recommended-script'].plugins,
      unicorn
    },
    rules: {
      ...pluginNode.configs['flat/recommended-script'].rules,
      ...unicornRules,
      'n/no-process-exit': 'off',
      'n/no-unpublished-import': 'off',
      'no-unused-vars': ['error', { argsIgnorePattern: '^(next|req|res|_)' }],
      'unicorn/filename-case': 'off',
      'unicorn/prefer-module': 'off',
      'unicorn/prevent-abbreviations': 'off'
    }
  },

  {
    files: ['packages/backend/src/server.js'],
    rules: {
      // CommonJS entry point owns startup and shutdown of the process.
      'unicorn/no-process-exit': 'off',
      'unicorn/prefer-top-level-await': 'off'
    }
  },

  // Frontend Configuration
  {
    files: ['packages/frontend/src/**/*.{js,jsx,ts,tsx}'],
    ...pluginReact.configs.flat.recommended,
    languageOptions: {
      ...pluginReact.configs.flat.recommended.languageOptions,
      globals: {
        ...globals.browser
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    },
    plugins: {
      ...pluginReact.configs.flat.recommended.plugins,
      'jsx-a11y': jsxA11y,
      'react-hooks': pluginReactHooks
    },
    rules: {
      ...pluginReact.configs.flat.recommended.rules,
      ...pluginReactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'react/react-in-jsx-scope': 'off'
    },
    settings: {
      react: {
        version: '18.2'
      }
    }
  },

  {
    files: ['packages/backend/src/**/*.test.js'],
    rules: {
      'n/no-unpublished-require': ['error', { allowModules: ['supertest'] }],
      // SQLite callbacks and JSON response fixtures use null.
      'unicorn/no-null': 'off'
    }
  },
  {
    files: ['packages/*/src/**/*.test.js', 'packages/frontend/src/setupTests.js'],
    languageOptions: { globals: globals.jest }
  },

  {
    extends: [tseslint.configs.recommended],
    files: ['packages/frontend/src/**/*.{ts,tsx}'],
    rules: { 'react/prop-types': 'off' }
  },

  // Prettier
  eslintPluginPrettierRecommended,

  // Ignored directories
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'build/**',
      'packages/frontend/build/**',
      '**/coverage/**',
      '.lighthouseci/**'
    ]
  }
]);
