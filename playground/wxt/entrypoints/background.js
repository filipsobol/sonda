import { getGreeting } from '../shared.js';

export default defineBackground(() => console.log(getGreeting('background script')));
