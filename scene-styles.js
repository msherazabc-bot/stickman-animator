'use strict';

$('sceneStyle').onchange = event => {
  const style = event.target.value;
  if (playing) stop();
  pushUndo();
  if (style === 'original') delete project.sceneStyle;
  else project.sceneStyle = style;
  renderAll();
};

// Keep the stage buffer when the timeline asks for small thumbnails in between edits.
const styleBuffers = new Map();
function styleBuffer(width, height, small) {
  let canvas = styleBuffers.get(small);
  if (!canvas) {
    canvas = document.createElement('canvas');
    styleBuffers.set(small, canvas);
  }
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas;
}

function whiteboardFrame(context, width, height) {
  const frame = context.getImageData(0, 0, width, height);
  const pixels = frame.data;
  // Read the unmodified neighbours by scanning from bottom right to top left.
  const stride = width * 4;
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * stride + x * 4;
      const left = x ? i - 4 : i;
      const above = y ? i - stride : i;
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      const luminance = (r * 54 + g * 183 + b * 19) / 256;
      const edge = Math.max(
        Math.abs(r - pixels[left]) + Math.abs(g - pixels[left + 1]) + Math.abs(b - pixels[left + 2]),
        Math.abs(r - pixels[above]) + Math.abs(g - pixels[above + 1]) + Math.abs(b - pixels[above + 2])
      );
      // The existing dark stroke already defines a boundary. Adding another
      // pixel outside it can close the counters in small caption letters.
      const neighbourInk = Math.min(pixels[left] + pixels[left + 1] + pixels[left + 2],
        pixels[above] + pixels[above + 1] + pixels[above + 2]);
      const outline = Math.min(1, edge / 180) * Math.min(1, Math.max(0, (neighbourInk - 220) / 160));
      const darkInk = Math.min(1, Math.max(0, (85 - luminance) / 42));
      const hatch = luminance < 178 && (x + y) % 7 === 0 ? .16 : 0;
      const ink = Math.max(outline, darkInk, hatch);
      pixels[i] = 251 - 221 * ink;
      pixels[i + 1] = 250 - 210 * ink;
      pixels[i + 2] = 244 - 201 * ink;
    }
  }
  context.putImageData(frame, 0, 0);
}

// Map the reduced pixel grid to a shared palette. Build the colour lookup once.
const pixelPalette = [
  0x191625,0x30283f,0x4d4057,0x71657c,0xa299a6,0xd8cfc5,0xfff6db,0xffffff,
  0x583342,0x924258,0xc34f68,0xe98083,0xffb4a2,0x773c2b,0xa95539,0xd97642,
  0xf49a54,0xf5b88a,0xffdcab,0xf6ca59,0x9f783e,0x63583d,0x405d48,0x508369,
  0x76ad78,0xb8d99c,0x255963,0x368897,0x73bfc6,0xc7e5df,0x323957,0x49678b,
  0x719acf,0xa8c8e4,0x664b85,0x9267a2,0xc09ac3
];
let pixelColours;
function buildPixelColours() {
  const colours = new Uint32Array(32768);
  for (let key = 0; key < colours.length; key++) {
    const r = ((key >> 10) << 3) + 4, g = (((key >> 5) & 31) << 3) + 4, b = ((key & 31) << 3) + 4;
    let best = Infinity;
    for (const rgb of pixelPalette) {
      const dr = r - (rgb >> 16), dg = g - ((rgb >> 8) & 255), db = b - (rgb & 255);
      const distance = 2 * dr * dr + 3 * dg * dg + db * db;
      if (distance < best) { best = distance; colours[key] = rgb; }
    }
  }
  return colours;
}
function pixelFrame(context, width, height) {
  pixelColours ??= buildPixelColours();
  const frame = context.getImageData(0, 0, width, height);
  const pixels = frame.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const key = ((pixels[i] >> 3) << 10) | ((pixels[i + 1] >> 3) << 5) | (pixels[i + 2] >> 3);
    const rgb = pixelColours[key];
    pixels[i] = rgb >> 16;
    pixels[i + 1] = (rgb >> 8) & 255;
    pixels[i + 2] = rgb & 255;
  }
  context.putImageData(frame, 0, 0);
}

function retroFrame(context, width, height) {
  const frame = context.getImageData(0, 0, width, height);
  const pixels = frame.data;
  for (let y = 0; y < height; y++) {
    const vertical = (2 * y + 1) / height - 1;
    const scan = y % 4 === 3 ? .90 : 1;
    let previousRed = pixels[y * width * 4];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const horizontal = (2 * x + 1) / width - 1;
      const light = scan * (1 - .14 * (horizontal * horizontal + vertical * vertical));
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      const nextBlue = x + 1 < width ? pixels[i + 6] : b;
      pixels[i] = 21 + (.64 * r + .24 * previousRed + .06 * g) * light;
      pixels[i + 1] = 13 + (.89 * g + .07 * r) * light;
      pixels[i + 2] = 27 + (.63 * b + .18 * nextBlue + .06 * g) * light;
      previousRed = r;
    }
  }
  context.putImageData(frame, 0, 0);
}

