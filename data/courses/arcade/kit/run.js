// Run one installed rule on standard input, e.g. node run.js 7
import { readFileSync } from 'node:fs';
import { rules } from './rules.js';

const number = Number(process.argv[2]);
const name = Object.keys(rules)[number - 1];
if (!name) {
  console.error('Choose a lesson from 1 to 30. Example: node run.js 7');
  process.exit(1);
}
const args = JSON.parse(readFileSync(0, 'utf8'));
console.log(JSON.stringify(rules[name](...args)));
