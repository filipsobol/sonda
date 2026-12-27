import { SondaRollupPlugin, Config, type UserOptions } from 'sonda';
import type { NuxtModule, Nuxt } from '@nuxt/schema';

export default function SondaNuxtPlugin(userOptions: UserOptions = {}): NuxtModule {
	return function SondaNuxtPlugin(_, nuxt: Nuxt): void {
		const options = new Config(userOptions, {
			integration: 'nuxt',
			filename: 'sonda_[env]_[index]'
		});

		if (!options.enabled) {
			return;
		}

		nuxt.hook('vite:extend', ({ config }) => {
			config.plugins ??= [];
			config.plugins.push({
				name: 'sonda/nuxt',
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
					sondaOptions.filename = sondaOptions.filename.replace('[env]', isClient ? 'client' : 'nitro');

					return {
						...SondaRollupPlugin(sondaOptions),
						name: 'sonda/nuxt'
					};
				}
			});
		});
	};
}
