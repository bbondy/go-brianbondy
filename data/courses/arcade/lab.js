import { createCabinet } from './cabinet.js';
import { rules } from './rules.js';
import { installReplay } from './video.js';

export function mount(root) {
  const closeGame = createCabinet(root, rules);
  const closeReplay = installReplay(root, rules);
  return () => {
    closeReplay();
    closeGame();
  };
}
