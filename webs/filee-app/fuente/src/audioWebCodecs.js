// Codificadores de audio que no son PCM: Opus (WebCodecs) dentro de Ogg y
// AAC (WebCodecs) dentro de M4A o en AAC suelto (ADTS).
// Se carga solo cuando hace falta (import dinámico desde audio.js).

/* ── utilidades binarias ─────────────────────────────────────────── */

function str4(text) {
  return new Uint8Array([text.charCodeAt(0), text.charCodeAt(1), text.charCodeAt(2), text.charCodeAt(3)]);
}

function u8(value) {
  return new Uint8Array([value & 0xff]);
}

function u16(value) {
  const out = new Uint8Array(2);
  new DataView(out.buffer).setUint16(0, value, false);
  return out;
}

function u24(value) {
  return new Uint8Array([(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff]);
}

function u32(value) {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
}

function zeros(count) {
  return new Uint8Array(count);
}

function concat(parts) {
  let length = 0;
  for (const part of parts) length += part.length;
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Caja ISO-BMFF (MP4). */
function box(type, ...parts) {
  const body = concat(parts);
  return concat([u32(body.length + 8), str4(type), body]);
}

/** Caja con versión y flags (MP4). */
function fullBox(type, version, flags, ...parts) {
  return box(type, u8(version), u24(flags), ...parts);
}

/* ── WebCodecs ───────────────────────────────────────────────────── */

function requireWebCodecs() {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    throw new Error('Este navegador no puede generar este formato: le falta WebCodecs. Prueba con Chrome o Edge actualizados.');
  }
}

/** Codifica muestras Float32 planas y devuelve los paquetes y la configuración. */
async function encodeFrames({ codec, sampleRate, channels, bitrate, left, right, frameSamples, onProgress }) {
  requireWebCodecs();
  const chunks = [];
  let meta = null;
  let failure = null;

  const encoder = new AudioEncoder({
    output: (chunk, config) => {
      if (config && config.decoderConfig) meta = config.decoderConfig;
      chunks.push(chunk);
    },
    error: (err) => {
      failure = err;
    },
  });
  encoder.configure({ codec, sampleRate, numberOfChannels: channels, bitrate });

  try {
    const frames = left.length;
    for (let i = 0; i < frames; i += frameSamples) {
      const count = Math.min(frameSamples, frames - i);
      const data = new Float32Array(count * channels);
      data.set(left.subarray(i, i + count), 0);
      if (channels > 1) data.set(right.subarray(i, i + count), count);
      encoder.encode(
        new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfFrames: count,
          numberOfChannels: channels,
          timestamp: Math.round((i / sampleRate) * 1e6),
          data,
        }),
      );
      if (onProgress && i % (frameSamples * 100) === 0) {
        onProgress(Math.min(95, Math.round((i / Math.max(1, frames)) * 95)));
        await new Promise((done) => setTimeout(done, 0));
      }
    }
    await encoder.flush();
  } finally {
    try {
      encoder.close();
    } catch {
      /* nada */
    }
  }
  if (failure) throw failure;
  if (onProgress) onProgress(100);
  return { chunks, meta };
}

const bytesOf = (chunk) => {
  const out = new Uint8Array(chunk.byteLength);
  chunk.copyTo(out);
  return out;
};

/* ── Ogg (Opus) ──────────────────────────────────────────────────── */

let crcTable = null;
function oggCrcTable() {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let j = 0; j < 8; j++) r = (r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1) >>> 0;
    crcTable[i] = r >>> 0;
  }
  return crcTable;
}

function oggCrc(bytes) {
  const table = oggCrcTable();
  let crc = 0;
  for (let i = 0; i < bytes.length; i++) crc = ((crc << 8) ^ table[((crc >>> 24) ^ bytes[i]) & 0xff]) >>> 0;
  return crc >>> 0;
}

/** Página Ogg con varios paquetes (los pequeños, que es el caso de Opus). */
function oggPage({ flags, granule, serial, sequence, packets }) {
  const lacing = [];
  for (const packet of packets) {
    let left = packet.length;
    while (left >= 255) {
      lacing.push(255);
      left -= 255;
    }
    lacing.push(left);
  }
  const header = new Uint8Array(27 + lacing.length);
  const view = new DataView(header.buffer);
  header.set([0x4f, 0x67, 0x67, 0x53], 0); // OggS
  header[4] = 0; // versión
  header[5] = flags;
  view.setBigUint64(6, BigInt(granule), true);
  view.setUint32(14, serial, true);
  view.setUint32(18, sequence, true);
  view.setUint32(22, 0, true); // CRC (se rellena al final)
  header[26] = lacing.length;
  header.set(lacing, 27);

  const body = concat(packets);
  const page = concat([header, body]);
  new DataView(page.buffer).setUint32(22, oggCrc(page), true);
  return page;
}

