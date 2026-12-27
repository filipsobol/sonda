import { describe, it, expect, vi } from 'vitest';
import { createBuilder, mergeConfig, type InlineConfig } from 'vite';
import { resolve, join } from 'path';
import { readdirSync, readFileSync } from 'fs';
import SondaAstroPlugin from '../src/entrypoints/astro.js';

vi.mock('sonda', () => import('../src/index.js'));
vi.spyOn(console, 'info').mockImplementation(() => {});

const OUTPUT_DIR = join(import.meta.dirname, 'dist');
const ENTRY = resolve(import.meta.dirname, 'fixtures/bundlers/index.js');

const buildEnvironments = async (server: boolean) => {
	const environment = (name: string) => ({
		build: {
			outDir: join(OUTPUT_DIR, name),
			sourcemap: true,
			rollupOptions: { input: ENTRY }
		}
	});

	let config: InlineConfig = {
		configFile: false,
		logLevel: 'silent',
		environments: {
			client: environment('client'),
			ssr: environment('ssr'),
			prerender: environment('prerender')
		},
		builder: {}
	};

	const { hooks } = SondaAstroPlugin({ open: false, format: 'json', outputDir: OUTPUT_DIR, server });

	await hooks['astro:config:done']!({ buildOutput: 'server' } as any);
	await hooks['astro:build:setup']!({
		updateConfig: (update: InlineConfig) => (config = mergeConfig(config, update))
	} as any);
	await (await createBuilder(config)).buildApp();

	return readdirSync(OUTPUT_DIR).filter(file => file.endsWith('.json'));
};

describe('SondaAstroPlugin', () => {
	it('should generate one report per build and include import connections', async () => {
		const reports = await buildEnvironments(true);

		expect(reports).toEqual(['sonda_client_0.json', 'sonda_server_0.json']);

		reports.forEach(file => {
			const { connections } = JSON.parse(readFileSync(join(OUTPUT_DIR, file), 'utf-8'));

			expect(connections).toContainEqual(expect.objectContaining({ kind: 'import' }));
		});
	});

	it('should not generate server report when the `server` option is disabled', async () => {
		expect(await buildEnvironments(false)).toEqual(['sonda_client_0.json']);
	});
});
