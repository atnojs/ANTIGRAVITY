// Audio de verdad en el navegador: se decodifica con Web Audio y se vuelve a
// codificar en MP3, WAV, AIFF, FLAC (todo en JS) u OGG, M4A y AAC (WebCodecs).

export const AUDIO_OUTPUTS = [
  { id: 'mp3', label: 'MP3', note: 'Con pérdida · ocupa poco' },
  { id: 'wav', label: 'WAV', note: 'Sin pérdida · PCM 16 bits' },
  { id: 'aiff', label: 'AIFF', note: 'Sin pérdida · PCM 16 bits' },
  { id: 'flac', label: 'FLAC', note: 'Sin pérdida · comprimido' },
  { id: 'ogg', label: 'OGG', note: 'Opus · con pérdida' },
  { id: 'm4a', label: 'M4A', note: 'AAC · con pérdida' },
  { id: 'aac', label: 'AAC', note: 'AAC suelto (ADTS)' },
];

export const AUDIO_ACCEPT = 'audio/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.aac,.flac,.aif,.aiff';

/** Lo que se puede soltar para sacar audio: audios y vídeos. */
export const MEDIA_ACCEPT = 'audio/*,video/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.aac,.flac,.aif,.aiff,.mov,.mp4,.m4v,.mkv,.webm,.avi,.wmv,.flv,.3gp,.mts,.m2ts';

/** Frecuencias que admite el codificador MP3. */
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

/** Frecuencias que admite AAC. */
const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];

/** Códigos de frecuencia de FLAC (0 = la que diga STREAMINFO). */
const FLAC_RATES = { 88200: 1, 176400: 2, 192000: 3, 8000: 4, 16000: 5, 22050: 6, 24000: 7, 32000: 8, 44100: 9, 48000: 10, 96000: 11 };

const AUDIO_EXT = /\.(mp3|mp2|wav|wave|ogg|oga|opus|m4a|m4b|aac|flac|aif|aiff|weba|mka)$/i;
const VIDEO_EXT = /\.(mov|qt|mp4|m4v|mkv|webm|avi|wmv|flv|mpg|mpeg|3gp|3g2|ogv|mts|m2ts|vob)$/i;

/** Qué es el archivo: «audio», «video» o nada (los vídeos valen para sacarles el audio). */
export function mediaKind(file) {
  const type = String(file?.type || '').toLowerCase();
  const name = String(file?.name || '');
  if (type.startsWith('audio/')) return 'audio';
  if (type.startsWith('video/')) return 'video';
  if (AUDIO_EXT.test(name)) return 'audio';
  if (VIDEO_EXT.test(name)) return 'video';
  return null;
}

/** ¿Es un archivo de audio? */
export function isAudioFile(file) {
  return mediaKind(file) === 'audio';
}

/* ── decodificar ─────────────────────────────────────────────────── */

function AudioCtor() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) throw new Error('Este navegador no puede procesar audio.');
  return Ctor;
}

/** Frecuencia de muestreo del propio archivo (WAV, MP3 y FLAC). */
function probeRate(view) {
  const size = view.byteLength;
  if (size < 16) return 0;

  // WAV: bloques RIFF hasta «fmt ».
  if (view.getUint8(0) === 0x52 && view.getUint8(1) === 0x49 && view.getUint8(2) === 0x46 && view.getUint8(3) === 0x46) {
    let p = 12;
    while (p + 16 <= size) {
      const id = String.fromCharCode(view.getUint8(p), view.getUint8(p + 1), view.getUint8(p + 2), view.getUint8(p + 3));
      const len = view.getUint32(p + 4, true);
      if (id === 'fmt ') {
        const rate = view.getUint32(p + 12, true);
        return rate >= 3000 && rate <= 384000 ? rate : 0;
      }
      if (id === 'data') break;
      p += 8 + len + (len % 2);
    }
  }

  // FLAC: STREAMINFO, 20 bits de frecuencia a partir del byte 10 del bloque.
  if (view.getUint8(0) === 0x66 && view.getUint8(1) === 0x4c && view.getUint8(2) === 0x61 && view.getUint8(3) === 0x43) {
    const rate = (view.getUint8(18) << 12) | (view.getUint8(19) << 4) | (view.getUint8(20) >> 4);
    return rate >= 3000 && rate <= 384000 ? rate : 0;
  }

  // MP3: primera trama con cabecera válida (saltando la etiqueta ID3).
  let p = 0;
  if (size > 10 && view.getUint8(0) === 0x49 && view.getUint8(1) === 0x44 && view.getUint8(2) === 0x33) {
    const tag = ((view.getUint8(6) & 0x7f) << 21) | ((view.getUint8(7) & 0x7f) << 14) | ((view.getUint8(8) & 0x7f) << 7) | (view.getUint8(9) & 0x7f);
    p = 10 + tag;
  }
  const tables = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  for (; p + 4 <= size; p++) {
    if (view.getUint8(p) !== 0xff) continue;
    const b1 = view.getUint8(p + 1);
    if ((b1 & 0xe0) !== 0xe0) continue;
    const version = (b1 >> 3) & 3; // 0 = MPEG 2.5, 2 = MPEG 2, 3 = MPEG 1
    const layer = (b1 >> 1) & 3; // 0 = reservado
    if (version === 1 || layer === 0) continue;
    const index = (view.getUint8(p + 2) >> 2) & 3;
    if (index === 3) continue;
    return tables[version][index];
  }
  return 0;
}

