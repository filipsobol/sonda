import { SondaRollupPlugin, Config, type UserOptions } from 'sonda';
import type { PluginOption } from 'vite';

export default function SondaSvelteKitPlugin(userOptions: UserOptions = {}): PluginOption {
	const options = new Config(userOptions, {
		integration: 'sveltekit',
		filename: 'sonda_[env]_[index]'
	});

	if (!options.enabled) {
		return { name: 'sonda/sveltekit' };
	}

	return {
		name: 'sonda/sveltekit',
		enforce: 'pre',
		apply: 'build',
		applyToEnvironment(environment) {
			const isClient = environment.name === 'client';
			const isServer = environment.name === 'ssr' && options.server;

			if (!isClient && !isServer) {
				return false;
			}

			// Because this configuration is shared between multiple builds, we need to clone it
			const sondaOptions = options.clone();

			// Replace the "[env]" token with the current build type
			sondaOptions.filename = sondaOptions.filename.replace('[env]', isClient ? 'client' : 'server');

			return {
				...SondaRollupPlugin(sondaOptions),
				name: 'sonda/sveltekit'
			};
		}
	};
}
