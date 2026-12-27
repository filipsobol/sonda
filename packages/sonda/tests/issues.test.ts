import { mkdirSync } from 'fs';
import { join } from 'path';
import { beforeEach, describe, expect, it } from 'vitest';
import { updateIssues } from '../src/report/processors/issues.js';
import { Config } from '../src/config.js';
import { Report } from '../src/report/report.js';
import type { ChunkResource } from '../src/report/types.js';

const APP_PATH = 'tests/dist/app/node_modules/foo';
const VENDOR_PATH = 'tests/dist/vendor/node_modules/foo';

const chunk = (name: string, uncompressed: number): ChunkResource => ({
	kind: 'chunk',
	name,
	type: 'script',
	format: 'esm',
	uncompressed,
	gzip: 0,
	brotli: 0,
	parent: 'dist/index.js'
});

const createReport = (...chunks: Array<ChunkResource>): Report => {
	const report = new Report(new Config({}, { integration: 'vite' }));

	chunks.forEach(chunk => report.addResource(chunk));

	return report;
};

const DUPLICATE = {
	type: 'duplicated-dependency',
	severity: 'warning',
	message: 'Dependency "foo" appears to be bundled from multiple paths.',
	data: { name: 'foo', paths: [APP_PATH, VENDOR_PATH] }
};

describe('updateIssues', () => {
	beforeEach(() => {
		[APP_PATH, VENDOR_PATH].forEach(path => mkdirSync(join(import.meta.dirname, '..', path), { recursive: true }));
	});

	it('reports dependencies bundled from multiple paths', () => {
		const report = createReport(chunk(`${APP_PATH}/index.js`, 10), chunk(`${VENDOR_PATH}/index.js`, 10));

		expect(updateIssues(report)).toEqual([DUPLICATE]);
	});

	it('ignores copies of dependencies removed by tree-shaking', () => {
		const report = createReport(chunk(`${APP_PATH}/index.js`, 10), chunk(`${VENDOR_PATH}/index.js`, 0));

		expect(updateIssues(report)).toEqual([]);
	});

	it('reports copies with source maps that point outside of the package', () => {
		const report = createReport(chunk(`${APP_PATH}/index.js`, 10), chunk('build/foo.ts', 10));

		report.addConnection({
			kind: 'sourcemap',
			source: `${VENDOR_PATH}/index.js`,
			target: 'build/foo.ts',
			original: null
		});

		expect(updateIssues(report)).toEqual([DUPLICATE]);
	});

	it('reports copies that only the bundler reports as bundled', () => {
		const report = createReport(chunk(`${APP_PATH}/index.js`, 10), chunk('build/foo.ts', 10));

		report.bundledInputs.add(`${APP_PATH}/index.js`).add(`${VENDOR_PATH}/index.js`);

		expect(updateIssues(report)).toEqual([DUPLICATE]);
	});
});
