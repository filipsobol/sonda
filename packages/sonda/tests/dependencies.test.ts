import { mkdirSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { updateDependencies } from '../src/report/processors/dependencies.js';

const toDistPath = (...path: Array<string>) => join(import.meta.dirname, 'dist', ...path);

describe('updateDependencies', () => {
	it('keeps distinct package paths for the same package name', () => {
		const appPath = toDistPath('app', 'node_modules', 'foo');
		const vendorPath = toDistPath('vendor', 'node_modules', 'foo');

		mkdirSync(appPath, { recursive: true });
		mkdirSync(vendorPath, { recursive: true });

		expect(
			updateDependencies(['tests/dist/app/node_modules/foo/index.js', 'tests/dist/vendor/node_modules/foo/index.js'])
		).toEqual([
			{
				name: 'foo',
				paths: ['tests/dist/app/node_modules/foo', 'tests/dist/vendor/node_modules/foo']
			}
		]);
	});

	it('ignores internal folders of package managers', () => {
		mkdirSync(toDistPath('node_modules', '.pnpm'), { recursive: true });

		expect(updateDependencies(['tests/dist/node_modules/.pnpm/build/foo.ts'])).toEqual([]);
	});

	it('ignores package paths that do not exist', () => {
		expect(updateDependencies(['tests/dist/missing/node_modules/foo/index.js'])).toEqual([]);
	});
});
