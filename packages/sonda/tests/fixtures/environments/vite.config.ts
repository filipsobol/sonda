import { defineConfig } from 'vite';
import { SondaVitePlugin } from '../../../src/integrations/vite.js';

const OUTPUT_DIR = 'tests/dist';

export default defineConfig({
	logLevel: 'silent',
	environments: Object.fromEntries(
		['client', 'ssr'].map(name => [
			name,
			{
				build: {
					outDir: `${OUTPUT_DIR}/${name}`,
					sourcemap: true,
					rollupOptions: {
						input: 'tests/fixtures/bundlers/index.js',
						output: { entryFileNames: 'index.js' }
					}
				}
			}
		])
	),
	builder: {},
	plugins: [SondaVitePlugin({ open: false, format: 'json', outputDir: OUTPUT_DIR })]
});
