import {request} from './http.mjs';
import {searchCommonsImages, searchVideos} from './video-repositories.mjs';

const getJson = url => JSON.parse(request(url, {timeout: 12}));
const commons = animated => searchCommonsImages(animated ? 'earth rotation' : 'ocean', {animated, json: getJson});
const checks = [
  ['Wikimedia Commons fotos', () => commons(false).length],
  ['Wikimedia Commons GIF', () => commons(true).length],
  ['Wikimedia Commons vídeo', () => searchVideos('commons', 'ocean', {json: getJson}).length],
  ['Coverr vídeo', () => searchVideos('coverr', 'ocean').length],
  ['NASA vídeo', () => searchVideos('nasa', 'ocean', {json: getJson}).length],
  ['Openverse imagens', () => {
    const response = getJson('https://api.openverse.org/v1/images/?q=ocean&license=cc0,pdm&page_size=2');
    if (!Array.isArray(response.results)) throw new Error('API retornou um formato inesperado');
    return response.results.length;
  }],
  ['Poly Haven modelos', () => Object.keys(getJson('https://api.polyhaven.com/assets?t=models')).length],
  ['ambientCG acervo', () => getJson('https://ambientcg.com/api/v2/full_json?limit=2').foundAssets.length],
  ['Mixkit overlays', () => request('https://mixkit.co/free-stock-video/overlay/', {timeout: 12}).length > 0],
];

for (const [provider, check] of checks) {
  try {
    console.log(JSON.stringify({provider, status:'respondeu', result:check()}));
  } catch (error) {
    console.log(JSON.stringify({provider, status:'falhou', reason:error.message.trim()}));
    process.exitCode = 1;
  }
}
