import { describe, it, expect, vi } from 'vitest';
import { createRsbuild } from '@rsbuild/core';
import { resolve, join } from 'path';
import { existsSync, readdirSync, readFileSync } from 'fs';
import SondaRsbuildPlugin from '../src/entrypoints/rsbuild.js';
import type { JsonReport, UserOptions } from '../src/index.js';

vi.mock('sonda', () => import('../src/index.js'));
vi.spyOn(console, 'info').mockImplementation(() => {});

const OUTPUT_DIR = join(import.meta.dirname, 'dist');
const REPORTS_DIR = join(OUTPUT_DIR, 'reports');
const ENTRY = resolve(import.meta.dirname, 'fixtures/dynamic/index.js');

const getReport = (): JsonReport => JSON.parse(readFileSync(join(REPORTS_DIR, 'sonda_0.json'), 'utf-8'));

const buildEnvironments = async (options: UserOptions = {}, nodeEntry: string = ENTRY) => {
	const environment = (target: 'web' | 'node', entry: string) => ({
		source: { entry: { index: entry } },
		output: { target, distPath: join(OUTPUT_DIR, target), filenameHash: false }
	});

	const rsbuild = await createRsbuild({
		rsbuildConfig: {
			logLevel: 'silent',
			output: { sourceMap: true },
			environments: {
				web: {
					...environment('web', ENTRY),
					// Build environments in the reverse order, to check that it doesn't affect the report
					tools: { rspack: { dependencies: ['node'] } }
				},
				node: environment('node', nodeEntry)
			},
			plugins: [SondaRsbuildPlugin({ open: false, format: 'json', outputDir: REPORTS_DIR, ...options })]
		}
	});

	await rsbuild.build();
};

describe('SondaRsbuildPlugin', () => {
	it('should generate a single report for all environments', async () => {
		await buildEnvironments();

		expect(readdirSync(REPORTS_DIR)).toEqual(['sonda_0.json']);

		const report = getReport();
		const assets = report.resources.filter(({ kind }) => kind === 'asset').map(({ name }) => name);
		const parents = report.resources
			.filter(({ kind, name }) => kind === 'chunk' && name === 'tests/fixtures/dynamic/index.js')
			.map(({ parent }) => parent);

		expect(report.metadata.integration).toBe('rsbuild');
		expect(assets).toEqual(expect.arrayContaining(['tests/dist/node/index.js', 'tests/dist/web/static/js/index.js']));

		// Rsbuild uses paths relative to the source maps, which must match the paths of the inputs
		expect(parents.toSorted()).toEqual(['tests/dist/node/index.js', 'tests/dist/web/static/js/index.js']);
		expect(
			report.resources.filter(({ kind, name }) => kind === 'filesystem' && name === 'tests/fixtures/dynamic/index.js')
		).toHaveLength(1);
	});

	it('should use the order of environments from the configuration', async () => {
		await buildEnvironments({ sources: true });

		const environments = getReport().sourcemaps.map(({ name }) => name.split('/')[2]);

		expect([...new Set(environments)]).toEqual(['web', 'node']);
	});

	it('should not generate an incomplete report when one of the environments fails', async () => {
		await expect(buildEnvironments({}, './missing.js')).rejects.toThrow();

		expect(existsSync(REPORTS_DIR)).toBe(false);
	});

	it('should not generate reports when disabled', async () => {
		await buildEnvironments({ enabled: false });

		expect(existsSync(REPORTS_DIR)).toBe(false);
	});
});
