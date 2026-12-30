import {mkdirSync,copyFileSync} from 'node:fs';
mkdirSync('public/vendor',{recursive:true});copyFileSync('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs','public/vendor/maplibre-gl-worker.mjs');
