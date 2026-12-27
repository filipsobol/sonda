---
"sonda": patch
---

Fix incorrect file paths in webpack, Rspack and Next.js reports when the `context` of the build is different from the current working directory, for example when running `next build ./apps/web`.
