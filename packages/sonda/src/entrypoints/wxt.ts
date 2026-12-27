import { SondaRollupPlugin, Config, writeMergedReport, type Report, type UserOptions } from 'sonda';
import type { WxtModule } from 'wxt';

declare module 'wxt' {
	export interface InlineConfig {
		/**
		 * Options of the `sonda/wxt` module.
		 */
		sonda?: UserOptions;
	}
}

const SondaWxtModule: WxtModule<UserOptions> = {
	name: 'sonda/wxt',
	configKey: 'sonda',
	setup(wxt, userOptions) {
		const options = new Config(userOptions ?? {}, {
			integration: 'wxt'
		});

		if (!options.enabled || wxt.config.command !== 'build') {
			return;
		}

		const reports: Array<Report> = [];

		// WXT runs a separate Vite build for each group of entrypoints
		wxt.hook('vite:build:extendConfig', (_, config) => {
			config.plugins ??= [];
			config.plugins.unshift({
				...SondaRollupPlugin(options, report => void reports.push(report)),
				name: 'sonda/wxt',
				enforce: 'pre'
			});
		});

		wxt.hook('build:done', () => writeMergedReport(options, reports.splice(0)));
	}
};

export default SondaWxtModule;
