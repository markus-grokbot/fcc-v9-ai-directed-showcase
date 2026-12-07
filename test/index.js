import { readdirSync } from 'node:fs';
for (const file of readdirSync(new URL('.', import.meta.url)).filter(name => name.endsWith('.test.js')).sort()) await import(`./${file}`);
