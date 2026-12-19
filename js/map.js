// Draws the war map: the world map in gray, tinted by whoever holds each region.
const MAP = { w: 1780, h: 1115 };
const mapLayers = (async () => {
  const pixels = async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: MAP.w, height: MAP.h });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, MAP.w, MAP.h).data;
  };
  // regions.png holds each pixel's region number (red) and border line (green).
  const [art, ids] = await Promise.all([pixels('assets/map.webp'), pixels('assets/regions.png')]);
  return { art, ids };
})();
const OPEN = [225, 215, 190];
const LINES = [null, [14, 12, 14], [255, 250, 235], [250, 244, 226]];   // border edge, border, coast

async function drawMap(canvas, holders, selected) {
  const { art, ids } = await mapLayers, g = canvas.getContext('2d'), out = g.createImageData(MAP.w, MAP.h), px = out.data;
  const tint = {};
  for (const s of SPOTS) if (s.id) {
    tint[s.id] = (TEAMS[holders[s.key]]?.rgb || OPEN).map(v => v * (s.shade || 1) * (s.key === selected ? 1.35 : 1) * 0.528);
  }
  for (let i = 0; i < px.length; i += 4) {
    const id = Math.round(ids[i] / 20), line = LINES[Math.round(ids[i + 1] / 80)];
    const lum = 0.3 * art[i] + 0.59 * art[i + 1] + 0.11 * art[i + 2];
    const k = Math.min(235, Math.max(40, (lum - 95) * 0.75 + 128)) / 128;
    for (let n = 0; n < 3; n++) {
      px[i + n] = line ? line[n]
        : id ? tint[id][n] * k + (art[i + n] * 0.3 + lum * 0.7) * 0.4
        : (art[i + n] * 0.35 + lum * 0.65) * 0.42 + [4, 10, 20][n];
    }
    px[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
}

// A region's glow: light spilling out from its outline, and a faint tint inside. Half size, as it's soft anyway.
const glows = {};
async function glowOf(spot) {
  const { ids } = await mapLayers;
  if (glows[spot.key]) return glows[spot.key];
  const size = { width: MAP.w / 2, height: Math.ceil(MAP.h / 2) };
  const mask = Object.assign(document.createElement('canvas'), size), m = mask.getContext('2d'), shape = m.createImageData(size.width, size.height);
  for (let y = 0, i = 0; y < size.height; y++) for (let x = 0; x < size.width; x++, i += 4) {
    if (Math.round(ids[(y * 2 * MAP.w + x * 2) * 4] / 20) === spot.id) shape.data.set([255, 236, 170, 255], i);
  }
  m.putImageData(shape, 0, 0);
  const glow = Object.assign(document.createElement('canvas'), size), g = glow.getContext('2d');
  g.shadowColor = 'rgb(255, 226, 140)';
  for (const blur of [4, 14]) { g.shadowBlur = blur; g.drawImage(mask, 0, 0); }
  g.shadowBlur = 0; g.shadowColor = 'transparent';
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.94;
  g.drawImage(mask, 0, 0);
  return glows[spot.key] = glow;
}

async function spotAt(canvas, event) {
  const { ids } = await mapLayers, box = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - box.left) / box.width * MAP.w), y = Math.floor((event.clientY - box.top) / box.height * MAP.h);
  const id = Math.round(ids[(y * MAP.w + x) * 4] / 20);
  return id ? SPOTS.find(s => s.id === id) : undefined;
}
