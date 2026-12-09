import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'vendor/**', 'mockups/**', 'scripts/.smoke-out/**', 'Hermes_obsidian/**', 'TRSS/**', 'resume/**', '.claude/**', '.git/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'scripts/**/*.mjs', '*.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // The bare 'figlet' specifier resolves via index.html's import map to
      // vendor/figlet/ — not a bundler path; don't "fix" it to node_modules.
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { ...globals.node } },
  },
];