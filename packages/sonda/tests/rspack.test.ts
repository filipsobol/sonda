import { describe, it, expect, vi } from 'vitest';
import { rspack } from '@rspack/core';
import { resolve, join } from 'path';
import { readFileSync } from 'fs';
import SondaRspackPlugin from '../src/entrypoints/rspack.js';

vi.mock('sonda', () => import('../src/index.js'));
vi.spyOn(console, 'info').mockImplementation(() => {});

const OUTPUT_DIR = join(import.meta.dirname, 'dist');
const getFixture = (path: string) => resolve(import.meta.dirname, 'fixtures', path);

describe('SondaRspackPlugin', () => {
	it('should include connections of concatenated modules that share the same file', async () => {
		await new Promise<void>((resolve, reject) => {
			rspack(
				{
					mode: 'production',
					entry: getFixture('sameName/index.js'),
					devtool: 'source-map',
					output: { path: OUTPUT_DIR },
					module: {
						// Split a single file into multiple modules, like Vue single-file components
						// The loader's name must sort before `index.js`, so that Rspack doesn't list the entry point first
						rules: [{ resourceQuery: /part/, loader: getFixture('sameName/addPart.cjs') }]
					},
					plugins: [new SondaRspackPlugin({ open: false, format: 'json', outputDir: OUTPUT_DIR }) as any]
				},
				(err, stats) => {
					if (err || stats?.hasErrors()) {
						reject(err ?? new Error(stats!.toString()));
						return;
					}
					resolve();
				}
			);
		});

		const { connections } = JSON.parse(readFileSync(join(OUTPUT_DIR, 'sonda_0.json'), 'utf-8'));

		expect(connections).toContainEqual(
			expect.objectContaining({
				kind: 'import',
				source: 'tests/fixtures/sameName/index.js',
				target: 'tests/fixtures/sameName/common.cjs'
			})
		);
	});

	it('should ignore queries in relative source paths', async () => {
		await new Promise<void>((resolve, reject) => {
			rspack(
				{
					mode: 'production',
					entry: getFixture('query/index.js'),
					devtool: 'source-map',
					output: { path: OUTPUT_DIR, devtoolModuleFilenameTemplate: '[relative-resource-path]' },
					plugins: [new SondaRspackPlugin({ open: false, format: 'json', outputDir: OUTPUT_DIR }) as any]
				},
				(err, stats) => {
					if (err || stats?.hasErrors()) {
						reject(err ?? new Error(stats!.toString()));
						return;
					}
					resolve();
				}
			);
		});

		const { resources } = JSON.parse(readFileSync(join(OUTPUT_DIR, 'sonda_0.json'), 'utf-8'));
		const chunks = resources
			.filter(({ kind }: { kind: string }) => kind === 'chunk')
			.map(({ name }: { name: string }) => name);

		expect(chunks).toContain('tests/fixtures/query/value.js');
		expect(chunks.filter((name: string) => name.includes('?'))).toEqual([]);
	});
});
