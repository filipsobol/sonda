import { describe, it, expect, vi } from 'vitest';
import { build } from 'wxt';
import { join } from 'path';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import SondaWxtModule from '../src/entrypoints/wxt.js';
import type { JsonReport } from '../src/index.js';

vi.mock('sonda', () => import('../src/index.js'));
vi.spyOn(console, 'info').mockImplementation(() => {});

// WXT writes generated files to the root of the project, so the project can't be a regular fixture
const ROOT = join(import.meta.dirname, 'dist');
const REPORTS_DIR = join(ROOT, 'reports');

describe('SondaWxtModule', () => {
	it('should generate a single report for all entrypoints', async () => {
		mkdirSync(join(ROOT, 'entrypoints'), { recursive: true });
		writeFileSync(join(ROOT, 'package.json'), '{ "name": "extension", "version": "1.0.0" }');
		writeFileSync(join(ROOT, 'shared.js'), 'export const shared = Date.now();');
		writeFileSync(
			join(ROOT, 'entrypoints/background.js'),
			`import { shared } from '../shared.js';
			export default defineBackground(() => console.log('background', shared));`
		);
		writeFileSync(
			join(ROOT, 'entrypoints/content.js'),
			`import { shared } from '../shared.js';
			export default defineContentScript({ matches: ['*://*/*'], main: () => console.log('content', shared) });`
		);

		await build({
			root: ROOT,
			configFile: false,
			logger: { debug() {}, log() {}, info() {}, warn() {}, error() {}, fatal() {}, success() {}, level: 0 },
			vite: () => ({ build: { sourcemap: true } }),
			hooks: {
				'config:resolved': wxt => SondaWxtModule.setup!(wxt, { open: false, format: 'json', outputDir: REPORTS_DIR })
			}
		});

		expect(readdirSync(REPORTS_DIR)).toEqual(['sonda_0.json']);

		const { metadata, resources }: JsonReport = JSON.parse(readFileSync(join(REPORTS_DIR, 'sonda_0.json'), 'utf-8'));
		const parents = resources
			.filter(({ kind, name }) => kind === 'chunk' && name === 'tests/dist/shared.js')
			.map(({ parent }) => parent);

		expect(metadata.integration).toBe('wxt');
		expect(parents.toSorted()).toEqual([
			'tests/dist/.output/chrome-mv3/background.js',
			'tests/dist/.output/chrome-mv3/content-scripts/content.js'
		]);
	});
});