function blueprintFrame(context, width, height, scale) {
  const frame = context.getImageData(0, 0, width, height);
  const p = frame.data;
  const grid = Math.max(4, Math.round(20 * scale));
  // Work backwards so the neighbours used for contour detection are still original colours.
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = (y * width + x) * 4, left = x ? i - 4 : i, above = y ? i - width * 4 : i;
      const r = p[i], g = p[i + 1], b = p[i + 2];
      const light = (54*r + 183*g + 19*b) / 256;
      const edge = Math.max(Math.abs(r-p[left]) + Math.abs(g-p[left+1]) + Math.abs(b-p[left+2]),
        Math.abs(r-p[above]) + Math.abs(g-p[above+1]) + Math.abs(b-p[above+2]));
      const ruling = x % (grid*5) === 0 || y % (grid*5) === 0 ? .16 :
        x % grid === 0 || y % grid === 0 ? .08 : 0;
      const ink = Math.max(.18 * (1 - light/255) + ruling, Math.min(.95, (130-light)/95),
        Math.min(.65, edge/320) * Math.min(1, (255-light)/135));
      p[i] = 16 + 210*ink;
      p[i+1] = 48 + 199*ink;
      p[i+2] = 83 + 172*ink;
    }
  }
  context.putImageData(frame, 0, 0);
}

function newsprintFrame(context, width, height, scale) {
  const frame = context.getImageData(0, 0, width, height);
  const p = frame.data;
  const period = Math.max(2, Math.round(6 * scale));
  // Stagger the screen on alternate rows. At thumbnail sizes favour solid tones
  // so the fine dots don't compete with faces or letters.
  const screenContrast = Math.min(1, scale * 2);
  for (let y = 0; y < height; y++) {
    const shift = Math.floor(y / period) % 2 ? period/2 : 0;
    const dy = ((y + .5) % period) / period - .5;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const tone = 1 - (54*p[i] + 183*p[i+1] + 19*p[i+2]) / (255*256);
      const dx = ((x + .5 + shift) % period) / period - .5;
      const threshold = Math.min(1, (dx*dx + dy*dy) * 3);
      const dot = Math.max(0, Math.min(1, (tone-threshold)*period + .5));
      const dotWeight = Math.max(0, Math.min(.72, 4*tone, 3*(.84-tone)));
      const ink = tone + (dot-tone) * screenContrast * dotWeight;
      p[i] = 249 - 220*ink;
      p[i+1] = 239 - 211*ink;
      p[i+2] = 215 - 185*ink;
    }
  }
  context.putImageData(frame, 0, 0);
}

const sceneStyleFilters = {whiteboard:whiteboardFrame, pixel:pixelFrame, retro:retroFrame,
  blueprint:blueprintFrame, newsprint:newsprintFrame};

function drawStyledScene(target, width, height, position, opts, style) {
  const logicalWidth = opts.source?.width ?? stageW;
  const logicalHeight = opts.source?.height ?? stageH;
  const scale = Math.min(width / logicalWidth, height / logicalHeight, style === 'pixel' ? .34 : 1);
  const buffer = styleBuffer(Math.max(1, Math.round(logicalWidth * scale)),
    Math.max(1, Math.round(logicalHeight * scale)), Math.max(width, height) < 150);
  const context = buffer.getContext('2d', {willReadFrequently:true});
  drawSceneArtwork(context, buffer.width, buffer.height, position, {...opts, separateHandles:true});
  sceneStyleFilters[style](context, buffer.width, buffer.height, scale);
  target.save();
  target.clearRect(0, 0, width, height);
  target.imageSmoothingEnabled = style !== 'pixel';
  target.drawImage(buffer, 0, 0, width, height);
  // Keep joint handles and motion paths at editor resolution with their usual colours.
  const frame = Math.floor(position + 1e-8);
  if (opts.handles && layers.fig && !shotAt(frame)?.cutaway && actorOnStage(curFig(), frame)) {
    target.scale(width / logicalWidth, height / logicalHeight);
    const cam = cameraAt(frame);
    target.translate(logicalWidth / 2, logicalHeight / 2);
    target.scale(cam.camZoom, cam.camZoom);
    target.translate(-logicalWidth / 2 - cam.camX, -logicalHeight / 2 - cam.camY);
    drawMotionPath(target, curFig(), frame);
    drawHandles(target, editorJoints(curFig(), frame), 1);
  }
  target.restore();
}