/**
 * Decodifica un archivo a un AudioBuffer. Si se conoce la frecuencia del propio
 * archivo se pide un contexto a esa frecuencia para no remuestrear de entrada.
 */
export async function decodeAudio(file) {
  const Ctor = AudioCtor();
  const bytes = await file.arrayBuffer();
  let rate = 0;
  try {
    rate = probeRate(new DataView(bytes)) || 0;
  } catch {
    rate = 0;
  }

  let ctx = null;
  try {
    if (rate) {
      try {
        ctx = new Ctor({ sampleRate: rate });
      } catch {
        ctx = null;
      }
    }
    if (!ctx) ctx = new Ctor();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        /* sin permiso de reproducción: se decodifica igual */
      }
    }
    const buffer = await ctx.decodeAudioData(bytes.slice(0));
    if (!buffer || !buffer.length) throw new Error('El archivo no contiene audio.');
    return buffer;
  } catch (err) {
    if (err && (err.name === 'EncodingError' || err.name === 'NotSupportedError')) {
      throw new Error('El navegador no puede leer el audio de este archivo. Si es un vídeo, prueba a convertirlo a MP4 (H.264) o usa la app de escritorio.');
    }
    throw err;
  } finally {
    // El contexto se cierra siempre: Chrome solo deja unos pocos abiertos a la vez
    // y el AudioBuffer sigue siendo válido después de cerrarlo.
    if (ctx) {
      try {
        await ctx.close();
      } catch {
        /* nada */
      }
    }
  }
}

/* ── analizar (para la ficha y el dibujo) ────────────────────────── */

function peaksOf(buffer, columns) {
  const data = buffer.getChannelData(0);
  const block = Math.max(1, Math.floor(buffer.length / columns));
  const out = [];
  for (let c = 0; c < columns; c++) {
    const start = c * block;
    const end = Math.min(buffer.length, start + block);
    let max = 0;
    for (let i = start; i < end; i++) {
      const v = data[i] < 0 ? -data[i] : data[i];
      if (v > max) max = v;
    }
    out.push(max);
  }
  return out;
}

/** A partir de aquí no se dibuja la onda: decodificar el archivo entero pesa. */
const ANALYZE_LIMIT = 100 * 1024 * 1024;

/** Duración, frecuencia, canales, picos del dibujo y volumen máximo. */
export async function analyzeAudio(file, columns = 150) {
  if ((file?.size || 0) > ANALYZE_LIMIT) return { skipped: true };
  const buffer = await decodeAudio(file);
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const v = data[i] < 0 ? -data[i] : data[i];
      if (v > peak) peak = v;
    }
  }
  return {
    duration: buffer.duration,
    sampleRate: buffer.sampleRate,
    channels: buffer.numberOfChannels,
    peaks: peaksOf(buffer, columns),
    peak,
  };
}

/* ── preparar las muestras ───────────────────────────────────────── */

async function resampleBuffer(buffer, rate) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const frames = Math.max(1, Math.ceil(buffer.duration * rate));
  const ctx = new Offline(buffer.numberOfChannels, frames, rate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start(0);
  return ctx.startRendering();
}

const clamp16 = (v) => (v < -1 ? -32768 : v > 1 ? 32767 : Math.round(v * 32767));

/** Volumen que hay que aplicar para normalizar (0 = sin tocar). */
function gainFor(sources, frames, normalize) {
  if (!normalize) return 1;
  let peak = 0;
  for (const data of sources) {
    for (let i = 0; i < frames; i++) {
      const v = data[i] < 0 ? -data[i] : data[i];
      if (v > peak) peak = v;
    }
  }
  return peak > 0 ? Math.min(20, 0.98 / peak) : 1;
}

