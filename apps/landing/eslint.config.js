import base from '@edildy/config/eslint';
import globals from 'globals';

// .astro files are not linted (no parser configured); the TypeScript beside them is. public/assets is the vendored
// design kit (copied from the taste skill, never edited here).
export default [...base, { ignores: ['.astro/**', 'public/assets/**', '.taste-skill/**'] }, { files: ['**/*.mjs', '**/*.ts'], languageOptions: { globals: { ...globals.browser, ...globals.node } } }];
