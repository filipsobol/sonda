import { inner } from './inner.js';
import common from './common.cjs';

console.log(inner, common);

import('./lazy.js').then(({ lazy }) => lazy());
