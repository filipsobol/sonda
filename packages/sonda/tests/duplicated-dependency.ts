import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

/**
 * Creates three copies of the `foo` package and an entry file that uses only two of them. Source maps
 * of all copies point to the same file outside of the package. Returns the path to the entry file.
 */
export function createDuplicatedDependency(dir: string): string {
	const entry = join(dir, 'src/index.js');
	const map = { version: 3, sources: ['../../../../build/foo.ts'], names: [], mappings: 'AAAA' };

	for (const name of ['app', 'vendor', 'unused']) {
		const path = join(dir, name, 'node_modules/foo');

		mkdirSync(path, { recursive: true });
		writeFileSync(join(path, 'index.js'), `export const foo = '${name}';\n//# sourceMappingURL=index.js.map`);
		writeFileSync(join(path, 'index.js.map'), JSON.stringify(map));
	}

	mkdirSync(join(dir, 'src'), { recursive: true });
	writeFileSync(
		entry,
		`import { foo as app } from '../app/node_modules/foo/index.js';
		import { foo as vendor } from '../vendor/node_modules/foo/index.js';
		import { foo as unused } from '../unused/node_modules/foo/index.js';
		console.log(app, vendor);`
	);

	return entry;
}