/** Mezcla a 1 o 2 canales en enteros de 16 bits (para WAV, AIFF, FLAC y MP3). */
function prepareChannels(buffer, channels, normalize) {
  const frames = buffer.length;
  const sources = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) sources.push(buffer.getChannelData(c));
  const gain = gainFor(sources, frames, normalize);

  const left = new Int16Array(frames);
  const right = channels > 1 ? new Int16Array(frames) : null;
  const mono = sources.length === 1;
  for (let i = 0; i < frames; i++) {
    const a = sources[0][i];
    const b = mono ? a : sources[1][i];
    left[i] = clamp16((channels === 1 && !mono ? (a + b) / 2 : a) * gain);
    if (right) right[i] = clamp16((mono ? a : b) * gain);
  }
  return { left, right };
}

/** Mezcla a 1 o 2 canales en coma flotante (para Opus y AAC). */
function prepareFloat(buffer, channels, normalize) {
  const frames = buffer.length;
  const sources = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) sources.push(buffer.getChannelData(c));
  const gain = gainFor(sources, frames, normalize);

  const left = new Float32Array(frames);
  const right = channels > 1 ? new Float32Array(frames) : null;
  const mono = sources.length === 1;
  for (let i = 0; i < frames; i++) {
    const a = sources[0][i];
    const b = mono ? a : sources[1][i];
    left[i] = Math.max(-1, Math.min(1, (channels === 1 && !mono ? (a + b) / 2 : a) * gain));
    if (right) right[i] = Math.max(-1, Math.min(1, (mono ? a : b) * gain));
  }
  return { left, right };
}

/* ── WAV ─────────────────────────────────────────────────────────── */

/** WAV PCM 16 bits entrelazado, con cabecera RIFF estándar. */
function encodeWav({ left, right }, sampleRate) {
  const channels = right ? 2 : 1;
  const frames = left.length;
  const bytes = 44 + frames * channels * 2;
  const view = new DataView(new ArrayBuffer(bytes));
  const str = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  str(0, 'RIFF');
  view.setUint32(4, bytes - 8, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true); // bytes por segundo
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, frames * channels * 2, true);

  let offset = 44;
  for (let i = 0; i < frames; i++) {
    view.setInt16(offset, left[i], true);
    offset += 2;
    if (right) {
      view.setInt16(offset, right[i], true);
      offset += 2;
    }
  }
  return new Blob([view], { type: 'audio/wav' });
}

/* ── AIFF ────────────────────────────────────────────────────────── */

/** Número en coma flotante de 80 bits (el que usa AIFF para la frecuencia). */
function extended80(value) {
  const out = new Uint8Array(10);
  if (!value) return out;
  const exponent = Math.floor(Math.log2(value));
  const mantissa = BigInt(Math.round(value * 2 ** (63 - exponent)));
  const view = new DataView(out.buffer);
  view.setUint16(0, exponent + 16383);
  view.setBigUint64(2, mantissa);
  return out;
}

/** AIFF PCM 16 bits (big endian), con bloques FORM, COMM y SSND. */
function encodeAiff({ left, right }, sampleRate) {
  const channels = right ? 2 : 1;
  const frames = left.length;
  const dataBytes = frames * channels * 2;
  const out = new Uint8Array(12 + 8 + 18 + 8 + 8 + dataBytes);
  const view = new DataView(out.buffer);
  const text = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };

  text(0, 'FORM');
  view.setUint32(4, out.length - 8);
  text(8, 'AIFF');

  text(12, 'COMM');
  view.setUint32(16, 18);
  view.setUint16(20, channels);
  view.setUint32(22, frames);
  view.setUint16(26, 16);
  out.set(extended80(sampleRate), 28);

  text(38, 'SSND');
  view.setUint32(42, dataBytes + 8);
  view.setUint32(46, 0); // desplazamiento
  view.setUint32(50, 0); // tamaño de bloque

  let offset = 54;
  for (let i = 0; i < frames; i++) {
    view.setInt16(offset, left[i]);
    offset += 2;
    if (right) {
      view.setInt16(offset, right[i]);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/aiff' });
}

/* ── FLAC ────────────────────────────────────────────────────────── */

const CRC8_TABLE = (() => {
  const table = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
    table[i] = crc;
  }
  return table;
})();

