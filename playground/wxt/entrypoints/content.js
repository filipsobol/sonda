import { getGreeting } from '../shared.js';

export default defineContentScript({
	matches: ['https://example.com/*'],
	main: () => console.log(getGreeting('content script'))
});
