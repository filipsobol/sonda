import data from './data.json' with { type: 'json' };

console.log(data);

import('./lazy.js', { with: { type: 'custom' } }).then(({ lazy }) => lazy());