const CRC16_TABLE = (() => {
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x8005) & 0xffff : (crc << 1) & 0xffff;
    table[i] = crc;
  }
  return table;
})();

const crc8 = (bytes) => bytes.reduce((crc, byte) => CRC8_TABLE[(crc ^ byte) & 0xff], 0);
const crc16 = (bytes) => bytes.reduce((crc, byte) => ((crc << 8) ^ CRC16_TABLE[((crc >> 8) ^ byte) & 0xff]) & 0xffff, 0);

/** Escritor de bits con el orden de FLAC (primero el bit más alto). */
class BitWriter {
  constructor() {
    this.bytes = [];
    this.current = 0;
    this.count = 0;
  }

  write(value, bits) {
    for (let i = bits - 1; i >= 0; i--) {
      this.current = (this.current << 1) | ((value >>> i) & 1);
      if (++this.count === 8) {
        this.bytes.push(this.current);
        this.current = 0;
        this.count = 0;
      }
    }
  }

  writeSigned(value, bits) {
    this.write(value < 0 ? value + 2 ** bits : value, bits);
  }

  unary(zeros) {
    while (zeros-- > 0) this.write(0, 1);
    this.write(1, 1);
  }

  finish() {
    if (this.count) this.write(0, 8 - this.count);
    return Uint8Array.from(this.bytes);
  }
}

const zigzag = (value) => (value << 1) ^ (value >> 31);

/** Número de trama en UTF-8 (como pide FLAC). */
function utf8Number(value) {
  if (value < 0x80) return [value];
  if (value < 0x800) return [0xc0 | (value >> 6), 0x80 | (value & 0x3f)];
  if (value < 0x10000) return [0xe0 | (value >> 12), 0x80 | ((value >> 6) & 0x3f), 0x80 | (value & 0x3f)];
  if (value < 0x200000) return [0xf0 | (value >> 18), 0x80 | ((value >> 12) & 0x3f), 0x80 | ((value >> 6) & 0x3f), 0x80 | (value & 0x3f)];
  return [0xf8 | (value >> 24), 0x80 | ((value >> 18) & 0x3f), 0x80 | ((value >> 12) & 0x3f), 0x80 | ((value >> 6) & 0x3f), 0x80 | (value & 0x3f)];
}

/** Residuos de un predictor fijo (órdenes 0 a 4). */
function fixedResiduals(samples, order, count) {
  const out = new Int32Array(count - order);
  for (let i = order; i < count; i++) {
    let value;
    if (order === 0) value = samples[i];
    else if (order === 1) value = samples[i] - samples[i - 1];
    else if (order === 2) value = samples[i] - 2 * samples[i - 1] + samples[i - 2];
    else if (order === 3) value = samples[i] - 3 * samples[i - 1] + 3 * samples[i - 2] - samples[i - 3];
    else value = samples[i] - 4 * samples[i - 1] + 6 * samples[i - 2] - 4 * samples[i - 3] + samples[i - 4];
    out[i - order] = value;
  }
  return out;
}

/** Escribe un subframe de predictor fijo con código Rice (una partición). */
function writeFixedSubframe(writer, samples, count) {
  let bestOrder = 0;
  let bestResiduals = fixedResiduals(samples, 0, count);
  let bestCost = 0;
  for (const r of bestResiduals) bestCost += Math.abs(r);

  for (let order = 1; order <= 4 && order < count; order++) {
    const residuals = fixedResiduals(samples, order, count);
    let cost = 0;
    for (const r of residuals) cost += Math.abs(r);
    if (cost < bestCost) {
      bestCost = cost;
      bestOrder = order;
      bestResiduals = residuals;
    }
  }

  // Tamaño de subframe (1 bit 0 + 6 bits tipo + 1 bit de bits desperdiciados).
  writer.write(0, 1);
  writer.write(0b001000 | bestOrder, 6);
  writer.write(0, 1);

  for (let i = 0; i < bestOrder; i++) writer.writeSigned(samples[i], 16);

  const total = bestResiduals.length;
  let bestK = 0;
  if (total) {
    let sum = 0;
    for (const r of bestResiduals) sum += zigzag(r) >>> 1;
    const guess = Math.floor(Math.log2(Math.max(1, sum / total)) + 0.5);
    bestK = Math.max(0, Math.min(14, guess));
    let bestBits = Infinity;
    for (let k = Math.max(0, bestK - 1); k <= Math.min(14, bestK + 1); k++) {
      let bits = 0;
      for (const r of bestResiduals) bits += (zigzag(r) >>> k) + 1 + k;
      if (bits < bestBits) {
        bestBits = bits;
        bestK = k;
      }
    }
  }

  writer.write(0, 2); // método de residuos: Rice con parámetros de 4 bits
  writer.write(0, 4); // una sola partición
  writer.write(bestK, 4);
  for (const r of bestResiduals) {
    const value = zigzag(r);
    writer.unary(value >>> bestK);
    if (bestK) writer.write(value & ((1 << bestK) - 1), bestK);
  }
}

