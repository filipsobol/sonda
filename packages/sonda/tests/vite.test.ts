import { describe, it, expect, beforeEach, vi } from 'vitest';
import { build, createBuilder, type InlineConfig } from 'vite';
import { resolve, join } from 'path';
import { readdirSync, readFileSync } from 'fs';
import { SondaVitePlugin } from '../src/integrations/vite.js';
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

const getAssets = (filename?: string) =>
	getReport(filename)
		.resources.filter(({ kind }: { kind: string }) => kind === 'asset')
		.map(({ name }: { name: string }) => name);

describe('SondaVitePlugin', () => {
	beforeEach(() => {
		mockConsoleInfo.mockClear();
	});

	it('should generate correct report for bundlers fixture', async () => {
		await build({
			root: getFixture('bundlers'),
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				emptyOutDir: true,
				lib: {
					entry: getFixture('bundlers/index.js'),
					formats: ['es'],
					fileName: () => 'vite_1.js'
				},
				sourcemap: true
			},
			plugins: [
				SondaVitePlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'vite',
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
					parent: 'tests/dist/vite_1.js',
					type: 'other',
					uncompressed: 390
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 636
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
					parent: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 34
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
					parent: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 212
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
					source: 'tests/dist/vite_1.js',
					target: 'tests/fixtures/bundlers/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for detailed fixture', async () => {
		await build({
			root: getFixture('detailed'),
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				emptyOutDir: true,
				lib: {
					entry: getFixture('detailed/index.js'),
					formats: ['es'],
					fileName: () => 'vite_1.js'
				},
				sourcemap: true
			},
			plugins: [
				SondaVitePlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'vite',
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
					parent: 'tests/dist/vite_1.js',
					type: 'other',
					uncompressed: 151
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 327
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
					parent: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 176
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/vite_1.js',
					target: 'tests/fixtures/detailed/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for hasMapping fixture', async () => {
		await build({
			root: getFixture('hasMapping'),
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				emptyOutDir: true,
				lib: {
					entry: getFixture('hasMapping/index.js'),
					formats: ['es'],
					fileName: () => 'vite_1.js'
				},
				sourcemap: true
			},
			plugins: [
				SondaVitePlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'vite',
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
					parent: 'tests/dist/vite_1.js',
					type: 'other',
					uncompressed: 95
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 130
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/hasMapping/index.js',
					type: 'script',
					uncompressed: 91
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/hasMapping/index.js',
					parent: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 35
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/vite_1.js',
					target: 'tests/fixtures/hasMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for noMapping fixture', async () => {
		await build({
			root: getFixture('noMapping'),
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				emptyOutDir: true,
				lib: {
					entry: getFixture('noMapping/index.js'),
					formats: ['es'],
					fileName: () => 'vite_1.js'
				},
				sourcemap: true
			},
			plugins: [
				SondaVitePlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'vite',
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
					parent: 'tests/dist/vite_1.js',
					type: 'other',
					uncompressed: 94
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 129
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/noMapping/index.js',
					type: 'script',
					uncompressed: 45
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/noMapping/index.js',
					parent: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 35
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/vite_1.js',
					target: 'tests/fixtures/noMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should not generate reports when disabled', async () => {
		await build({
			root: getFixture('bundlers'),
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				emptyOutDir: true,
				lib: {
					entry: getFixture('bundlers/index.js'),
					formats: ['es'],
					fileName: () => 'vite_1.js'
				},
				sourcemap: true
			},
			plugins: [
				SondaVitePlugin({
					open: false,
					format: 'json',
					enabled: false,
					outputDir: toOutputDir()
				})
			]
		});

		expect(() => getReport()).toThrowError();
	});

	it('should respect custom report filename', async () => {
		await build({
			root: getFixture('noMapping'),
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				emptyOutDir: true,
				lib: {
					entry: getFixture('noMapping/index.js'),
					formats: ['es'],
					fileName: () => 'vite_1.js'
				},
				sourcemap: true
			},
			plugins: [
				SondaVitePlugin({
					open: false,
					format: 'json',
					filename: 'custom-report',
					outputDir: toOutputDir()
				})
			]
		});

		expect(getReport('custom-report.json')).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'vite',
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
					parent: 'tests/dist/vite_1.js',
					type: 'other',
					uncompressed: 94
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 129
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/noMapping/index.js',
					type: 'script',
					uncompressed: 45
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/noMapping/index.js',
					parent: 'tests/dist/vite_1.js',
					type: 'script',
					uncompressed: 35
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/vite_1.js',
					target: 'tests/fixtures/noMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should include assets from all output formats', async () => {
		await build({
			configFile: false,
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				lib: {
					entry: getFixture('bundlers/index.js'),
					formats: ['es', 'cjs'],
					fileName: format => `${format}.js`
				},
				sourcemap: true
			},
			plugins: [SondaVitePlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
		});

		expect(getAssets()).toEqual(['tests/dist/cjs.js', 'tests/dist/es.js']);
	});

	it('should not hide errors from other plugins', async () => {
		const result = build({
			configFile: false,
			logLevel: 'silent',
			build: {
				outDir: toOutputDir(),
				rollupOptions: { input: getFixture('bundlers/index.js') }
			},
			plugins: [
				{
					name: 'broken',
					enforce: 'pre',
					buildStart() {
						throw new Error('Original error');
					}
				},
				SondaVitePlugin({ open: false, format: 'json', outputDir: toOutputDir() })
			]
		});

		await expect(result).rejects.toThrow('Original error');
	});

	describe('with multiple environments', () => {
		const getConfig = (builder: InlineConfig['builder'] = {}): InlineConfig => ({
			configFile: false,
			logLevel: 'silent',
			environments: Object.fromEntries(
				['client', 'ssr'].map(name => [
					name,
					{
						build: {
							outDir: toOutputDir(name),
							sourcemap: true,
							rollupOptions: {
								input: getFixture('bundlers/index.js'),
								output: { entryFileNames: 'index.js' }
							}
						}
					}
				])
			),
			builder,
			plugins: [SondaVitePlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
		});

		const getReports = () => readdirSync(toOutputDir()).filter(file => file.endsWith('.json'));

		it('should generate a single report', async () => {
			await (await createBuilder(getConfig())).buildApp();

			expect(getReports()).toEqual(['sonda_0.json']);
			expect(getAssets()).toEqual(['tests/dist/client/index.js', 'tests/dist/ssr/index.js']);
		});

		it('should not depend on the order in which environments are built', async () => {
			await (await createBuilder(getConfig())).buildApp();
			await (
				await createBuilder(
					getConfig({
						buildApp: async builder => {
							for (const environment of Object.values(builder.environments).reverse()) {
								await builder.build(environment);
							}
						}
					})
				)
			).buildApp();

			expect(getReports()).toEqual(['sonda_0.json', 'sonda_1.json']);
			expect(getReport('sonda_1.json')).toEqual(getReport('sonda_0.json'));
		});

		it('should generate separate reports in watch mode', async () => {
			const watchers: Array<{ close(): Promise<void> }> = [];
			const config = getConfig({
				buildApp: async builder => {
					for (const environment of Object.values(builder.environments)) {
						watchers.push((await builder.build(environment)) as (typeof watchers)[number]);
					}

					// Finish the builds before the next `buildApp` hook, in which reports would be merged
					await vi.waitFor(() => expect(getReports()).toEqual(['sonda_0.json', 'sonda_1.json']), 3000);
				}
			});

			try {
				await (await createBuilder({ ...config, build: { watch: {} } })).buildApp();
			} finally {
				await Promise.all(watchers.map(watcher => watcher.close()));
			}
		});

		it('should generate a single report when the plugin is loaded from a config file', async () => {
			const builder = await createBuilder({
				configFile: getFixture('environments/vite.config.ts'),
				configLoader: 'runner'
			});

			await builder.buildApp();

			expect(getReports()).toEqual(['sonda_0.json']);
			expect(getAssets()).toEqual(['tests/dist/client/index.js', 'tests/dist/ssr/index.js']);
		});

		it('should generate separate reports when environments are built directly', async () => {
			const builder = await createBuilder(getConfig());

			await builder.build(builder.environments.client!);
			await builder.build(builder.environments.ssr!);

			expect(getReports()).toEqual(['sonda_0.json', 'sonda_1.json']);
			expect(getAssets('sonda_0.json')).toEqual(['tests/dist/client/index.js']);
			expect(getAssets('sonda_1.json')).toEqual(['tests/dist/ssr/index.js']);
		});
	});
});
