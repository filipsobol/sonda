import { defineConfig } from '@rsbuild/core';
import Sonda from 'sonda/rsbuild';

export default defineConfig({
	output: {
		sourceMap: true
	},
	environments: {
		web: {
			source: { entry: { index: './src/client.js' } },
			output: { distPath: 'dist/client' }
		},
		node: {
			source: { entry: { index: './src/server.js' } },
			output: { target: 'node', distPath: 'dist/server' }
		}
	},
	plugins: [
		Sonda({
			format: 'html',
			open: false
		})
	]
});
