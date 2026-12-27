import { resolve } from 'path';
import { styleText } from 'util';
import { loadCodeAndMap } from 'load-source-map';
import { Config, type UserOptions } from '../config.js';
import { getTypeByName, normalizePath } from '../utils.js';
import { Report } from '../report/report.js';
import type { ImportKind, Metafile, Plugin } from 'esbuild';
import type { ConnectionKind } from '../report/types.js';

export function SondaEsbuildPlugin(userOptions: UserOptions = {}): Plugin {
	const options = new Config(userOptions, {
		integration: 'esbuild'
	});

	return {
		name: 'sonda-esbuild',
		setup(build) {
			if (!options.enabled) {
				return;
			}

			build.initialOptions.metafile = true;

			build.onEnd(result => processEsbuildMetafile(result.metafile!, options));
		}
	};
}

export async function processEsbuildMetafile(metafile: Metafile, options: Config): Promise<void> {
	const report = new Report(options);

	for (const [path, input] of Object.entries(metafile.inputs)) {
		const name = normalizePath(path);

		report.addResource({
			kind: 'filesystem',
			name,
			type: getTypeByName(path),
			format: input.format || 'other',
			uncompressed: input.bytes
		});

		input.imports.forEach(imp => {
			report.addConnection({
				kind: connectionKindMapper(imp.kind),
				source: name,
				target: normalizePath(imp.path),
				original: imp.original || null
			});
		});
	}

	for (const [path, output] of Object.entries(metafile.outputs)) {
		report.addAsset(path, output.entryPoint ? [output.entryPoint] : []);

		if (!(path in report.assets)) {
			// Asset was filtered out by the configuration
			continue;
		}

		Object.entries(output.inputs)
			.filter(([_, { bytesInOutput }]) => bytesInOutput > 0)
			.forEach(([input]) => report.bundledInputs.add(normalizePath(input)));
	}

	// esbuild applies source maps of the inputs on its own, so the final source maps skip the inputs
	report.bundledInputs.forEach(input => {
		getOriginalSources(input).forEach(source => report.addSourceParent(source, input));
	});

	const reportPaths = await report.generate();

	for (const reportPath of reportPaths) {
		console.info(styleText('green', `📝 Sonda report generated: ${reportPath}`));
	}
}

/**
 * Returns paths to the original sources from the source map of the given input.
 */
function getOriginalSources(input: string): Array<string> {
	try {
		const sources = loadCodeAndMap(resolve(input))?.map?.sources ?? [];

		return sources.filter(source => source !== null);
	} catch {
		// esbuild ignores invalid source maps in dependencies, so they should not break the report either
		return [];
	}
}

/**
 * Maps esbuild's ImportKind to Sonda's ConnectionKind.
 */
function connectionKindMapper(kind: ImportKind | undefined): ConnectionKind {
	switch (kind) {
		case 'entry-point':
			return 'entrypoint';
		case 'import-statement':
		case 'import-rule':
			return 'import';
		case 'require-call':
		case 'require-resolve':
			return 'require';
		case 'dynamic-import':
			return 'dynamic-import';
		default:
			return 'import';
	}
}
