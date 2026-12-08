// ESLint flat config. Run with `npm run lint` (or `npx expo lint`).
// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  globalIgnores(['dist/*', 'web-build/*', 'storybook-static/*', '.expo/*']),
  expoConfig,
  {
    // The gossip server and these config files run in Node, not in the app.
    files: ['server/**/*.{js,mjs}', 'eslint.config.js', '.storybook/main.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    // This rule guards against typos in HTML-like JSX. React Native's <Text> has no HTML,
    // so apostrophes and quotes in text are fine.
    rules: { 'react/no-unescaped-entities': 'off' },
  },
]);
