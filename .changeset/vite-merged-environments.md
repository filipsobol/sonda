---
"sonda": minor
---

BREAKING CHANGE: The Vite integration generates a single report for all Vite environments, instead of one report per environment. If building one of the environments fails, Sonda does not generate a report. To keep separate reports, see https://sonda.dev/bundlers/vite#multiple-environments.

BREAKING CHANGE: The `Sonda()` function from `sonda/vite` returns an array of plugins instead of a single plugin. Using `Sonda()` in the `plugins` array works as before, but the returned value can no longer be spread into another plugin object.
