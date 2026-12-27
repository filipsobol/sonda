import { describe, it, expect, vi } from 'vitest';
import { join } from 'path';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import SondaAngular from '../src/entrypoints/angular.js';

// The entrypoint imports the built package, but the tests should run against the source.
vi.mock('sonda', () => import('../src/index.js'));
vi.spyOn(console, 'info').mockImplementation(() => {});

const toOutputDir = (path: string = '') => join(import.meta.dirname, 'dist', path);

const browser = getMetafile('main.js', 'src/main.ts');
const server = getMetafile('server.mjs', 'src/server.ts');

function getMetafile(output: string, input: string) {
	return {
		inputs: { [input]: { bytes: 10, imports: [], format: 'esm' } },
		outputs: { [output]: { bytes: 10, inputs: {}, imports: [], exports: [], entryPoint: input } }
	};
}

async function getAssets(statsFiles: Record<string, object>): Promise<Array<string>> {
	const config = { projects: { app: { architect: { build: { options: { outputPath: toOutputDir() } } } } } };

	mkdirSync(toOutputDir('browser'), { recursive: true });
	mkdirSync(toOutputDir('server'), { recursive: true });
	writeFileSync(toOutputDir('browser/main.js'), 'main();');
	writeFileSync(toOutputDir('server/server.mjs'), 'server();');
	writeFileSync(toOutputDir('angular.json'), JSON.stringify(config));

	for (const [name, content] of Object.entries(statsFiles)) {
		writeFileSync(toOutputDir(name), JSON.stringify(content));
	}

	await SondaAngular({
		config: toOutputDir('angular.json'),
		open: false,
		format: 'json',
		filename: 'report',
		outputDir: toOutputDir()
	});

	const report = JSON.parse(readFileSync(toOutputDir('report.json'), 'utf-8'));

	return report.resources
		.filter((resource: { kind: string }) => resource.kind === 'asset')
		.map((resource: { name: string }) => resource.name);
}

describe('SondaAngular', () => {
	it('should use the default config path when called without options', async () => {
		// There is no `angular.json` in this package, so reaching the file read proves that the defaults were applied.
		await expect(SondaAngular()).rejects.toThrow(/ENOENT.*angular\.json/);
	});

	it('should read the combined stats file', async () => {
		const stats = {
			inputs: { ...browser.inputs, ...server.inputs },
			outputs: { ...browser.outputs, ...server.outputs }
		};

		expect(await getAssets({ 'stats.json': stats })).toEqual([
			'tests/dist/browser/main.js',
			'tests/dist/server/server.mjs'
		]);
	});

	it('should include outputs without an entry point', async () => {
		const stats = {
			inputs: browser.inputs,
			outputs: {
				...browser.outputs,
				'server.mjs': { bytes: 10, inputs: {}, imports: [], exports: [] }
			}
		};

		expect(await getAssets({ 'stats.json': stats })).toEqual([
			'tests/dist/browser/main.js',
			'tests/dist/server/server.mjs'
		]);
	});

	it('should merge separate browser and server stats files', async () => {
		expect(await getAssets({ 'browser-stats.json': browser, 'server-stats.json': server })).toEqual([
			'tests/dist/browser/main.js',
			'tests/dist/server/server.mjs'
		]);
	});

	it('should read browser stats of projects without SSR', async () => {
		expect(await getAssets({ 'browser-stats.json': browser })).toEqual(['tests/dist/browser/main.js']);
	});
});
