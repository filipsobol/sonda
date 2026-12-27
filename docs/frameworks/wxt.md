---
outline: deep
---

# Visualizing WXT bundles with Sonda

To analyze and visualize your WXT extension, you need to install the Sonda npm package and add the Sonda module to your WXT configuration.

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

### Add the module and enable source maps

Next, register the Sonda module and enable source maps in the `wxt.config.ts` file:

```ts{4,7}
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['sonda/wxt'], // [!code focus]
  vite: () => ({
    build: {
      sourcemap: true // [!code focus]
    }
  })
});
```

Now, every time you run `wxt build`, Sonda will generate a single report with information about all entrypoints of your extension, such as the background script, content scripts, and the popup.

Sonda requires source maps to function correctly, but some other plugins may not support or generate them by default. If Sonda does not work as expected, check the documentation for the other plugins you are using to ensure source maps are enabled.

::: warning ⚠️ CSS files
Currently, Sonda reports for WXT do not include CSS files, as Vite, which WXT uses internally, does not generate source maps for them. For more information, see this [GitHub issue](https://github.com/vitejs/vite/issues/2830).
:::

::: warning ⚠️ Source maps in published extensions
WXT includes source maps in the output of the extension. If you don't want to publish them, enable source maps only when you analyze the extension.
:::

### Configure the module

The steps above will allow you to generate your first report. However, if the report does not contain the information you need, refer to the [Configuration](/configuration) page to explore additional options and learn how to enable them.

To change the options, use the `sonda` key in the `wxt.config.ts` file:

```ts{3-5}
export default defineConfig({
  modules: ['sonda/wxt'],
  sonda: { // [!code focus]
    gzip: true // [!code focus]
  } // [!code focus]
});
```
