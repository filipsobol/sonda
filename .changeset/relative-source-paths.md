---
"sonda": patch
---

Fix incorrect file paths in Rspack reports when `output.devtoolModuleFilenameTemplate` is set to `[relative-resource-path]`, which is the default in Rsbuild.
