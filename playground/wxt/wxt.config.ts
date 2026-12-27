import { defineConfig } from 'wxt';

export default defineConfig({
	modules: ['sonda/wxt'],
	sonda: {
		format: 'html',
		open: false
	},
	vite: () => ({
		build: {
			sourcemap: true
		}
	})
});
