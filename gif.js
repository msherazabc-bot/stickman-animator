/* Minimal GIF89a encoder — Copyright (c) 2026 Agi (Agi Agents). See LICENSE.
   Palette: 256-colour web-safe + greys. LZW with variable code size.
   Good for black-on-white stickman loops; not a general photo encoder. */
(function (global) {
  'use strict';
  function makePalette() {
    var p = [], i, r, g, b;
    for (r = 0; r < 6; r++) for (g = 0; g < 6; g++) for (b = 0; b < 6; b++)
      p.push([r * 51, g * 51, b * 51]);
    for (i = 0; i < 40; i++) { var v = Math.round(i * 255 / 39); p.push([v, v, v]); }
    return p.slice(0, 256);
  }
  var PALETTE = makePalette();
  function nearest(r, g, b) {
    // fast path for the common colours in this app
    if (r > 240 && g > 240 && b > 240) return 255; // white-ish -> last grey
    if (r < 20 && g < 20 && b < 20) return 0;
    // The palette is a regular RGB cube followed by a rounded grey ramp.
    // Compare only the closest cube colour and the two adjacent greys.
    var best = Math.round(r/51)*36 + Math.round(g/51)*6 + Math.round(b/51);
    var c = PALETTE[best], bd = (r-c[0])**2 + (g-c[1])**2 + (b-c[2])**2;
    var lo = 216 + Math.floor((r+g+b)*13/255);
    for (var i=lo; i<=Math.min(255,lo+1); i++) {
      var v=PALETTE[i][0], d=(r-v)**2+(g-v)**2+(b-v)**2;
      if(d<bd){bd=d;best=i;}
    }
    return best;
  }
  function lzwCompress(indices, minCodeSize) {
    // Robust literal-only LZW: emit each pixel as a literal code, with a
    // Clear code every 200 codes so the decoder's dictionary never grows
    // past the 9-bit code size. Slightly larger files, always valid —
    // a full dictionary encoder is easy to get wrong by one code-size step.
    var clear = 1 << minCodeSize, eoi = clear + 1;
    var codeSize = minCodeSize + 1, out = [], bitBuf = 0, bitCnt = 0, sinceClear = 0;
    function emit(code, size) {
      bitBuf |= code << bitCnt; bitCnt += size;
      while (bitCnt >= 8) { out.push(bitBuf & 255); bitBuf >>= 8; bitCnt -= 8; }
    }
    emit(clear, codeSize);
    for (var i = 0; i < indices.length; i++) {
      emit(indices[i], codeSize);
      if (++sinceClear >= 200) { emit(clear, codeSize); sinceClear = 0; }
    }
    emit(eoi, codeSize);
    if (bitCnt > 0) out.push(bitBuf & 255);
    return out;
  }
  function encodeFrame(width, height, rgba, delayCs) {
    var indices = new Uint8Array(width * height), i;
    for (i = 0; i < width * height; i++)
      indices[i] = nearest(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    var data = lzwCompress(indices, 8), out = [];
    out.push(0x2C, 0, 0, 0, 0, width & 255, width >> 8, height & 255, height >> 8, 0);
    out.push(8); // LZW min code size
    for (i = 0; i < data.length; i += 255) {
      var chunk = data.slice(i, i + 255);
      out.push(chunk.length); for (var j = 0; j < chunk.length; j++) out.push(chunk[j]);
    }
    out.push(0);
    return out;
  }
  function encodeGIF(width, height, frames) {
    // frames: [{rgba:Uint8ClampedArray, delayCs:number}]
    var bytes = [];
    function pushStr(s) { for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); }
    function push16(v) { bytes.push(v & 255, (v >> 8) & 255); }
    pushStr('GIF89a'); push16(width); push16(height);
    bytes.push(0xF7, 0, 0); // GCT, 256 colours, 8-bit
    for (var i = 0; i < 256; i++) { bytes.push(PALETTE[i][0], PALETTE[i][1], PALETTE[i][2]); }
    bytes.push(0x21, 0xFF, 11); pushStr('NETSCAPE2.0'); bytes.push(3, 1, 0, 0, 0); // loop forever
    frames.forEach(function (f) {
      bytes.push(0x21, 0xF9, 4, 0x08, f.delayCs & 255, (f.delayCs >> 8) & 255, 0, 0);
      var fr = encodeFrame(width, height, f.rgba, f.delayCs); for (var k = 0; k < fr.length; k++) bytes.push(fr[k]);
    });
    bytes.push(0x3B);
    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
  }
  global.GifEncoder = { encode: encodeGIF };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = { GifEncoder: (typeof window !== 'undefined' ? window.GifEncoder : globalThis.GifEncoder) };
