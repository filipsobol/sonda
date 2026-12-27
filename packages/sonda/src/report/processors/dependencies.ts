import { existsSync } from 'fs';
import type { Dependency } from '../types.js';

const packageNameRegExp = /(.*)(?:.*node_modules\/)(@[^\/]+\/[^\/]+|[^\/]+)/;

/**
 * Finds all external dependencies that the given files belong to
 * and returns them with their paths.
 */
export function updateDependencies(files: Array<string>): Array<Dependency> {
	const dependencies: Record<string, Array<string>> = {};

	files
		.map(file => packageNameRegExp.exec(file))
		.filter(match => match !== null)
		.forEach(([path, , name]) => {
			// Names of packages can't start with a dot, but names of internal folders, such as `.pnpm`, can
			if (name.startsWith('.') || !existsSync(path)) {
				return;
			}

			const paths = (dependencies[name] ??= []);

			if (!paths.includes(path)) {
				paths.push(path);
			}
		});

	return Object.entries(dependencies).map(([name, paths]) => ({ name, paths }));
}
