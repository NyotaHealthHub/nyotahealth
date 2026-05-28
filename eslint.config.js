import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**']
  },
  {
    files: ['eslint.config.js', 'tailwind.config.js'],
    ...js.configs.recommended,
    languageOptions: {
      ...js.configs.recommended.languageOptions,
      globals: globals.node
    }
  },
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true
      }
    }
  },
  {
    files: ['main.ts', 'src/**/*.ts'],
    languageOptions: {
      globals: globals.browser
    }
  },
  {
    files: ['src/config/**/*.ts'],
    languageOptions: {
      globals: globals.node
    }
  },
  {
    files: ['server.ts', 'scripts/**/*.ts', 'tests/**/*.ts'],
    languageOptions: {
      globals: globals.node
    }
  },
  prettier
);
