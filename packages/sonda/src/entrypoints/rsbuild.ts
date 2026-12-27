import { SondaWebpackPlugin, Config, writeMergedReport, type Report, type UserOptions } from 'sonda';
import type { RsbuildPlugin } from '@rsbuild/core';

export default function SondaRsbuildPlugin(userOptions: UserOptions = {}): RsbuildPlugin {
	const options = new Config(userOptions, {
		integration: 'rsbuild'
	});

	return {
		name: 'sonda/rsbuild',
		apply: 'build',
		setup(api) {
			if (!options.enabled) {
				return;
			}

			const reports = new Map<string, Report>();

			api.modifyRspackConfig((config, { environment, appendPlugins }) => {
				appendPlugins(new SondaWebpackPlugin(options, report => void reports.set(environment.name, report)) as any);
			});

			api.onAfterBuild(async ({ environments, stats }) => {
				if (stats?.hasErrors()) {
					return;
				}

				// Environments are built in parallel, so use the order from the configuration to keep the report stable
				const sortedReports = Object.keys(environments)
					.map(name => reports.get(name))
					.filter(report => report !== undefined);

				await writeMergedReport(options, sortedReports);
			});
		}
	};
}
