import { describe, it, expect, beforeEach, vi } from 'vitest';
import { rollup as rollup5, watch as watch5 } from 'rollup';
import { rollup as rollup4, watch as watch4 } from 'rollup4';
import { resolve, join } from 'path';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { SondaRollupPlugin } from '../src/integrations/rollup.js';
import { Config } from '../src/config.js';
import { Report } from '../src/report/report.js';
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

describe.each([
	{ version: 4, rollup: rollup4 as unknown as typeof rollup5, watch: watch4 as unknown as typeof watch5 },
	{ version: 5, rollup: rollup5, watch: watch5 }
])('SondaRollupPlugin (Rollup $version)', ({ rollup, watch }) => {
	beforeEach(() => {
		mockConsoleInfo.mockClear();
	});

	it('should generate correct report for bundlers fixture', async () => {
		const bundle = await rollup({
			input: getFixture('bundlers/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true
		});

		await bundle.close();

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'rollup',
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
					parent: 'tests/dist/rollup_1.js',
					type: 'other',
					uncompressed: 159
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 359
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
					parent: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 19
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
					parent: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 181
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
					source: 'tests/dist/rollup_1.js',
					target: 'tests/fixtures/bundlers/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should record dynamic import connections', async () => {
		const bundle = await rollup({
			input: getFixture('dynamic/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			dir: toOutputDir('rollup_dynamic'),
			chunkFileNames: '[name].js',
			entryFileNames: '[name].js',
			sourcemap: true
		});

		await bundle.close();

		const { connections } = getReport();

		expect(connections).toEqual(
			expect.arrayContaining([
				{
					kind: 'dynamic-import',
					source: 'tests/fixtures/dynamic/index.js',
					target: 'tests/fixtures/dynamic/lazy.js',
					original: null
				}
			])
		);
		expect(connections).not.toContainEqual({
			kind: 'import',
			source: 'tests/fixtures/dynamic/index.js',
			target: 'tests/fixtures/dynamic/lazy.js',
			original: './lazy.js'
		});

		const { resources } = getReport();

		expect(resources).toEqual(
			expect.arrayContaining([
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/rollup_dynamic/lazy.js',
					type: 'script',
					uncompressed: 74
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/dynamic/lazy.js',
					parent: 'tests/dist/rollup_dynamic/lazy.js',
					type: 'script',
					uncompressed: 22
				}
			])
		);
	});

	it('should not include data from previous builds that used the same instance', async () => {
		const plugin = SondaRollupPlugin({ open: false, format: 'json', outputDir: toOutputDir() });

		for (const name of ['first', 'second']) {
			const bundle = await rollup({ input: getFixture('bundlers/index.js'), plugins: [plugin] });

			await bundle.write({ format: 'es', file: toOutputDir(`${name}.js`), sourcemap: true });
			await bundle.close();
		}

		const assets = getReport('sonda_1.json').resources.filter(({ kind }: { kind: string }) => kind === 'asset');

		expect(assets.map(({ name }: { name: string }) => name)).toEqual(['tests/dist/second.js']);
	});

	it('should include up-to-date sizes and all imports after a rebuild in watch mode', async () => {
		const entry = toOutputDir('src/index.js');
		const shared = toOutputDir('src/shared.js');

		mkdirSync(toOutputDir('src'), { recursive: true });
		writeFileSync(entry, `import { value } from './shared.js';\nconsole.log(value);`);
		writeFileSync(shared, `export const value = 'short';`);

		const watcher = watch({
			input: entry,
			output: { format: 'es', file: toOutputDir('output.js'), sourcemap: true },
			plugins: [SondaRollupPlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
		});

		const waitForReport = () =>
			new Promise<void>((resolve, reject) => {
				watcher.on('event', async function listener(event) {
					if (event.code === 'ERROR') {
						reject(event.error);
					}

					if (event.code === 'BUNDLE_END') {
						watcher.off('event', listener);
						await event.result.close();
						resolve();
					}
				});
			});

		try {
			await waitForReport();

			const updatedCode = `export const value = 'much longer value';`;
			const rebuilt = waitForReport();

			writeFileSync(shared, updatedCode);
			await rebuilt;

			const { connections, resources } = getReport('sonda_1.json');

			expect(connections).toContainEqual(
				expect.objectContaining({
					kind: 'import',
					source: 'tests/dist/src/index.js',
					target: 'tests/dist/src/shared.js'
				})
			);
			expect(resources).toContainEqual(
				expect.objectContaining({
					kind: 'filesystem',
					name: 'tests/dist/src/shared.js',
					uncompressed: updatedCode.length
				})
			);
		} finally {
			await watcher.close();
		}
	});

	it('should ignore collected assets that do not exist on disk', async () => {
		const report = new Report(
			new Config(
				{
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				},
				{ integration: 'rollup' }
			)
		);

		report.addAsset(toOutputDir('missing/chunk.js'), []);

		await expect(report.generate()).resolves.toEqual([toOutputDir('sonda_0.json')]);
		expect(getReport().resources).toEqual([]);
	});

	it('should generate correct report for detailed fixture', async () => {
		const bundle = await rollup({
			input: getFixture('detailed/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true
		});

		await bundle.close();

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'rollup',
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
					parent: 'tests/dist/rollup_1.js',
					type: 'other',
					uncompressed: 113
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 294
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
					parent: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 181
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/rollup_1.js',
					target: 'tests/fixtures/detailed/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for hasMapping fixture', async () => {
		const bundle = await rollup({
			input: getFixture('hasMapping/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true
		});

		await bundle.close();

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'rollup',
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
					parent: 'tests/dist/rollup_1.js',
					type: 'other',
					uncompressed: 59
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 95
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
					parent: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 36
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/rollup_1.js',
					target: 'tests/fixtures/hasMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for noMapping fixture', async () => {
		const bundle = await rollup({
			input: getFixture('noMapping/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true
		});

		await bundle.close();

		expect(getReport()).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'rollup',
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
					parent: 'tests/dist/rollup_1.js',
					type: 'other',
					uncompressed: 54
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 92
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
					parent: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 38
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/rollup_1.js',
					target: 'tests/fixtures/noMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it.each([false, true])('should report duplicated dependencies when `deep` is %s', async deep => {
		const bundle = await rollup({
			input: createDuplicatedDependency(toOutputDir()),
			plugins: [SondaRollupPlugin({ open: false, format: 'json', outputDir: toOutputDir(), deep })]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true,
			// Some frameworks, such as Nuxt, generate source maps with incorrect paths
			sourcemapPathTransform: path => join('incorrect', path)
		});
		await bundle.close();

		expect(getReport().issues.map((issue: { data: object }) => issue.data)).toEqual([
			{ name: 'foo', paths: ['tests/dist/app/node_modules/foo', 'tests/dist/vendor/node_modules/foo'] }
		]);
	});

	it('should not generate reports when disabled', async () => {
		const bundle = await rollup({
			input: getFixture('bundlers/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					enabled: false,
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true
		});

		await bundle.close();

		expect(() => getReport()).toThrowError();
	});

	it('should respect custom report filename', async () => {
		const bundle = await rollup({
			input: getFixture('noMapping/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					filename: 'custom-report',
					outputDir: toOutputDir()
				})
			]
		});

		await bundle.write({
			format: 'es',
			file: toOutputDir('rollup_1.js'),
			sourcemap: true
		});

		await bundle.close();

		expect(getReport('custom-report.json')).toEqual({
			metadata: {
				version,
				generatedAt: NORMALIZED_GENERATED_AT,
				integration: 'rollup',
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
					parent: 'tests/dist/rollup_1.js',
					type: 'other',
					uncompressed: 54
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 92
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
					parent: 'tests/dist/rollup_1.js',
					type: 'script',
					uncompressed: 38
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/rollup_1.js',
					target: 'tests/fixtures/noMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should not include import attributes in module paths', async () => {
		const bundle = await rollup({
			input: getFixture('attributes/index.js'),
			plugins: [
				SondaRollupPlugin({
					open: false,
					format: 'json',
					outputDir: toOutputDir()
				}),
				{
					name: 'json',
					transform: code => (code.startsWith('{') ? { code: `export default ${code}`, map: null } : null)
				}
			]
		});

		await bundle.write({
			format: 'es',
			dir: toOutputDir(),
			sourcemap: true
		});

		await bundle.close();

		const { resources, connections } = getReport();
		const getResources = (kind: string) =>
			resources
				.filter((resource: { kind: string }) => resource.kind === kind)
				.map(({ name, type }: { name: string; type: string }) => ({ name, type }));

		const files = [
			{ name: 'tests/fixtures/attributes/data.json', type: 'script' },
			{ name: 'tests/fixtures/attributes/index.js', type: 'script' },
			{ name: 'tests/fixtures/attributes/lazy.js', type: 'script' }
		];

		expect(getResources('filesystem')).toEqual(files);
		expect(getResources('chunk')).toEqual(expect.arrayContaining(files));
		expect(connections).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ kind: 'import', target: 'tests/fixtures/attributes/data.json' }),
				expect.objectContaining({ kind: 'dynamic-import', target: 'tests/fixtures/attributes/lazy.js' }),
				expect.objectContaining({ kind: 'entrypoint', target: 'tests/fixtures/attributes/lazy.js' })
			])
		);
		expect(JSON.stringify([resources, connections])).not.toContain('?attributes');
	});
});
