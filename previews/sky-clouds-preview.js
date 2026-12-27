// Dev-only sheet of every sculpted cloud. /sky-clouds-preview.html?light=golden&tone=storm&far=0.5&flip=1
import { CLOUD_FILES } from '../features/skyCloudFiles.mjs';
import { setCloudSky } from '../features/skyClouds.js';

const q = new URLSearchParams(location.search);
const light = q.get('light') || 'day';
const tone = q.get('tone') || 'fair';
const isNight = light === 'night' || light === 'twilight';
Object.assign(document.documentElement.dataset, { wxLight: light, wxTone: tone, wxNight: isNight ? '1' : '0' });
document.documentElement.classList.add('wx-instant');
setCloudSky({ light, tone, isNight });
document.body.innerHTML = Object.entries(CLOUD_FILES).flatMap(([family, sizes]) => sizes.map((_, i) => `<sky-cloud name="${family}-${i}" far="${q.get('far') || 0}"${q.get('flip') ? ' flipped' : ''}></sky-cloud>`)).join('');
