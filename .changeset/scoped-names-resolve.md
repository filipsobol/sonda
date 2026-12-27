---
"sonda": patch
---

Fix incorrect file paths in webpack, Rspack and Next.js server reports when the package name or `output.uniqueName` is scoped (for example, `@scope/name`), or when the library name is an array or object. Also fix a build error when `output.devtoolNamespace` contains characters such as `(`.
