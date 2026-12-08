import type { StorybookConfig } from '@storybook/react-native-web-vite';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';

// Packages that npm nests inside node_modules/expo/ rather than at the top level. Metro finds them through
// Expo's resolver, but Vite only looks at the top level, so point it at Expo's copies.
const requireFromExpo = createRequire(createRequire(import.meta.url).resolve('expo/package.json'));
const nestedInExpo = ['expo-asset'];

// Storybook runs in the browser through react-native-web, so it never touches the Expo app bundle.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  framework: {
    name: '@storybook/react-native-web-vite',
    options: {
      // Expo packages ship untranspiled source that Vite can't read as-is.
      modulesToTranspile: [
        'expo-haptics',
        'expo-font',
        'expo-asset',
        'expo-modules-core',
        '@expo-google-fonts/caveat',
      ],
    },
  },
  viteFinal: (vite) => {
    vite.resolve ??= {};
    vite.resolve.alias = [
      ...(Array.isArray(vite.resolve.alias)
        ? vite.resolve.alias
        : Object.entries(vite.resolve.alias ?? {}).map(([find, replacement]) => ({ find, replacement }))),
      ...nestedInExpo.map((name) => ({
        find: new RegExp(`^${name}$`),
        replacement: dirname(requireFromExpo.resolve(`${name}/package.json`)),
      })),
    ];
    return vite;
  },
};

export default config;