const FLAC_BLOCK = 4096;

/** FLAC con predictores fijos y Rice: sin pérdida y comprimido. */
function encodeFlac({ left, right }, sampleRate, onProgress) {
  const channels = right ? 2 : 1;
  const total = left.length;
  const rateCode = FLAC_RATES[sampleRate] || 0;
  const parts = [];
  const frames = [];

  for (let start = 0, index = 0; start < total; start += FLAC_BLOCK, index++) {
    const count = Math.min(FLAC_BLOCK, total - start);
    const header = [0xff, 0xf8, (count === FLAC_BLOCK ? 12 : 7) << 4 | rateCode, (channels - 1) << 4 | (4 << 1)];
    header.push(...utf8Number(index));
    if (count !== FLAC_BLOCK) header.push((count - 1) >> 8, (count - 1) & 0xff);
    header.push(crc8(header));

    const writer = new BitWriter();
    const channel = new Int16Array(count);
    left.subarray(start, start + count).forEach((v, i) => (channel[i] = v));
    writeFixedSubframe(writer, channel, count);
    if (right) {
      right.subarray(start, start + count).forEach((v, i) => (channel[i] = v));
      writeFixedSubframe(writer, channel, count);
    }
    const body = writer.finish();
    const frame = new Uint8Array(header.length + body.length + 2);
    frame.set(header, 0);
    frame.set(body, header.length);
    new DataView(frame.buffer).setUint16(header.length + body.length, crc16(frame.subarray(0, header.length + body.length)));
    frames.push(frame);

    if (onProgress && index % 50 === 0) onProgress(Math.min(95, Math.round((start / Math.max(1, total)) * 95)));
  }

  const info = new Uint8Array(4 + 34);
  info[0] = 0x80; // último bloque de metadatos + tipo 0 (STREAMINFO)
  info[3] = 34;
  const view = new DataView(info.buffer, 4, 34);
  const minBlock = Math.min(FLAC_BLOCK, total);
  view.setUint16(0, minBlock);
  view.setUint16(2, minBlock);
  info[4 + 10] = (sampleRate >> 12) & 0xff;
  info[4 + 11] = (sampleRate >> 4) & 0xff;
  info[4 + 12] = ((sampleRate & 0x0f) << 4) | ((channels - 1) << 1) | 0; // 16 bits: (16-1)>>4 = 0
  info[4 + 13] = (0x0f << 4) | ((total / 2 ** 32) & 0x0f);
  view.setUint32(14, total >>> 0);

  parts.push(new TextEncoder().encode('fLaC'), info, ...frames);
  if (onProgress) onProgress(100);
  return new Blob(parts, { type: 'audio/flac' });
}

/* ── MP3 ─────────────────────────────────────────────────────────── */

async function encodeMp3({ left, right }, sampleRate, kbps, onProgress) {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const encoder = new Mp3Encoder(right ? 2 : 1, sampleRate, kbps);
  const parts = [];
  const block = 1152 * 16;
  const rounds = Math.max(1, Math.ceil(left.length / block));

  for (let i = 0, round = 0; i < left.length; i += block, round++) {
    const end = Math.min(i + block, left.length);
    const chunk = encoder.encodeBuffer(left.subarray(i, end), right ? right.subarray(i, end) : undefined);
    if (chunk && chunk.length) parts.push(chunk);
    if (onProgress) onProgress(Math.min(98, Math.round(((round + 1) / rounds) * 98)));
    if (round % 6 === 5) await new Promise((done) => setTimeout(done, 0));
  }
  const tail = encoder.flush();
  if (tail && tail.length) parts.push(tail);
  if (onProgress) onProgress(100);
  return new Blob(parts, { type: 'audio/mpeg' });
}

/* ── convertir ───────────────────────────────────────────────────── */

const nearestRate = (list, rate) => list.reduce((best, value) => (Math.abs(value - rate) < Math.abs(best - rate) ? value : best), list[0]);

