import { createCabinet } from './cabinet.js';
import { rules } from './rules.js';

export function mount(root) {
  return createCabinet(root, rules);
}