function opusHead(channels) {
  const head = new Uint8Array(19);
  head.set(str4('Opus'), 0);
  head.set(str4('Head'), 4);
  head[8] = 1; // versión
  head[9] = channels;
  const view = new DataView(head.buffer);
  view.setUint16(10, 312, true); // pre-skip
  view.setUint32(12, 48000, true); // frecuencia de entrada
  view.setUint16(16, 0, true); // ganancia
  head[18] = 0; // familia de canales
  return head;
}

function opusTags() {
  const vendor = new TextEncoder().encode('Filee');
  return concat([str4('Opus'), str4('Tags'), u32(vendor.length), vendor, u32(0)]);
}

/** OGG con Opus. Las muestras tienen que venir a 48 kHz. */
export async function encodeOggOpus({ left, right, channels, bitrate, onProgress }) {
  const { chunks, meta } = await encodeFrames({
    codec: 'opus',
    sampleRate: 48000,
    channels,
    bitrate,
    left,
    right,
    frameSamples: 960,
    onProgress,
  });
  const head = meta && meta.description ? new Uint8Array(meta.description) : opusHead(channels);
  const tags = opusTags();
  const serial = 0x46494c45; // "FILE"
  const preSkip = new DataView(head.buffer, head.byteOffset, head.byteLength).getUint16(10, true);
  const pages = [oggPage({ flags: 0x02, granule: 0, serial, sequence: 0, packets: [head] })];
  pages.push(oggPage({ flags: 0x00, granule: 0, serial, sequence: 1, packets: [tags] }));

  let sequence = 2;
  let samples = 0;
  let group = [];
  const flush = (last) => {
    if (!group.length) return;
    pages.push(
      oggPage({
        flags: last ? 0x04 : 0x00,
        granule: preSkip + samples,
        serial,
        sequence: sequence++,
        packets: group,
      }),
    );
    group = [];
  };

  for (const chunk of chunks) {
    group.push(bytesOf(chunk));
    samples += Math.round((chunk.duration / 1e6) * 48000);
    if (group.length >= 50) flush(false);
  }
  flush(true);
  return new Blob(pages, { type: 'audio/ogg' });
}

/* ── AAC: M4A y AAC suelto (ADTS) ───────────────────────────────── */

const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];

/** Bloque ES_Descriptor con la configuración del AAC. */
function esds(ascBytes, bitrate) {
  const dsi = concat([u8(0x05), u8(ascBytes.length), ascBytes]);
  const dcd = concat([
    u8(0x04),
    u8(dsi.length + 13),
    u8(0x40), // AAC
    u8(0x15), // audio
    u24(0),
    u32(bitrate),
    u32(bitrate),
    dsi,
  ]);
  const sl = concat([u8(0x06), u8(1), u8(0x02)]);
  const es = concat([u8(0x03), u8(dcd.length + sl.length + 3), u16(1), u8(0), dcd, sl]);
  return fullBox('esds', 0, 0, es);
}

