---
outline: deep
---

# Visualizing Rsbuild bundles with Sonda

To analyze and visualize your Rsbuild bundles, you need to install the Sonda npm package and add the Sonda plugin to your Rsbuild configuration.

## Installation

### Install the package

To get started, install the Sonda package using the following command:

::: code-group

```bash [npm]
npm install -D sonda
```

```bash [pnpm]
pnpm add -D sonda
```

```bash [yarn]
yarn add -D sonda
```

```bash [bun]
bun add -d sonda
```

:::

### Add the plugin and enable source maps

Next, register the Sonda plugin for Rsbuild and enable source maps in the `rsbuild.config.js` file:

```js{2,6,9}
import { defineConfig } from '@rsbuild/core';
import Sonda from 'sonda/rsbuild'; // [!code focus]

export default defineConfig({
  output: {
    sourceMap: true // [!code focus]
  },
  plugins: [
    Sonda() // [!code focus]
  ]
});
```

Now, every time you build your project, Sonda will generate a report with information about your bundles.

Sonda requires source maps to function correctly, but some other plugins may not support or generate them by default. If Sonda does not work as expected, check the documentation for the other plugins you are using to ensure source maps are enabled.

### Configure the plugin

The steps above will allow you to generate your first report. However, if the report does not contain the information you need, refer to the [Configuration](/configuration) page to explore additional options and learn how to enable them.

## Multiple environments

If your project uses [environments](https://rsbuild.rs/guide/advanced/environments), Sonda generates a single report that includes the assets of all environments.

To analyze only some of the environments, use the [`include`](/configuration#include) or [`exclude`](/configuration#exclude) option. For example, if the `node` environment is saved in the `dist/server` folder, you can exclude it like this:

```js
Sonda({
	exclude: [/^dist\/server\//]
});
```
