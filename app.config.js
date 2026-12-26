// Everything is in app.json. This only adds:
// - the folder the web app is served from, which scripts/build-web.mjs sets
// - the iPhone's "allow camera" question in every language, taken from the app's own translations

const { readdirSync } = require('node:fs');
const { join } = require('node:path');

const folder = join(__dirname, 'src', 'locales');
const locales = Object.fromEntries(
  readdirSync(folder)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const language = file.slice(0, -'.json'.length);
      const ios = { NSCameraUsageDescription: require(join(folder, file))['scan.permission'] };
      return [language === 'zh' ? 'zh-Hans' : language, { ios }];
    }),
);

module.exports = ({ config }) => ({
  ...config,
  locales,
  ...(process.env.WEB_BASE_URL && { experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL } }),
});
