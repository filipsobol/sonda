import { styleText } from 'util';
import { extname, resolve, dirname } from 'path';
import { Config, type UserOptions } from '../config.js';
import { getTypeByName, normalizePath } from '../utils.js';
import { Report } from '../report/report.js';
import type { Plugin, ModuleInfo, OutputBundle, NormalizedOutputOptions } from 'rollup';
import type { ModuleFormat } from '../report/types.js';

export function SondaRollupPlugin(userOptions: UserOptions = {}): Plugin {
	const options = new Config(userOptions, {
		integration: 'rollup'
	});

	if (!options.enabled) {
		return { name: 'sonda/rollup' };
	}

	const report = new Report(options);
	const dynamicImportSources = new Set<string>();
	const rawIds = new Map<string, string>();

	return {
		name: 'sonda/rollup',

		resolveDynamicImport(specifier: unknown, importer: string) {
			if (typeof specifier === 'string') {
				dynamicImportSources.add(connectionKey(importer, specifier));
			}

			return null;
		},

		async resolveId(source: string, importer: string | undefined, options) {
			if (!importer) {
				return;
			}

			if (dynamicImportSources.has(connectionKey(importer, source))) {
				return;
			}

			const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });

			if (resolved) {
				report.addConnection({
					kind: 'import',
					source: normalizePath(options.importerRawId ?? importer),
					target: normalizePath(resolved.id),
					original: source
				});
			}

			return resolved;
		},

		moduleParsed(module: ModuleInfo) {
			const rawId = getRawId(module);
			const name = normalizePath(rawId);

			rawIds.set(module.id, rawId);

			report.addResource({
				kind: 'filesystem',
				name,
				type: getTypeByName(name),
				format: getModuleFormat(name, module),
				uncompressed: module.code ? Buffer.byteLength(module.code) : 0
			});
		},

		buildEnd() {
			for (const id of this.getModuleIds()) {
				const module = this.getModuleInfo(id);

				if (!module) {
					continue;
				}

				for (const target of module.dynamicallyImportedIds) {
					report.addConnection({
						kind: 'dynamic-import',
						source: normalizePath(getRawId(module)),
						target: normalizePath(getRawId(this.getModuleInfo(target) ?? { id: target })),
						original: null
					});
				}
			}
		},

		async writeBundle({ dir, file }: NormalizedOutputOptions, bundle: OutputBundle) {
			const outputDir = resolve(process.cwd(), dir ?? dirname(file!));

			for (const [path, asset] of Object.entries(bundle)) {
				if (asset.type === 'asset') {
					report.addAsset(resolve(outputDir, path));
					continue;
				}

				const entrypoint = asset.facadeModuleId;
				const assetPath = resolve(outputDir, path);

				report.addAsset(assetPath, entrypoint ? [rawIds.get(entrypoint) ?? entrypoint] : []);

				if (!(assetPath in report.assets)) {
					// Asset was filtered out by the configuration
					continue;
				}

				Object.entries(asset.modules)
					.filter(([_, { renderedLength }]) => renderedLength > 0)
					.forEach(([id]) => report.bundledInputs.add(normalizePath(rawIds.get(id) ?? id)));
			}
		},

		async closeBundle() {
			// Source maps refer to modules by their `id`, which can include import attributes
			options.sourcesPathNormalizer = (path: string, sourceRoot: string) => {
				const id = resolve(sourceRoot, path);

				return rawIds.get(id) ?? id;
			};

			const reportPaths = await report.generate();

			for (const reportPath of reportPaths) {
				console.info(styleText('green', `📝 Sonda report generated: ${reportPath}`));
			}
		}
	};
}

function connectionKey(importer: string, source: string): string {
	return `${importer}\0${source}`;
}

/**
 * Since Rollup 5, the `id` of modules imported with attributes includes these attributes, and only `rawId` is
 * the actual path. Older versions of Rollup do not have the `rawId` property.
 */
function getRawId({ id, rawId }: { id: string; rawId?: string }): string {
	return rawId ?? id;
}

function getModuleFormat(name: string, module: ModuleInfo): ModuleFormat {
	if (getTypeByName(name) !== 'script') {
		return 'other';
	}

	const ext = extname(name);

	const isCommonJS =
		!!module.meta.commonjs?.isCommonJS ||
		// @ts-ignore - Rolldown uses `inputFormat` instead of `meta`.
		module.inputFormat === 'cjs' ||
		ext === '.cjs' ||
		ext === '.cts';

	return isCommonJS ? 'cjs' : 'esm';
}
