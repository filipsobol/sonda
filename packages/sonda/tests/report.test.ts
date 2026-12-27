import { describe, it, expect } from 'vitest';
import { join } from 'path';
import { readdirSync } from 'fs';
import { Config } from '../src/config.js';
import { Report } from '../src/report/report.js';

const OUTPUT_DIR = join(import.meta.dirname, 'dist');

describe('Report', () => {
	it('should not overwrite reports written at the same time', async () => {
		const config = new Config({ open: false, format: 'json', outputDir: OUTPUT_DIR }, { integration: 'unknown' });

		await Promise.all([1, 2, 3].map(() => new Report(config).generate()));

		expect(readdirSync(OUTPUT_DIR).toSorted()).toEqual(['sonda_0.json', 'sonda_1.json', 'sonda_2.json']);
	});

	it('should merge source maps and bundled inputs', () => {
		const config = new Config({}, { integration: 'unknown' });
		const reports = ['first', 'second'].map(name => {
			const report = new Report(config);

			report.addSourceMap(`${name}.js`, { mappings: [], sources: [], sourcesContent: [] });
			report.bundledInputs.add(`src/${name}.js`);

			return report;
		});

		const merged = new Report(config);

		reports.forEach(report => merged.merge(report));

		expect(merged).toMatchObject({ sourcemaps: [{ name: 'first.js' }, { name: 'second.js' }] });
		expect([...merged.bundledInputs]).toEqual(['src/first.js', 'src/second.js']);
	});
});
