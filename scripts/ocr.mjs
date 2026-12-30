import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {createWorker} from 'tesseract.js';
import english from '@tesseract.js-data/eng';
import portuguese from '@tesseract.js-data/por';

const {values, positionals} = parseArgs({
  options: {language: {type: 'string', short: 'l', default: 'por'}},
  allowPositionals: true
});
const language = new Map([['por', portuguese], ['eng', english]]).get(values.language);
if (positionals.length !== 1 || !language) {
  console.error('Uso: npm run ocr -- <imagem> [--language por|eng]');
  process.exit(2);
}

const image = resolve(positionals[0]);
if (!(await stat(image)).isFile()) throw new Error('O caminho do OCR deve apontar para um arquivo.');
const worker = await createWorker(language.code, 1, {
  langPath: language.langPath,
  gzip: language.gzip,
  cacheMethod: 'none'
});
try {
  const {data} = await worker.recognize(image);
  console.log(JSON.stringify({
    language: language.code,
    confidence: data.confidence,
    text: data.text.trim()
  }, null, 2));
} finally {
  await worker.terminate();
}
