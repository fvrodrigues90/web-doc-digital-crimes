import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import {createRequire} from 'node:module';

const {default:motionCanvas} = createRequire(import.meta.url)('@motion-canvas/vite-plugin') as typeof import('@motion-canvas/vite-plugin');

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: local("./"),
  publicDir: false,
  cacheDir: local("../.cache/motion-canvas/vite"),
  server: {host: '127.0.0.1', fs: {allow: [local('../')]}},
  esbuild: {jsx: 'automatic', jsxImportSource: '@motion-canvas/2d/lib'},
  plugins: [...motionCanvas({
    project: local('./project.ts').replaceAll('\\', '/'),
    output: process.env.LP_MOTION_OUTPUT || local('../.cache/motion-canvas/output'),
  })],
});

