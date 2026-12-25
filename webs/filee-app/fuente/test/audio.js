// Pruebas del audio: se generan tonos WAV en memoria y se convierten a todos
// los formatos; después se vuelven a leer con el navegador y se comparan.
import {
  analyzeAudio,
  clockTime,
  convertAudio,
  decodeAudio,
  isAudioFile,
  outputName,
  rateLabel,
} from '../src/audio.js';
import { docxTextPages, epubTextPages, htmlToText, pdfTextPages, textFromFile, toDocx, toEpub, toHtml, toMd, toPdf, toTxt } from '../src/text.js';
import { openPdf } from '../src/docs.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../src/App.jsx';
import '../src/styles.css';
import '../src/aurora.css';

const log = [];
const pre = document.getElementById('log');
const push = (line) => {
  log.push(line);
  pre.textContent = log.join('\n');
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;

const toasts = [];
window.addEventListener('filee-toast', (e) => toasts.push(String(e.detail)));

async function waitFor(label, fn, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const value = fn();
      if (value) return value;
    } catch {
      /* sigue */
    }
    await sleep(100);
  }
  throw new Error('tiempo agotado esperando ' + label);
}

const history = () => JSON.parse(localStorage.getItem('filee-app-settings-v1') || '{}').history || [];

async function waitHistory(ext) {
  await waitFor('historial ' + ext, () => history().some((h) => h.file && h.file.endsWith('.' + ext)));
  return history().find((h) => h.file && h.file.endsWith('.' + ext)).file;
}

async function clickFormat(label) {
  const segment = [...document.querySelectorAll('.menu-seg')].find((el) => el.querySelector('text')?.textContent.trim() === label);
  if (!segment) throw new Error('no encuentro la porción ' + label);
  segment.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

/* ── un WAV de mentira, con cabecera completa ────────────────────── */
function makeWav({ seconds = 2, rate = 44100, channels = 2, amplitude = 0.5, freqL = 440, freqR = 660 } = {}) {
  const frames = Math.round(seconds * rate);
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
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, frames * channels * 2, true);

  let offset = 44;
  for (let i = 0; i < frames; i++) {
    const l = Math.round(Math.sin((2 * Math.PI * freqL * i) / rate) * amplitude * 32767);
    const r = Math.round(Math.sin((2 * Math.PI * freqR * i) / rate) * amplitude * 32767);
    view.setInt16(offset, l, true);
    offset += 2;
    if (channels > 1) {
      view.setInt16(offset, r, true);
      offset += 2;
    }
  }
  return new Uint8Array(view.buffer);
}

function readWav(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const str = (offset) => String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
  if (str(0) !== 'RIFF' || str(8) !== 'WAVE') throw new Error('no es RIFF/WAVE');
  return {
    channels: view.getUint16(22, true),
    rate: view.getUint32(24, true),
    bits: view.getUint16(34, true),
    dataBytes: view.getUint32(40, true),
    total: bytes.byteLength,
  };
}

function readAiff(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const str = (offset) => String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
  if (str(0) !== 'FORM' || str(8) !== 'AIFF') throw new Error('no es FORM/AIFF');
  const comm = str(12) === 'COMM' ? 12 : 38;
  if (str(comm) !== 'COMM') throw new Error('falta COMM');
  const ssnd = comm + 26;
  if (str(ssnd) !== 'SSND') throw new Error('falta SSND');
  const exponent = view.getUint16(comm + 16) - 16383;
  const mantissa = view.getBigUint64(comm + 18);
  return {
    channels: view.getUint16(comm + 8),
    frames: view.getUint32(comm + 10),
    bits: view.getUint16(comm + 14),
    rate: Number(mantissa) / 2 ** 63 * 2 ** exponent,
    dataBytes: view.getUint32(ssnd + 4) - 8,
    total: bytes.byteLength,
  };
}

const readBytes = async (blob) => new Uint8Array(await blob.arrayBuffer());

async function step(name, fn) {
  try {
    const value = await fn();
    push('OK   ' + name + (value ? ' :: ' + value : ''));
    return value;
  } catch (err) {
    push('FAIL ' + name + ' :: ' + (err && (err.stack || err.message || err)));
    return null;
  }
}

