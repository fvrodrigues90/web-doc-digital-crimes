import {copyFileSync, mkdirSync, existsSync} from 'node:fs';
const from='node_modules/gsap/dist/gsap.min.js';
const target='hyperframes/assets/gsap.min.js';
if (!existsSync(from)) { console.error('Run npm install first.'); process.exit(1); }
mkdirSync('hyperframes/assets',{recursive:true});
copyFileSync(from,target);
console.log(`Copied ${from} -> ${target}`);