const FORMAT_INFO = {
  mp3: { ext: 'mp3', mime: 'audio/mpeg' },
  wav: { ext: 'wav', mime: 'audio/wav' },
  aiff: { ext: 'aiff', mime: 'audio/aiff' },
  flac: { ext: 'flac', mime: 'audio/flac' },
  ogg: { ext: 'ogg', mime: 'audio/ogg' },
  m4a: { ext: 'm4a', mime: 'audio/mp4' },
  aac: { ext: 'aac', mime: 'audio/aac' },
};

export const AUDIO_FORMAT_IDS = AUDIO_OUTPUTS.map((o) => o.id);

/**
 * Convierte un audio al formato pedido.
 * opciones: { format, bitrate, rate: 'auto'|número, channels: 'auto'|'mono'|'stereo', normalize, onProgress }
 * Devuelve { blob, ext, duration, sampleRate, channels }.
 */
export async function convertAudio(file, options = {}) {
  const { format = 'mp3', bitrate = 192, rate = 'auto', channels = 'auto', normalize = false, onProgress } = options;
  const info = FORMAT_INFO[format];
  if (!info) throw new Error(`Formato de audio no soportado: ${format}`);

  const buffer = await decodeAudio(file);
  let targetRate = rate === 'auto' ? buffer.sampleRate : Number(rate);
  if (!Number.isFinite(targetRate) || targetRate < 3000) targetRate = buffer.sampleRate;
  if (format === 'mp3') targetRate = MP3_RATES.includes(targetRate) ? targetRate : nearestRate(MP3_RATES, targetRate);
  if (format === 'ogg') targetRate = 48000;
  if (format === 'aac' || format === 'm4a') targetRate = AAC_RATES.includes(targetRate) ? targetRate : nearestRate(AAC_RATES, targetRate);

  const resampled = targetRate !== buffer.sampleRate ? await resampleBuffer(buffer, targetRate) : buffer;
  const targetChannels = Math.min(2, channels === 'mono' ? 1 : channels === 'stereo' ? 2 : resampled.numberOfChannels);

  let blob;
  if (format === 'wav' || format === 'aiff' || format === 'flac' || format === 'mp3') {
    const data = prepareChannels(resampled, targetChannels, normalize);
    if (format === 'wav') blob = encodeWav(data, resampled.sampleRate);
    else if (format === 'aiff') blob = encodeAiff(data, resampled.sampleRate);
    else if (format === 'flac') blob = encodeFlac(data, resampled.sampleRate, onProgress);
    else blob = await encodeMp3(data, resampled.sampleRate, bitrate, onProgress);
    return { blob: blob.type === info.mime ? blob : new Blob([blob], { type: info.mime }), ext: info.ext, duration: resampled.duration, sampleRate: resampled.sampleRate, channels: targetChannels };
  }

  const data = prepareFloat(resampled, targetChannels, normalize);
  const codecs = await import('./audioWebCodecs.js');
  const bps = Math.max(6000, Math.round(bitrate * 1000));
  if (format === 'ogg') {
    blob = await codecs.encodeOggOpus({ left: data.left, right: data.right, channels: targetChannels, bitrate: bps, onProgress });
  } else if (format === 'm4a') {
    blob = await codecs.encodeAacM4a({ left: data.left, right: data.right, sampleRate: resampled.sampleRate, channels: targetChannels, bitrate: nearestRate([96000, 128000, 160000, 192000], bps), onProgress });
  } else {
    blob = await codecs.encodeAacAdts({ left: data.left, right: data.right, sampleRate: resampled.sampleRate, channels: targetChannels, bitrate: nearestRate([96000, 128000, 160000, 192000], bps), onProgress });
  }
  return { blob, ext: info.ext, duration: resampled.duration, sampleRate: format === 'ogg' ? 48000 : resampled.sampleRate, channels: targetChannels };
}

/* ── textos ──────────────────────────────────────────────────────── */

/** 3:41 o 1:02:03. */
export function clockTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

/** 44100 → «44,1 kHz»; 22050 → «22,05 kHz». */
export function rateLabel(rate) {
  return `${(rate / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} kHz`;
}

/** «Estéreo» o «Mono». */
export const channelLabel = (channels) => (channels > 1 ? 'Estéreo' : 'Mono');

/** Nombre de salida: evita repetir el mismo nombre que el original. */
export function outputName(fileName, ext) {
  const base = String(fileName || 'audio').replace(/\.[^.]+$/, '');
  const same = new RegExp(`\\.${ext}$`, 'i').test(String(fileName || ''));
  return `${base}${same ? '-convertido' : ''}.${ext}`;
}