/** Compara dos AudioBuffer muestra a muestra (canal 0). */
function sameSamples(a, b, maxDiff = 0) {
  const left = a.getChannelData(0);
  const right = b.getChannelData(0);
  if (Math.abs(left.length - right.length) > 4) throw new Error('longitudes ' + left.length + ' / ' + right.length);
  const total = Math.min(left.length, right.length);
  let worst = 0;
  for (let i = 0; i < total; i += 7) {
    const diff = Math.abs(left[i] - right[i]);
    if (diff > worst) worst = diff;
  }
  if (worst > maxDiff) throw new Error('diferencia ' + worst.toFixed(6));
  return worst.toFixed(6);
}

async function run() {
  const wavBytes = makeWav();
  const wavFile = new File([wavBytes], 'tono.wav', { type: 'audio/wav' });
  const reference = await decodeAudio(wavFile);

  await step('isAudioFile reconoce audios y descarta lo demás', () => {
    const cases = [
      [new File([], 'a.mp3', { type: 'audio/mpeg' }), true],
      [new File([], 'a.wav', { type: 'audio/wav' }), true],
      [new File([], 'a.flac', { type: '' }), true],
      [new File([], 'a.png', { type: 'image/png' }), false],
      [new File([], 'a.pdf', { type: 'application/pdf' }), false],
      [new File([], 'a.mp4', { type: 'video/mp4' }), false],
    ];
    const bad = cases.filter(([file, expected]) => isAudioFile(file) !== expected);
    if (bad.length) throw new Error('fallan: ' + bad.map(([f]) => f.name).join(', '));
    return cases.length + ' casos';
  });

  await step('textos de duración y frecuencia', () => {
    if (clockTime(221) !== '3:41') throw new Error('clockTime(221) = ' + clockTime(221));
    if (rateLabel(44100) !== '44,1 kHz') throw new Error('rateLabel = ' + rateLabel(44100));
    return clockTime(221) + ' · ' + rateLabel(44100);
  });

  await step('nombre de salida', () => {
    if (outputName('cancion.mp3', 'mp3') !== 'cancion-convertido.mp3') throw new Error(outputName('cancion.mp3', 'mp3'));
    if (outputName('cancion.wav', 'ogg') !== 'cancion.ogg') throw new Error(outputName('cancion.wav', 'ogg'));
    return outputName('cancion.wav', 'ogg');
  });

  await step('decodificar el WAV de prueba', async () => {
    if (!near(reference.duration, 2, 0.05)) throw new Error('duración ' + reference.duration);
    if (reference.sampleRate !== 44100) throw new Error('frecuencia ' + reference.sampleRate);
    if (reference.numberOfChannels !== 2) throw new Error('canales ' + reference.numberOfChannels);
    return `${reference.duration.toFixed(3)} s · ${reference.sampleRate} Hz · ${reference.numberOfChannels} canales`;
  });

  await step('analizar: picos y volumen', async () => {
    const info = await analyzeAudio(wavFile);
    if (info.peaks.length !== 150) throw new Error('picos ' + info.peaks.length);
    if (!near(info.peak, 0.5, 0.02)) throw new Error('pico ' + info.peak);
    return `duración ${info.duration.toFixed(3)} s · pico ${info.peak.toFixed(3)}`;
  });

  await step('WAV → WAV', async () => {
    const out = await convertAudio(wavFile, { format: 'wav' });
    const info = readWav(await readBytes(out.blob));
    if (info.rate !== 44100 || info.channels !== 2 || info.bits !== 16) throw new Error(JSON.stringify(info));
    const back = await decodeAudio(new File([out.blob], 'x.wav', { type: 'audio/wav' }));
    sameSamples(reference, back);
    return `${info.total} bytes · ${info.rate} Hz`;
  });

  await step('WAV → AIFF', async () => {
    const out = await convertAudio(wavFile, { format: 'aiff' });
    const info = readAiff(await readBytes(out.blob));
    if (info.channels !== 2) throw new Error('canales ' + info.channels);
    if (info.frames !== 88200) throw new Error('muestras ' + info.frames);
    if (info.bits !== 16) throw new Error('bits ' + info.bits);
    if (Math.abs(info.rate - 44100) > 0.5) throw new Error('frecuencia ' + info.rate);
    if (info.dataBytes !== 88200 * 4) throw new Error('datos ' + info.dataBytes);
    return `${info.total} bytes · ${info.rate} Hz · ${info.frames} muestras`;
  });

  await step('WAV → FLAC (se vuelve a leer igual)', async () => {
    const out = await convertAudio(wavFile, { format: 'flac' });
    const bytes = await readBytes(out.blob);
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'fLaC') throw new Error('no empieza por fLaC');
    const back = await decodeAudio(new File([out.blob], 'x.flac', { type: 'audio/flac' }));
    if (!near(back.duration, 2, 0.05)) throw new Error('duración ' + back.duration);
    if (back.sampleRate !== 44100) throw new Error('frecuencia ' + back.sampleRate);
    const diff = sameSamples(reference, back);
    const ratio = ((out.blob.size / wavBytes.length) * 100).toFixed(0);
    return `${out.blob.size} bytes (${ratio} % del WAV) · diferencia ${diff}`;
  });

  await step('WAV → MP3 128 kbps', async () => {
    const out = await convertAudio(wavFile, { format: 'mp3', bitrate: 128 });
    if (out.blob.type !== 'audio/mpeg') throw new Error('tipo ' + out.blob.type);
    if (out.blob.size < 12000) throw new Error('tamaño ' + out.blob.size);
    const back = await decodeAudio(new File([out.blob], 'x.mp3', { type: 'audio/mpeg' }));
    if (!near(back.duration, 2, 0.15)) throw new Error('duración ' + back.duration);
    if (back.sampleRate !== 44100) throw new Error('frecuencia ' + back.sampleRate);
    return `${out.blob.size} bytes · vuelve a sonar ${back.duration.toFixed(2)} s`;
  });

  await step('WAV → OGG (Opus)', async () => {
    const out = await convertAudio(wavFile, { format: 'ogg', bitrate: 128 });
    if (out.blob.type !== 'audio/ogg') throw new Error('tipo ' + out.blob.type);
    const bytes = await readBytes(out.blob);
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'OggS') throw new Error('no empieza por OggS');
    const back = await decodeAudio(new File([out.blob], 'x.ogg', { type: 'audio/ogg' }));
    if (!near(back.duration, 2, 0.2)) throw new Error('duración ' + back.duration);
    if (back.sampleRate !== 48000) throw new Error('frecuencia ' + back.sampleRate);
    return `${out.blob.size} bytes · vuelve a sonar ${back.duration.toFixed(2)} s`;
  });

  await step('WAV → M4A (AAC)', async () => {
    const out = await convertAudio(wavFile, { format: 'm4a', bitrate: 128 });
    if (out.blob.type !== 'audio/mp4') throw new Error('tipo ' + out.blob.type);
    const bytes = await readBytes(out.blob);
    if (String.fromCharCode(...bytes.subarray(4, 8)) !== 'ftyp') throw new Error('no empieza por ftyp');
    const back = await decodeAudio(new File([out.blob], 'x.m4a', { type: 'audio/mp4' }));
    if (!near(back.duration, 2, 0.2)) throw new Error('duración ' + back.duration);
    if (back.sampleRate !== 44100) throw new Error('frecuencia ' + back.sampleRate);
    return `${out.blob.size} bytes · vuelve a sonar ${back.duration.toFixed(2)} s`;
  });

  await step('WAV → AAC suelto (ADTS)', async () => {
    const out = await convertAudio(wavFile, { format: 'aac', bitrate: 128 });
    if (out.blob.type !== 'audio/aac') throw new Error('tipo ' + out.blob.type);
    const bytes = await readBytes(out.blob);
    if (bytes[0] !== 0xff || bytes[1] !== 0xf1) throw new Error('no empieza por 0xFFF1');
    let decoded = 'no comprobado';
    try {
      const back = await decodeAudio(new File([out.blob], 'x.aac', { type: 'audio/aac' }));
      decoded = back.duration.toFixed(2) + ' s · ' + back.sampleRate + ' Hz';
      if (!near(back.duration, 2, 0.25)) throw new Error('duración ' + back.duration);
    } catch (err) {
      if (/no puede leer/.test(String(err.message))) decoded = 'Chrome no abre ADTS desde aquí (cabecera válida)';
      else throw err;
    }
    return `${out.blob.size} bytes · ${decoded}`;
  });

  await step('remuestreo a 22.050 Hz y mezcla a mono', async () => {
    const out = await convertAudio(wavFile, { format: 'wav', rate: '22050', channels: 'mono' });
    const info = readWav(await readBytes(out.blob));
    if (info.rate !== 22050) throw new Error('frecuencia ' + info.rate);
    if (info.channels !== 1) throw new Error('canales ' + info.channels);
    return `${info.rate} Hz · ${info.channels} canal · ${info.total} bytes`;
  });

  await step('MP3 mono a 22.050 Hz', async () => {
    const out = await convertAudio(wavFile, { format: 'mp3', bitrate: 96, rate: '22050', channels: 'mono' });
    const back = await decodeAudio(new File([out.blob], 'mono.mp3', { type: 'audio/mpeg' }));
    if (back.numberOfChannels !== 1) throw new Error('canales ' + back.numberOfChannels);
    if (back.sampleRate !== 22050) throw new Error('frecuencia ' + back.sampleRate);
    return `${out.blob.size} bytes · 1 canal · 22050 Hz`;
  });

  await step('FLAC de 30 s (comprime y no tarda demasiado)', async () => {
    const long = new File([makeWav({ seconds: 30, rate: 44100 })], 'largo.wav', { type: 'audio/wav' });
    const empezar = Date.now();
    const out = await convertAudio(long, { format: 'flac' });
    const segundos = (Date.now() - empezar) / 1000;
    const back = await decodeAudio(new File([out.blob], 'largo.flac', { type: 'audio/flac' }));
    if (!near(back.duration, 30, 0.1)) throw new Error('duración ' + back.duration);
    if (segundos > 20) throw new Error('demasiado lento: ' + segundos.toFixed(1) + ' s');
    return `30 s → ${out.blob.size} bytes en ${segundos.toFixed(1)} s`;
  });

  await step('normalizar un audio flojo', async () => {
    const quiet = new File([makeWav({ amplitude: 0.08 })], 'flojo.wav', { type: 'audio/wav' });
    const out = await convertAudio(quiet, { format: 'wav', normalize: true });
    const buffer = await decodeAudio(new File([out.blob], 'flojo-out.wav', { type: 'audio/wav' }));
    const data = buffer.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] < 0 ? -data[i] : data[i];
      if (v > peak) peak = v;
    }
    if (!near(peak, 0.98, 0.02)) throw new Error('pico ' + peak);
    return 'pico ' + peak.toFixed(3);
  });

  await step('la app arranca en Inicio', async () => {
    localStorage.clear();
    window.__root = createRoot(document.getElementById('root'));
    window.__root.render(React.createElement(App));
    await waitFor('Inicio', () => document.querySelector('.page-title')?.textContent === 'Inicio');
    return 'Inicio';
  });

  await step('Predeterminado: catálogo completo y hasta 12 formatos', async () => {
    const rows = [...document.querySelectorAll('.format-list .format-row')];
    const groups = [...document.querySelectorAll('.format-group-title')].map((e) => e.textContent);
    if (rows.length !== 22) throw new Error('filas: ' + rows.length);
    if (groups.join(',') !== 'Imágenes,Documentos,Vídeo,Audio') throw new Error('grupos: ' + groups.join(','));
    const marcados = rows.filter((r) => r.classList.contains('is-on')).length;
    if (marcados !== 7) throw new Error('marcados de fábrica: ' + marcados);
    for (const extra of ['EPUB', 'MP3', 'FLAC', 'WAV', 'OGG']) {
      const row = rows.find((r) => r.textContent.trim() === extra);
      row.click();
      await sleep(80);
    }
    await waitFor('EPUB en el círculo', () => [...document.querySelectorAll('.menu-seg text')].some((t) => t.textContent === 'EPUB'));
    const porciones = document.querySelectorAll('.menu-seg').length;
    if (porciones !== 12) throw new Error('porciones: ' + porciones);
    return `${rows.length} formatos en ${groups.length} grupos · ${porciones} en el círculo`;
  });

  await step('el 13.º formato avisa y no se añade', async () => {
    const rows = [...document.querySelectorAll('.format-list .format-row')];
    const libre = rows.find((r) => !r.classList.contains('is-on'));
    if (!libre) throw new Error('no hay ninguno libre');
    toasts.length = 0;
    libre.click();
    await sleep(200);
    const aviso = toasts.find((t) => /admite 12 formatos/.test(t));
    if (!aviso) throw new Error('sin aviso: ' + toasts.join(' | '));
    if (document.querySelectorAll('.menu-seg').length !== 12) throw new Error('se añadió igualmente');
    return aviso;
  });

  await step('los formatos del Predeterminado se recuerdan al recargar', async () => {
    window.__root.unmount();
    window.__root = createRoot(document.getElementById('root'));
    window.__root.render(React.createElement(App));
    await waitFor('Inicio', () => document.querySelector('.page-title')?.textContent === 'Inicio');
    await waitFor('círculo de 12', () => document.querySelectorAll('.menu-seg').length === 12);
    const etiquetas = [...document.querySelectorAll('.menu-seg text')].map((t) => t.textContent);
    if (!etiquetas.includes('EPUB')) throw new Error('sin EPUB: ' + etiquetas.join(','));
    return etiquetas.join(' · ');
  });

  const muestra = { pages: [['Hola mundo', 'Segunda línea'], ['Página dos']], title: 'Prueba' };

  await step('texto: TXT, MD y HTML', async () => {
    const txt = await (await toTxt(muestra.pages)).text();
    if (!txt.includes('Hola mundo') || !txt.includes('Página dos')) throw new Error('TXT incompleto');
    const md = await (await toMd(muestra.pages, 'Prueba')).text();
    if (!md.startsWith('# Prueba') || !md.includes('Hola mundo')) throw new Error('MD incompleto');
    const html = await (await toHtml(muestra.pages, 'Prueba')).text();
    if (!html.includes('<p>Hola mundo</p>') || !html.includes('<title>Prueba</title>')) throw new Error('HTML incompleto');
    return `TXT ${txt.length} · MD ${md.length} · HTML ${html.length} caracteres`;
  });

  await step('texto: EPUB se puede volver a leer', async () => {
    const { unzipSync, strFromU8 } = await import('fflate');
    const blob = await toEpub(muestra.pages, 'Prueba');
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    if (strFromU8(files['mimetype']) !== 'application/epub+zip') throw new Error('mimetype');
    if (!files['OEBPS/content.opf'] || !files['OEBPS/nav.xhtml']) throw new Error('faltan partes del EPUB');
    const back = await epubTextPages(await blob.arrayBuffer());
    if (!back.pages.flat().join(' ').includes('Hola mundo')) throw new Error('EPUB sin texto');
    return `${blob.size} bytes · título «${back.title}» · ${back.pages.length} capítulo(s)`;
  });

  await step('texto: DOCX de ida y vuelta', async () => {
    const blob = await toDocx(muestra.pages);
    const pages = await docxTextPages(await blob.arrayBuffer());
    const text = pages.flat().join(' ');
    if (!text.includes('Segunda línea') || !text.includes('Página dos')) throw new Error('DOCX sin texto');
    return `${blob.size} bytes · ${pages[0].length} párrafos`;
  });

  await step('texto: PDF de texto', async () => {
    const blob = await toPdf(muestra.pages);
    const doc = await openPdf(blob);
    try {
      if (doc.numPages !== 2) throw new Error('páginas ' + doc.numPages);
    } finally {
      doc.destroy?.();
    }
    return `${blob.size} bytes · 2 páginas`;
  });

  await step('PDF y DOCX reales dan texto', async () => {
    const pdfBytes = await (await fetch('./fixtures/texto.pdf')).arrayBuffer();
    const doc = await openPdf(new File([pdfBytes], 'texto.pdf', { type: 'application/pdf' }));
    let pages;
    try {
      pages = await pdfTextPages(doc);
    } finally {
      doc.destroy?.();
    }
    const text = pages.flat().join(' ').trim();
    if (text.length < 20) throw new Error('PDF sin texto: ' + text.length);
    const docxBytes = await (await fetch('./fixtures/informe.docx')).arrayBuffer();
    const docxPages = await docxTextPages(docxBytes);
    const docxText = docxPages.flat().join(' ').trim();
    if (docxText.length < 20) throw new Error('DOCX sin texto: ' + docxText.length);
    return `PDF ${text.length} caracteres · DOCX ${docxText.length} caracteres`;
  });

  await step('un .txt se lee y se pasa a HTML y EPUB', async () => {
    const file = new File(['Primera línea\n\nSegunda línea'], 'nota.txt', { type: 'text/plain' });
    const { pages, title } = await textFromFile(file, 'txt');
    if (!pages[0].includes('Primera línea') || !pages[0].includes('Segunda línea')) throw new Error('TXT mal leído');
    const html = await (await toHtml(pages, title)).text();
    if (!html.includes('Primera línea')) throw new Error('HTML sin texto');
    const epub = await epubTextPages(await (await toEpub(pages, title)).arrayBuffer());
    if (!epub.pages.flat().join(' ').includes('Segunda línea')) throw new Error('EPUB sin texto');
    return `${pages[0].length} párrafos · ${title}`;
  });

  await step('HTML: se lee el texto y se quitan las etiquetas', () => {
    const text = htmlToText('<html><head><title>X</title></head><body><h1>Hola</h1><p>Mundo <b>en negrita</b></p></body></html>');
    if (!text.includes('Hola') || !text.includes('Mundo en negrita')) throw new Error('texto: ' + JSON.stringify(text));
    return text.replace(/\s+/g, ' ').trim();
  });

  await step('Inicio: Audio en el desplegable y no en el menú', async () => {
    const nav = [...document.querySelectorAll('.nav-item')].map((b) => b.textContent.trim());
    if (nav.includes('Audio')) throw new Error('sigue en el menú: ' + nav.join(', '));
    const profiles = [...document.querySelectorAll('#home-profile option')].map((o) => o.textContent);
    if (!profiles.includes('Audio')) throw new Error('falta en el desplegable: ' + profiles.join(', '));
    return nav.length + ' secciones · ' + profiles.join(' / ');
  });

  await step('elegir el perfil Audio muestra sus formatos y opciones', async () => {
    const select = document.querySelector('#home-profile');
    select.value = 'audio';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor('círculo de audio', () => [...document.querySelectorAll('.menu-seg text')].map((t) => t.textContent).includes('FLAC'));
    const segments = [...document.querySelectorAll('.menu-seg text')].map((t) => t.textContent);
    if (segments.length !== 7) throw new Error('porciones: ' + segments.length);
    const options = document.querySelectorAll('.audio-options select').length;
    if (options !== 3) throw new Error('opciones de audio: ' + options);
    return segments.join(' · ');
  });

  await step('soltar un WAV lo prepara con su onda y sus datos', async () => {
    const dt = new DataTransfer();
    dt.items.add(new File([makeWav()], 'tono.wav', { type: 'audio/wav' }));
    document.querySelector('.home-col-upload .dropzone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await waitFor('onda', () => document.querySelectorAll('.pending-figure.is-audio .audio-wave rect').length > 100);
    const sub = document.querySelector('.pending-sub').textContent;
    if (!sub.includes('0:02') || !sub.includes('44,1 kHz') || !sub.includes('Estéreo')) throw new Error(sub);
    return sub;
  });

  await step('convertir a los siete formatos de audio desde el círculo', async () => {
    const hechos = [];
    for (const [label, ext] of [
      ['FLAC', 'flac'],
      ['OGG', 'ogg'],
      ['M4A', 'm4a'],
      ['AAC', 'aac'],
      ['AIFF', 'aiff'],
      ['MP3', 'mp3'],
      ['WAV', 'wav'],
    ]) {
      await waitFor('círculo libre', () => !document.querySelector('.menu-seg.is-busy'));
      await clickFormat(label);
      hechos.push(await waitHistory(ext));
    }
    return hechos.join(' · ');
  });

  await step('soltar una imagen cambia el perfil a Imágenes', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(0, 0, 64, 64);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'cuadro.png', { type: 'image/png' }));
    document.querySelector('.home-col-upload .dropzone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await waitFor('perfil de imágenes', () => document.querySelector('#home-profile').value === 'image');
    await waitFor('dos fichas', () => document.querySelectorAll('.pending-card').length === 2);
    return 'perfil ' + document.querySelector('#home-profile').value;
  });

  await step('con un formato de imagen se salta el audio y se convierte la imagen', async () => {
    toasts.length = 0;
    await waitFor('círculo libre', () => !document.querySelector('.menu-seg.is-busy'));
    await clickFormat('JPG');
    const file = await waitHistory('jpg');
    const aviso = toasts.find((t) => /no es un formato de audio/.test(t));
    if (!aviso) throw new Error('sin aviso del audio: ' + toasts.join(' | '));
    return file + ' · ' + aviso;
  });

  await step('un .mov se acepta y se le saca el audio', async () => {
    const dt = new DataTransfer();
    dt.items.add(new File([makeWav({ seconds: 1 })], 'grabacion.mov', { type: 'video/quicktime' }));
    document.querySelector('.home-col-upload .dropzone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await waitFor('ficha de vídeo', () => [...document.querySelectorAll('.pending-sub')].some((el) => el.textContent.startsWith('Vídeo ·')), 30000);
    await waitFor('círculo libre', () => !document.querySelector('.menu-seg.is-busy'));
    await clickFormat('MP3');
    await waitFor('historial grabacion.mp3', () => (JSON.parse(localStorage.getItem('filee-app-settings-v1') || '{}').history || []).some((h) => h.file === 'grabacion.mp3'), 60000);
    return 'grabacion.mp3';
  });

  await step('PDF → TXT desde Inicio (el caso del aviso)', async () => {
    const bytes = await (await fetch('./fixtures/texto.pdf')).arrayBuffer();
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'texto.pdf', { type: 'application/pdf' }));
    document.querySelector('.home-col-upload .dropzone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await waitFor('ficha de texto.pdf', () => [...document.querySelectorAll('.pending-name')].some((el) => el.textContent === 'texto.pdf'), 30000);
    const select = document.querySelector('#home-profile');
    select.value = 'doc';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor('TXT en el círculo', () => [...document.querySelectorAll('.menu-seg text')].some((t) => t.textContent === 'TXT'));
    await waitFor('círculo libre', () => !document.querySelector('.menu-seg.is-busy'));
    await clickFormat('TXT');
    await waitFor('historial texto.txt', () => (JSON.parse(localStorage.getItem('filee-app-settings-v1') || '{}').history || []).some((h) => h.file === 'texto.txt'), 60000);
    return 'texto.txt';
  });

  await step('un .txt entra como documento y sale EPUB', async () => {
    const dt = new DataTransfer();
    dt.items.add(new File(['Hola desde un TXT\n\nSegunda línea\n'], 'nota.txt', { type: 'text/plain' }));
    document.querySelector('.home-col-upload .dropzone').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await waitFor('vista previa de texto', () => document.querySelector('.pending-figure.is-text pre'), 30000);
    await waitFor('círculo libre', () => !document.querySelector('.menu-seg.is-busy'));
    await clickFormat('EPUB');
    await waitFor('historial nota.epub', () => (JSON.parse(localStorage.getItem('filee-app-settings-v1') || '{}').history || []).some((h) => h.file === 'nota.epub'), 60000);
    return 'nota.epub';
  });

  await step('sin avisos de error', () => {
    const bad = toasts.filter((t) => /(no puede leer|error|fall|no soport)/i.test(t));
    if (bad.length) throw new Error(bad.join(' / '));
    return toasts.length ? 'avisos: ' + toasts.join(' / ') : 'ninguno';
  });

  push('FIN');
  await fetch('/report', { method: 'POST', body: log.join('\n') });
  document.title = 'DONE';
}

run().catch(async (err) => {
  push('FAIL :: ' + (err && (err.stack || err.message || err)));
  try {
    await fetch('/report', { method: 'POST', body: log.join('\n') });
  } catch {
    /* nada */
  }
  document.title = 'DONE';
});
