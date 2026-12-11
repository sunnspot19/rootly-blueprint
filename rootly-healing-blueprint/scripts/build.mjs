import { build } from 'esbuild';
await build({ entryPoints: ['src/app.mjs'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'site/app.js', loader: { '.json': 'json' } });
console.log('built');
