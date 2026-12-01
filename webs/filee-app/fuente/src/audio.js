// Audio de verdad en el navegador: se decodifica con Web Audio y se vuelve a
// codificar como WAV (PCM 16 bits) o MP3 (lamejs). Nada sale del equipo.

export const AUDIO_OUTPUTS = [
  { id: 'mp3', label: 'MP3', note: 'Con pérdida · ocupa poco' },
  { id: 'wav', label: 'WAV', note: 'Sin pérdida · PCM 16 bits' },
];

export const AUDIO_ACCEPT = 'audio/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.aac,.flac,.aif,.aiff';

/** Frecuencias que admite el codificador MP3. */
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

const AUDIO_EXT = /\.(mp3|mp2|wav|wave|ogg|oga|opus|m4a|m4b|aac|flac|aif|aiff|weba|mka)$/i;

/** ¿Es un archivo de audio? (los vídeos no cuentan). */
export function isAudioFile(file) {
  const type = String(file?.type || '').toLowerCase();
  if (type.startsWith('audio/')) return true;
  if (type.startsWith('video/') || type.startsWith('image/')) return false;
  return AUDIO_EXT.test(String(file?.name || ''));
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
      const id =
        String.fromCharCode(view.getUint8(p), view.getUint8(p + 1), view.getUint8(p + 2), view.getUint8(p + 3));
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
    const tag =
      ((view.getUint8(6) & 0x7f) << 21) |
      ((view.getUint8(7) & 0x7f) << 14) |
      ((view.getUint8(8) & 0x7f) << 7) |
      (view.getUint8(9) & 0x7f);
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
      throw new Error('El navegador no puede leer este audio. Prueba con MP3, WAV, OGG, FLAC o M4A.');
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

/* ── recodificar ─────────────────────────────────────────────────── */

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

/** Mezcla a 1 o 2 canales, aplica el volumen y deja las muestras en 16 bits. */
function prepareChannels(buffer, channels, normalize) {
  const frames = buffer.length;
  const sources = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) sources.push(buffer.getChannelData(c));

  let peak = 0;
  for (const data of sources) {
    for (let i = 0; i < frames; i++) {
      const v = data[i] < 0 ? -data[i] : data[i];
      if (v > peak) peak = v;
    }
  }
  const gain = normalize && peak > 0 ? Math.min(20, 0.98 / peak) : 1;

  const left = new Int16Array(frames);
  const right = channels > 1 ? new Int16Array(frames) : null;
  const mono = sources.length === 1;
  for (let i = 0; i < frames; i++) {
    const a = sources[0][i];
    const b = mono ? a : sources[1][i];
    left[i] = clamp16((channels === 1 && !mono ? (a + b) / 2 : a) * gain);
    if (right) right[i] = clamp16((mono ? a : b) * gain);
  }
  return { left, right, peak };
}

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

/** MP3 con lamejs, troceado para que la página no se congele. */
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

const nearestMp3Rate = (rate) =>
  MP3_RATES.reduce((best, value) => (Math.abs(value - rate) < Math.abs(best - rate) ? value : best), 48000);

/**
 * Convierte un audio al formato pedido.
 * opciones: { format: 'mp3'|'wav', bitrate, rate: 'auto'|número, channels: 'auto'|'mono'|'stereo', normalize, onProgress }
 * Devuelve { blob, ext, duration, sampleRate, channels }.
 */
export async function convertAudio(file, options = {}) {
  const { format = 'mp3', bitrate = 192, rate = 'auto', channels = 'auto', normalize = false, onProgress } = options;
  if (format !== 'mp3' && format !== 'wav') throw new Error(`Formato de audio no soportado: ${format}`);

  const buffer = await decodeAudio(file);

  let targetRate = rate === 'auto' ? buffer.sampleRate : Number(rate);
  if (!Number.isFinite(targetRate) || targetRate < 3000) targetRate = buffer.sampleRate;
  if (format === 'mp3' && !MP3_RATES.includes(targetRate)) targetRate = nearestMp3Rate(targetRate);

  const resampled = targetRate !== buffer.sampleRate ? await resampleBuffer(buffer, targetRate) : buffer;
  const targetChannels = channels === 'mono' ? 1 : channels === 'stereo' ? 2 : resampled.numberOfChannels;
  const data = prepareChannels(resampled, Math.min(2, targetChannels), normalize);

  const blob =
    format === 'wav'
      ? encodeWav(data, resampled.sampleRate)
      : await encodeMp3(data, resampled.sampleRate, bitrate, onProgress);
  if (format === 'wav' && onProgress) onProgress(100);

  return {
    blob,
    ext: format,
    duration: resampled.duration,
    sampleRate: resampled.sampleRate,
    channels: data.right ? 2 : 1,
    peak: data.peak,
  };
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