/** M4A (MP4) con una pista AAC. */
export async function encodeAacM4a({ left, right, sampleRate, channels, bitrate, onProgress }) {
  const { chunks, meta } = await encodeFrames({
    codec: 'mp4a.40.2',
    sampleRate,
    channels,
    bitrate,
    left,
    right,
    frameSamples: 1024,
    onProgress,
  });
  const asc =
    meta && meta.description
      ? new Uint8Array(meta.description)
      : (() => {
          const index = Math.max(0, AAC_RATES.indexOf(sampleRate));
          return new Uint8Array([(2 << 3) | (index >> 1), ((index & 1) << 7) | (channels << 3)]);
        })();
  const frames = chunks.map(bytesOf);
  const sizes = frames.map((f) => f.length);
  const totalSamples = frames.length * 1024;
  const durationMs = Math.round((totalSamples / sampleRate) * 1000);

  const ftyp = box('ftyp', str4('M4A '), u32(0), str4('M4A '), str4('isom'), str4('mp42'));
  const mdat = box('mdat', ...frames);

  const mvhd = fullBox(
    'mvhd',
    0,
    0,
    u32(0),
    u32(0),
    u32(1000),
    u32(durationMs),
    u32(0x00010000),
    u16(0x0100),
    u16(0),
    zeros(8),
    u32(0x00010000),
    u32(0),
    u32(0),
    u32(0),
    u32(0x00010000),
    u32(0),
    u32(0),
    u32(0),
    u32(0x40000000),
    zeros(24),
    u32(2),
  );

  const tkhd = fullBox(
    'tkhd',
    0,
    7,
    u32(0),
    u32(0),
    u32(1),
    u32(0),
    u32(durationMs),
    zeros(8),
    u16(0),
    u16(0),
    u16(0x0100),
    u16(0),
    u32(0x00010000),
    u32(0),
    u32(0),
    u32(0),
    u32(0x00010000),
    u32(0),
    u32(0),
    u32(0),
    u32(0x40000000),
    zeros(8),
  );

  const mdhd = fullBox('mdhd', 0, 0, u32(0), u32(0), u32(sampleRate), u32(totalSamples), u16(0x55c4), u16(0));
  const hdlr = fullBox('hdlr', 0, 0, u32(0), str4('soun'), zeros(12), new TextEncoder().encode('SoundHandler\0'));
  const smhd = fullBox('smhd', 0, 0, u16(0), u16(0));
  const dref = fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1));
  const dinf = box('dinf', dref);

  const sampleEntry = box(
    'mp4a',
    zeros(6),
    u16(1),
    u16(0),
    u16(0),
    u32(0),
    u16(channels),
    u16(16),
    u16(0),
    u16(0),
    u32(sampleRate << 16),
    esds(asc, bitrate),
  );
  const stsd = fullBox('stsd', 0, 0, u32(1), sampleEntry);
  const stts = fullBox('stts', 0, 0, u32(1), u32(frames.length), u32(1024));
  const stsc = fullBox('stsc', 0, 0, u32(1), u32(1), u32(frames.length), u32(1));
  const stsz = fullBox('stsz', 0, 0, u32(0), u32(frames.length), ...sizes.map((s) => u32(s)));

  const makeStco = (offset) => fullBox('stco', 0, 0, u32(1), u32(offset));
  const stbl = (offset) =>
    box('stbl', stsd, stts, stsc, stsz, makeStco(offset));
  const minf = (offset) => box('minf', smhd, dinf, stbl(offset));
  const mdia = (offset) => box('mdia', mdhd, hdlr, minf(offset));
  const trak = (offset) => box('trak', tkhd, mdia(offset));
  const moov = (offset) => box('moov', mvhd, trak(offset));

  // El tamaño de moov no depende del valor del desplazamiento.
  const provisional = moov(0);
  const dataOffset = ftyp.length + provisional.length + 8;
  const finalMoov = moov(dataOffset);
  if (finalMoov.length !== provisional.length) throw new Error('No se pudo calcular el M4A.');
  return new Blob([ftyp, finalMoov, mdat], { type: 'audio/mp4' });
}

/** AAC suelto con cabeceras ADTS. */
export async function encodeAacAdts({ left, right, sampleRate, channels, bitrate, onProgress }) {
  const { chunks } = await encodeFrames({
    codec: 'mp4a.40.2',
    sampleRate,
    channels,
    bitrate,
    left,
    right,
    frameSamples: 1024,
    onProgress,
  });
  const rateIndex = AAC_RATES.indexOf(sampleRate);
  if (rateIndex < 0) throw new Error('Frecuencia no válida para AAC.');
  const parts = [];
  for (const chunk of chunks) {
    const payload = bytesOf(chunk);
    const length = payload.length + 7;
    const header = new Uint8Array(7);
    header[0] = 0xff;
    header[1] = 0xf1; // MPEG-4, sin protección
    header[2] = (1 << 6) | (rateIndex << 2) | ((channels >> 2) & 0x01); // AAC-LC
    header[3] = ((channels & 0x03) << 6) | ((length >> 11) & 0x03);
    header[4] = (length >> 3) & 0xff;
    header[5] = ((length & 0x07) << 5) | 0x1f;
    header[6] = 0xfc;
    parts.push(header, payload);
  }
  return new Blob(parts, { type: 'audio/aac' });
}
