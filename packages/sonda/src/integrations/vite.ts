import { SondaRollupPlugin } from './rollup.js';
import { Config, type UserOptions } from '../config.js';
import { writeMergedReport, writeReport, type Report } from '../report/report.js';
import type { PluginOption } from 'vite';

export function SondaVitePlugin(userOptions: UserOptions = {}): PluginOption {
	const options = new Config(userOptions, {
		integration: 'vite'
	});

	if (!options.enabled) {
		return { name: 'sonda/vite' };
	}

	const reports = new Map<string, Report>();
	let mergeReports = false;

	return [
		{
			...SondaRollupPlugin(options, async (report, environment) => {
				if (!mergeReports) {
					return writeReport(report);
				}

				// Some frameworks build the same environment more than once. Only the last build is the final one.
				reports.set(environment!, report);
			}),
			name: 'sonda/vite',
			enforce: 'pre',
			apply: 'build',
			sharedDuringBuild: true,

			// Vite doesn't call this hook when environments are built directly, for example using `vite.build()`
			buildApp: {
				order: 'pre',
				async handler({ config }) {
					// In watch mode, there is no hook called after rebuilding all environments
					mergeReports = !config.build.watch;
				}
			}
		},
		{
			name: 'sonda/vite-report',
			enforce: 'post',
			apply: 'build',
			sharedDuringBuild: true,
			buildApp: {
				order: 'post',
				async handler(builder) {
					if (!mergeReports) {
						return;
					}

					const environments = Object.values(builder.environments);

					// If nothing has built the environments yet, Vite does it after this hook, which is too late to merge reports
					if (environments.every(({ isBuilt }) => !isBuilt)) {
						for (const environment of environments) {
							await builder.build(environment);
						}
					}

					// Environments can be built in parallel, so use the order from the configuration to keep the report stable
					const sortedReports = environments
						.map(({ name }) => reports.get(name))
						.filter(report => report !== undefined);

					mergeReports = false;
					reports.clear();

					if (sortedReports.length) {
						await writeMergedReport(options, sortedReports);
					}
				}
			}
		}
	];
}
