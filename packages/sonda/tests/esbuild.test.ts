import { describe, it, expect, beforeEach, vi } from 'vitest';
import { build } from 'esbuild';
import { resolve, join } from 'path';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { SondaEsbuildPlugin } from '../src/integrations/esbuild.js';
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

describe('SondaEsbuildPlugin', () => {
	beforeEach(() => {
		mockConsoleInfo.mockClear();
	});

	it('should generate correct report for bundlers fixture', async () => {
		await build({
			entryPoints: [getFixture('bundlers/index.js')],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			format: 'esm',
			plugins: [
				SondaEsbuildPlugin({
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
				integration: 'esbuild',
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'other',
					uncompressed: 599
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 669
				},
				{
					kind: 'filesystem',
					name: 'tests/fixtures/bundlers/index.js',
					type: 'script',
					format: 'esm',
					uncompressed: 66
				},
				{
					brotli: 0,
					format: 'esm',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/bundlers/index.js',
					parent: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 31
				},
				{
					kind: 'filesystem',
					name: 'tests/fixtures/detailed/index.js',
					type: 'script',
					format: 'esm',
					uncompressed: 290
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'tests/fixtures/detailed/src/pow.js',
					parent: 'tests/fixtures/detailed/index.js',
					type: 'script',
					uncompressed: 67
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/detailed/src/pow.js',
					parent: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 39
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
					source: 'tests/dist/esbuild_1.js',
					target: 'tests/fixtures/bundlers/index.js'
				},
				{
					kind: 'sourcemap',
					original: null,
					source: 'tests/fixtures/detailed/index.js',
					target: 'tests/fixtures/detailed/src/pow.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for detailed fixture', async () => {
		await build({
			entryPoints: [getFixture('detailed/index.js')],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			format: 'esm',
			plugins: [
				SondaEsbuildPlugin({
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
				integration: 'esbuild',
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'other',
					uncompressed: 344
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 365
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/detailed/index.js',
					type: 'script',
					uncompressed: 290
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'tests/fixtures/detailed/src/pow.js',
					parent: 'tests/fixtures/detailed/index.js',
					type: 'script',
					uncompressed: 67
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/detailed/src/pow.js',
					parent: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 21
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/esbuild_1.js',
					target: 'tests/fixtures/detailed/index.js'
				},
				{
					kind: 'sourcemap',
					original: null,
					source: 'tests/fixtures/detailed/index.js',
					target: 'tests/fixtures/detailed/src/pow.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for hasMapping fixture', async () => {
		await build({
			entryPoints: [getFixture('hasMapping/index.js')],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			format: 'esm',
			plugins: [
				SondaEsbuildPlugin({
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
				integration: 'esbuild',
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'other',
					uncompressed: 118
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 138
				},
				{
					format: 'esm',
					kind: 'filesystem',
					name: 'tests/fixtures/hasMapping/index.js',
					type: 'script',
					uncompressed: 91
				},
				{
					format: 'other',
					kind: 'sourcemap',
					name: 'tests/fixtures/hasMapping/src/index.js',
					parent: 'tests/fixtures/hasMapping/index.js',
					type: 'script',
					uncompressed: 72
				},
				{
					brotli: 0,
					format: 'other',
					gzip: 0,
					kind: 'chunk',
					name: 'tests/fixtures/hasMapping/src/index.js',
					parent: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 20
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/esbuild_1.js',
					target: 'tests/fixtures/hasMapping/index.js'
				},
				{
					kind: 'sourcemap',
					original: null,
					source: 'tests/fixtures/hasMapping/index.js',
					target: 'tests/fixtures/hasMapping/src/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should generate correct report for noMapping fixture', async () => {
		await build({
			entryPoints: [getFixture('noMapping/index.js')],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			format: 'esm',
			plugins: [
				SondaEsbuildPlugin({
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
				integration: 'esbuild',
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'other',
					uncompressed: 93
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 132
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 39
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/esbuild_1.js',
					target: 'tests/fixtures/noMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});

	it('should include outputs without an entry point', async () => {
		await build({
			stdin: { contents: `import './style.css';`, sourcefile: 'index.js' },
			outfile: toOutputDir('index.js'),
			bundle: true,
			sourcemap: true,
			plugins: [
				{
					name: 'virtual-css',
					setup(build) {
						build.onResolve({ filter: /style\.css$/ }, ({ path }) => ({ path, namespace: 'virtual' }));
						build.onLoad({ filter: /.*/, namespace: 'virtual' }, () => ({
							contents: 'a { color: red }',
							loader: 'css'
						}));
					}
				},
				SondaEsbuildPlugin({ open: false, format: 'json', outputDir: toOutputDir() })
			]
		});

		const assets = getReport()
			.resources.filter((resource: { kind: string }) => resource.kind === 'asset')
			.map((resource: { name: string }) => resource.name);

		expect(assets).toEqual(['tests/dist/index.css', 'tests/dist/index.js']);
	});

	it('should report duplicated dependencies with source maps that point outside of the package', async () => {
		const entry = createDuplicatedDependency(toOutputDir());

		await build({
			entryPoints: [entry],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			plugins: [SondaEsbuildPlugin({ open: false, format: 'json', outputDir: toOutputDir() })]
		});

		expect(getReport().issues.map((issue: { data: object }) => issue.data)).toEqual([
			{ name: 'foo', paths: ['tests/dist/app/node_modules/foo', 'tests/dist/vendor/node_modules/foo'] }
		]);
	});

	it('should link original sources to the dependency that contains them', async () => {
		const dependency = toOutputDir('node_modules/bar');
		const input = 'tests/dist/node_modules/bar/index.js';
		const source = 'tests/build/bar.ts';
		const map = { version: 3, sources: ['../../../build/bar.ts'], names: [], mappings: 'AAAA' };

		mkdirSync(dependency, { recursive: true });
		writeFileSync(join(dependency, 'index.js'), `console.log('bar');\n//# sourceMappingURL=index.js.map`);
		writeFileSync(join(dependency, 'index.js.map'), JSON.stringify(map));
		writeFileSync(
			join(dependency, 'broken.js'),
			`console.log('broken');\n//# sourceMappingURL=data:application/json;base64,broken`
		);

		await build({
			stdin: { contents: `import 'bar'; import 'bar/broken.js';`, resolveDir: toOutputDir() },
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			logLevel: 'silent',
			plugins: [SondaEsbuildPlugin({ open: false, format: 'json', outputDir: toOutputDir(), gzip: true })]
		});

		const { resources, connections } = getReport();
		const findResource = (kind: string) =>
			resources.find((resource: { kind: string; name: string }) => resource.kind === kind && resource.name === source);

		expect(findResource('sourcemap').parent).toBe(input);
		expect(findResource('chunk').gzip).toBeGreaterThan(0);
		expect(connections).toContainEqual({ kind: 'sourcemap', source: input, target: source, original: null });
	});

	it('should not report duplicated dependencies from excluded assets', async () => {
		await build({
			entryPoints: [createDuplicatedDependency(toOutputDir())],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			plugins: [SondaEsbuildPlugin({ open: false, format: 'json', outputDir: toOutputDir(), exclude: [/esbuild_1/] })]
		});

		expect(getReport().issues).toEqual([]);
	});

	it('should not generate reports when disabled', async () => {
		await build({
			entryPoints: [getFixture('bundlers/index.js')],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			format: 'esm',
			plugins: [
				SondaEsbuildPlugin({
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
			entryPoints: [getFixture('noMapping/index.js')],
			outfile: toOutputDir('esbuild_1.js'),
			bundle: true,
			sourcemap: true,
			format: 'esm',
			plugins: [
				SondaEsbuildPlugin({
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
				integration: 'esbuild',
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'other',
					uncompressed: 93
				},
				{
					brotli: 0,
					gzip: 0,
					kind: 'asset',
					name: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 132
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
					parent: 'tests/dist/esbuild_1.js',
					type: 'script',
					uncompressed: 39
				}
			],
			connections: [
				{
					kind: 'entrypoint',
					original: null,
					source: 'tests/dist/esbuild_1.js',
					target: 'tests/fixtures/noMapping/index.js'
				}
			],
			dependencies: [],
			issues: [],
			sourcemaps: []
		});
	});
});
