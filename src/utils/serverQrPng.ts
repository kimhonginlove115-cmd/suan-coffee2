import QRCode from 'qrcode';

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  const MOD = 65521;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]) % MOD;
    s2 = (s2 + s1) % MOD;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function writeUint32BE(arr: Uint8Array, offset: number, val: number): void {
  arr[offset] = (val >>> 24) & 0xff;
  arr[offset + 1] = (val >>> 16) & 0xff;
  arr[offset + 2] = (val >>> 8) & 0xff;
  arr[offset + 3] = val & 0xff;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  writeUint32BE(chunk, 0, data.length);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  writeUint32BE(chunk, 8 + data.length, crc);
  return chunk;
}

function buildStoredZlibStream(raw: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const numBlocks = Math.max(1, Math.ceil(raw.length / maxBlock));
  const totalLen = 2 + raw.length + numBlocks * 5 + 4;
  const out = new Uint8Array(totalLen);
  // Zlib header (CMF=0x78, FLG=0x01: (0x78*256 + 0x01) % 31 === 0)
  out[0] = 0x78;
  out[1] = 0x01;
  let pos = 2;
  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const remaining = raw.length - offset;
    const len = Math.min(maxBlock, remaining);
    const isFinal = b === numBlocks - 1 ? 1 : 0;
    out[pos++] = isFinal;
    out[pos++] = len & 0xff;
    out[pos++] = (len >>> 8) & 0xff;
    const nlen = (~len) & 0xffff;
    out[pos++] = nlen & 0xff;
    out[pos++] = (nlen >>> 8) & 0xff;
    if (len > 0) {
      out.set(raw.subarray(offset, offset + len), pos);
      pos += len;
      offset += len;
    }
  }
  writeUint32BE(out, pos, adler32(raw));
  return out;
}

export function generateQrPngBytes(
  text: string,
  options?: {
    scale?: number;
    margin?: number;
    fgRgb?: [number, number, number];
    bgRgb?: [number, number, number];
  }
): Uint8Array {
  const cleanText = String(text || '').trim();
  if (!cleanText) return new Uint8Array(0);

  const qr = QRCode.create(cleanText, { errorCorrectionLevel: 'M' });
  const modSize = qr.modules.size;
  const margin = options?.margin ?? 3;
  const scale = options?.scale ?? 8;
  const fg = options?.fgRgb ?? [13, 74, 62];
  const bg = options?.bgRgb ?? [255, 255, 255];

  const width = (modSize + margin * 2) * scale;
  const height = width;
  // 1-bit indexed PNG: 8 pixels per byte, ~20x smaller than 24-bit RGB
  const rowBytes = Math.ceil(width / 8);
  const stride = 1 + rowBytes;
  const raw = new Uint8Array(height * stride);

  for (let py = 0; py < height; py++) {
    const rowStart = py * stride;
    raw[rowStart] = 0; // PNG filter type 0 (None)
    const modY = Math.floor(py / scale) - margin;
    const yInRange = modY >= 0 && modY < modSize;
    if (!yInRange) continue; // background index 0 already zero-filled
    for (let px = 0; px < width; px++) {
      const modX = Math.floor(px / scale) - margin;
      if (modX >= 0 && modX < modSize && qr.modules.get(modY, modX)) {
        raw[rowStart + 1 + (px >>> 3)] |= 1 << (7 - (px & 7));
      }
    }
  }

  const ihdrData = new Uint8Array(13);
  writeUint32BE(ihdrData, 0, width);
  writeUint32BE(ihdrData, 4, height);
  ihdrData[8] = 1; // bit depth (1-bit)
  ihdrData[9] = 3; // indexed-color palette
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const plteData = new Uint8Array([bg[0], bg[1], bg[2], fg[0], fg[1], fg[2]]);
  const ihdr = makePngChunk('IHDR', ihdrData);
  const plte = makePngChunk('PLTE', plteData);
  const idat = makePngChunk('IDAT', buildStoredZlibStream(raw));
  const iend = makePngChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(
    PNG_SIGNATURE.length + ihdr.length + plte.length + idat.length + iend.length
  );
  let p = 0;
  png.set(PNG_SIGNATURE, p);
  p += PNG_SIGNATURE.length;
  png.set(ihdr, p);
  p += ihdr.length;
  png.set(plte, p);
  p += plte.length;
  png.set(idat, p);
  p += idat.length;
  png.set(iend, p);
  return png;
}

export function generateQrPngDataUri(
  text: string,
  options?: {
    scale?: number;
    margin?: number;
    fgRgb?: [number, number, number];
    bgRgb?: [number, number, number];
  }
): string {
  const png = generateQrPngBytes(text, options);
  if (png.length === 0) return '';
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < png.length; i += CHUNK) {
    bin += String.fromCharCode(...png.subarray(i, i + CHUNK));
  }
  return `data:image/png;base64,${btoa(bin)}`;
}
