import { describe, it, expect, beforeEach, vi } from 'vitest';
import webpack from 'webpack';
import { resolve, join } from 'path';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { SondaWebpackPlugin } from '../src/integrations/webpack.js';
import { createDuplicatedDependency } from './duplicated-dependency.js';
import { version } from '../package.json' with { type: 'json' };

const mockConsoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {});
const NORMALIZED_GENERATED_AT = '2026-06-07T12:00:00.000Z';

const toOutputDir = (path: string = '') => join(import.meta.dirname, 'dist', path);
const getFixture = (path: string) => resolve(import.meta.dirname, 'fixtures', path);
const getReport = (filename: string = 'sonda_0.json') => {
	const report = JSON.parse(readFileSync(toOutputDir(filename), 'utf-8'));

	expect(report.metadata.generatedAt).toEqual(expect.any(String));
	expect(new Date(report.metadata.generatedAt).toISOString()).toBe(report.metadata.generatedAt);
	report.metadata.generatedAt = NORMALIZED_GENERATED_AT;

	return report;
};

describe('SondaWebpackPlugin', () => {
	beforeEach(() => {
		mockConsoleInfo.mockClear();
	});

	it('should generate correct report for bundlers fixture', async () => {
		const config = {
			entry: getFixture('bundlers/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err) {
					reject(err);
					return;
				}
				if (stats?.hasErrors()) {
					reject(new Error(stats.toString()));
					return;
				}
				resolve();
			});
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'webpack',
				sources: false,
				gzip: false,
				brotli: false
			},
			resources: [
				{
					format: 'other',
					kind: 'sourcemap',
					name: '[unassigned]',
					parent: null,
					type: 'other',
					uncompressed: 0
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: '[unassigned]',
					parent: 'tests/dist/webpack_1.js',
					type: 'other',
					uncompressed: 145
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 560
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/bundlers/index.js',
					type: 'script',
					uncompressed: 66
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/bundlers/index.js',
					parent: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 20
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/detailed/index.js',
					type: 'script',
					uncompressed: 290
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/detailed/index.js',
					parent: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 136
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'webpack/bootstrap',
					parent: null,
					type: 'other',
					uncompressed: 52
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'webpack/bootstrap',
					parent: 'tests/dist/webpack_1.js',
					type: 'other',
					uncompressed: 9
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'webpack/runtime/define property getters',
					parent: null,
					type: 'other',
					uncompressed: 314
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'webpack/runtime/define property getters',
					parent: 'tests/dist/webpack_1.js',
					type: 'other',
					uncompressed: 101
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'webpack/runtime/hasOwnProperty shorthand',
					parent: null,
					type: 'other',
					uncompressed: 89
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'webpack/runtime/hasOwnProperty shorthand',
					parent: 'tests/dist/webpack_1.js',
					type: 'other',
					uncompressed: 53
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'webpack/runtime/make namespace object',
					parent: null,
					type: 'other',
					uncompressed: 180
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'webpack/runtime/make namespace object',
					parent: 'tests/dist/webpack_1.js',
					type: 'other',
					uncompressed: 96
				}
			],
			connections: [
				{
					kind: 'import',
					source: 'tests/fixtures/bundlers/index.js',
					target: 'tests/fixtures/detailed/index.js',
					original: '../detailed/index.js'
				},
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/webpack_1.js',
					target: 'tests/fixtures/bundlers/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for detailed fixture', async () => {
		const config = {
			entry: getFixture('detailed/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err) {
					reject(err);
					return;
				}
				if (stats?.hasErrors()) {
					reject(new Error(stats.toString()));
					return;
				}
				resolve();
			});
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'webpack',
				sources: false,
				gzip: false,
				brotli: false
			},
			resources: [
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 0
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/detailed/index.js',
					type: 'script',
					uncompressed: 290
				}
			],
			connections: [],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for hasMapping fixture', async () => {
		const config = {
			entry: getFixture('hasMapping/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err) {
					reject(err);
					return;
				}
				if (stats?.hasErrors()) {
					reject(new Error(stats.toString()));
					return;
				}
				resolve();
			});
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'webpack',
				sources: false,
				gzip: false,
				brotli: false
			},
			resources: [
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 0
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/hasMapping/index.js',
					type: 'script',
					uncompressed: 91
				}
			],
			connections: [],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for noMapping fixture', async () => {
		const config = {
			entry: getFixture('noMapping/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err) {
					reject(err);
					return;
				}
				if (stats?.hasErrors()) {
					reject(new Error(stats.toString()));
					return;
				}
				resolve();
			});
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'webpack',
				sources: false,
				gzip: false,
				brotli: false
			},
			resources: [
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 0
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/noMapping/index.js',
					type: 'script',
					uncompressed: 45
				}
			],
			connections: [],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it.each([false, true])('should report duplicated dependencies when `deep` is %s', async deep => {
		const config = {
			mode: 'none' as const,
			optimization: { providedExports: true, sideEffects: true, usedExports: true },
			entry: createDuplicatedDependency(toOutputDir()),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir(),
				// Next.js uses this namespace
				devtoolNamespace: '_N_E'
			},
			plugins: [new SondaWebpackPlugin({ open: false, format: 'json', outputDir: toOutputDir(), deep })]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => (err || stats?.hasErrors() ? reject(err ?? stats) : resolve()));
		});

		expect(getReport().issues.map((issue: { data: object }) => issue.data)).toEqual([
			{ name: 'foo', paths: ['tests/dist/app/node_modules/foo', 'tests/dist/vendor/node_modules/foo'] }
		]);
	});

	it.each([undefined, '[resource-path]'])(
		'should resolve source map paths relative to the context with the %s template',
		async devtoolModuleFilenameTemplate => {
			const config = {
				mode: 'none' as const,
				context: getFixture('noMapping'),
				entry: './index.js',
				devtool: 'source-map',
				output: { filename: 'webpack_1.js', path: toOutputDir(), devtoolModuleFilenameTemplate },
				plugins: [new SondaWebpackPlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
			};

			await new Promise<void>((resolve, reject) => {
				webpack(config, (err, stats) => (err || stats?.hasErrors() ? reject(err ?? stats) : resolve()));
			});

			const chunks = getReport()
				.resources.filter((resource: { kind: string }) => resource.kind === 'chunk')
				.map((resource: { name: string }) => resource.name);

			expect(chunks).toContain('tests/fixtures/noMapping/index.js');
		}
	);

	it.each([
		{ uniqueName: '@scope/pkg' },
		{ devtoolNamespace: 'name(with.special+characters' },
		{ library: { name: { root: ['Scope', 'Library'], commonjs: '@scope/library' }, type: 'umd' } }
	])('should normalize source map paths with the %j output options', async output => {
		const config = {
			mode: 'none' as const,
			entry: getFixture('noMapping/index.js'),
			devtool: 'source-map',
			output: { filename: 'webpack_1.js', path: toOutputDir(), ...output },
			plugins: [new SondaWebpackPlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => (err || stats?.hasErrors() ? reject(err ?? stats) : resolve()));
		});

		const chunks = getReport()
			.resources.filter((resource: { kind: string }) => resource.kind === 'chunk')
			.map((resource: { name: string }) => resource.name);

		expect(chunks).toContain('tests/fixtures/noMapping/index.js');
	});

	it('should not generate reports when disabled', async () => {
		const config = {
			entry: getFixture('bundlers/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					enabled: false,
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err) {
					reject(err);
					return;
				}
				if (stats?.hasErrors()) {
					reject(new Error(stats.toString()));
					return;
				}
				resolve();
			});
		});

		expect(() => getReport()).toThrowError();
	});

	it('should respect custom report filename', async () => {
		const config = {
			entry: getFixture('noMapping/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					filename: 'custom-report',
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err) {
					reject(err);
					return;
				}
				if (stats?.hasErrors()) {
					reject(new Error(stats.toString()));
					return;
				}
				resolve();
			});
		});

		expect(getReport('custom-report.json')).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'webpack',
				sources: false,
				gzip: false,
				brotli: false
			},
			resources: [
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/webpack_1.js',
					type: 'script',
					uncompressed: 0
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/noMapping/index.js',
					type: 'script',
					uncompressed: 45
				}
			],
			connections: [],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should not include data from previous builds that used the same compiler', async () => {
		const entry = toOutputDir('src/index.js');
		const compiler = webpack({
			mode: 'production',
			entry,
			devtool: 'source-map',
			output: { filename: '[contenthash].js', path: toOutputDir() },
			plugins: [new SondaWebpackPlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
		})!;

		mkdirSync(toOutputDir('src'), { recursive: true });

		for (const code of ['console.log(1);', 'console.log("updated");']) {
			writeFileSync(entry, code);

			await new Promise<void>((resolve, reject) => {
				compiler.run(error => (error ? reject(error) : resolve()));
			});
		}

		await new Promise(resolve => compiler.close(resolve));

		const assets = getReport('sonda_1.json').resources.filter(({ kind }: { kind: string }) => kind === 'asset');

		expect(assets).toHaveLength(1);
		expect(readFileSync(resolve(assets[0].name), 'utf-8')).toContain('updated');
	});

	it.each([true, false])('should include all connections when `concatenateModules` is %s', async concatenateModules => {
		const config: webpack.Configuration = {
			mode: 'production',
			entry: getFixture('concatenated/index.js'),
			devtool: 'source-map',
			output: {
				filename: 'webpack_1.js',
				path: toOutputDir()
			},
			optimization: { concatenateModules },
			plugins: [
				new SondaWebpackPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		};

		await new Promise<void>((resolve, reject) => {
			webpack(config, (err, stats) => {
				if (err || stats?.hasErrors()) {
					reject(err ?? new Error(stats!.toString()));
					return;
				}
				resolve();
			});
		});

		const connections = getReport()
			.connections.filter(({ kind }: { kind: string }) => kind !== 'entrypoint')
			.map(({ kind, source, target }: Record<string, string>) => [kind, source, target].join(' '))
			.sort();

		expect(connections).toEqual([
			'dynamic-import tests/fixtures/concatenated/index.js tests/fixtures/concatenated/lazy.js',
			'import tests/fixtures/concatenated/index.js tests/fixtures/concatenated/common.cjs',
			'import tests/fixtures/concatenated/index.js tests/fixtures/concatenated/inner.js',
			'import tests/fixtures/concatenated/inner.js tests/fixtures/concatenated/nested.cjs'
		]);
	});
});
