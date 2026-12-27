import { styleText } from 'util';
import { join, resolve } from 'path';
import { Config, type UserOptions } from '../config.js';
import { getTypeByName, normalizePath } from '../utils.js';
import { Report } from '../report/report.js';
import { UNASSIGNED } from '../report/processors/sourcemap.js';
import type { Compiler, Module, ModuleGraphConnection } from 'webpack';
import type { ModuleFormat, ConnectionKind } from '../report/types.js';

/**
 * By default, webpack uses the `webpack://[namespace]/[path]?[loaders]` format for paths in source maps
 * (https://webpack.js.org/configuration/output/#outputdevtoolmodulefilenametemplate).
 */
const SOURCE_MAP_PROTOCOL = 'webpack://';
const UNKNOWN_NAMESPACE_REGEX = /^webpack:\/\/[^/?]*\/?/;

export class SondaWebpackPlugin {
	options: Config;

	private onReport?: (report: Report) => void;

	/**
	 * @param onReport Called with the analyzed report. By default, the report is written to the file system.
	 * This parameter is internal and can change at any time.
	 */
	constructor(userOptions: UserOptions = {}, onReport?: (report: Report) => void) {
		this.onReport = onReport;
		this.options = new Config(userOptions, {
			integration: 'webpack'
		});
	}

	apply(compiler: Compiler): void {
		if (!this.options.enabled) {
			return;
		}

		compiler.hooks.afterEmit.tapPromise('SondaWebpackPlugin', async compilation => {
			const report = new Report(this.options);

			// Add resources and connections to the report
			for (const mod of compilation.modules) {
				const name = mod.nameForCondition();

				if (!name) {
					continue;
				}

				// ConcatenatedModule is a special case in Webpack where multiple modules are combined into one.
				// We only want to get the module that is the entry point for the concatenated module.
				const module = (mod as any).modules?.find((module: Module) => module.nameForCondition() === name) || mod;
				const normalizedName = normalizePath(name);

				report.addResource({
					kind: 'filesystem',
					name: normalizedName,
					type: getTypeByName(normalizedName),
					format: getFormat(normalizedName, module),
					uncompressed: module.size()
				});

				// Webpack moves connections leaving the concatenated module from its entry point to the concatenated module.
				// It also holds connections of inner modules from other files, so we need to filter them out.
				const movedConnections =
					mod === module
						? []
						: Array.from(compilation.moduleGraph.getOutgoingConnections(mod)).filter(
								({ dependency }) =>
									dependency && compilation.moduleGraph.getParentModule(dependency)?.nameForCondition() === name
							);

				// Get all the connections from the current module
				[...compilation.moduleGraph.getOutgoingConnections(module), ...movedConnections]
					// Filter out connections without a name, or that are the same as the current module
					.filter(connection => {
						const target = connection.module?.nameForCondition();

						return !!target && target !== name;
					})

					// Get the module name for each connection
					.map(connection => ({
						kind: connectionKindMapper(connection),
						target: normalizePath(connection.module?.nameForCondition()!),
						original: (connection.dependency as any)?.request
					}))

					// Add connection to the report
					.forEach(({ kind, target, original }) =>
						report.addConnection({
							kind,
							source: normalizedName,
							target,
							original
						})
					);
			}

			// Add assets to the report
			for (const name of Object.keys(compilation.assets)) {
				let entry: Array<string> | undefined = undefined;

				for (const chunk of compilation.chunks) {
					if (!chunk.files.has(name)) {
						continue;
					}

					entry = Array.from(compilation.chunkGraph.getChunkEntryModulesIterable(chunk)).map(module =>
						module.nameForCondition()!
					);
				}

				report.addAsset(join(compilation.outputOptions.path!, name), entry);
			}

			const namespacePrefix = `${SOURCE_MAP_PROTOCOL}${compilation.outputOptions.devtoolNamespace}/`;

			// Rsbuild uses paths relative to the source map, instead of the webpack context
			const { devtoolModuleFilenameTemplate } = compiler.options.output;
			const hasRelativePaths =
				typeof devtoolModuleFilenameTemplate === 'string' &&
				devtoolModuleFilenameTemplate.startsWith('[relative-resource-path]');

			// Register a custom sourcemap path normalizer to handle webpack specific paths.
			// Paths are relative to the webpack context, which can be different from the current working directory.
			this.options.sourcesPathNormalizer = (path: string, sourceRoot: string) => {
				if (!path.startsWith(SOURCE_MAP_PROTOCOL)) {
					return hasRelativePaths ? resolve(sourceRoot, path.split('?')[0]!) : resolve(compiler.context, path);
				}

				// Namespaces can include slashes, so only unknown ones are assumed to end at the first slash
				const pathWithLoaders = path.startsWith(namespacePrefix)
					? path.slice(namespacePrefix.length)
					: path.replace(UNKNOWN_NAMESPACE_REGEX, '');

				const [filePath] = pathWithLoaders.split('?');

				return filePath ? resolve(compiler.context, filePath) : UNASSIGNED;
			};

			report.analyze();

			if (this.onReport) {
				return this.onReport(report);
			}

			const reportPaths = await report.write();

			for (const reportPath of reportPaths) {
				compilation
					.getLogger('SondaWebpackPlugin')
					.info(styleText('green', `📝 Sonda report generated: ${reportPath}`));
			}
		});
	}
}

function getFormat(name: string, module: Module): ModuleFormat {
	if (getTypeByName(name) !== 'script') {
		return 'other';
	}

	return module.type === 'javascript/esm' ? 'esm' : 'cjs';
}

/**
 * Maps esbuild's ImportKind to Sonda's ConnectionKind.
 */
function connectionKindMapper(connection: ModuleGraphConnection): ConnectionKind {
	if (!connection.dependency) {
		return 'import';
	}

	const { category, type } = connection.dependency;

	if (category === 'esm' && type === 'import()') {
		return 'dynamic-import';
	}

	if (category === 'esm' || category === 'css-import') {
		return 'import';
	}

	if (category === 'commonjs') {
		return 'require';
	}

	return 'import';
}
