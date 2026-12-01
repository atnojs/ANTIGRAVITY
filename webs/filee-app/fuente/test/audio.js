// Pruebas del audio: se generan tonos WAV en memoria, se convierten a WAV y
// MP3, se vuelven a leer y se comprueban cabeceras, duración y frecuencia.
// Al final se prueba la app de verdad: se suelta un audio y se convierte.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../src/App.jsx';
import '../src/styles.css';
import {
  analyzeAudio,
  clockTime,
  convertAudio,
  decodeAudio,
  isAudioFile,
  outputName,
  rateLabel,
} from '../src/audio.js';

const log = [];
const pre = document.getElementById('log');
const push = (line) => {
  log.push(line);
  pre.textContent = log.join('\n');
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

const toasts = [];
window.addEventListener('filee-toast', (e) => toasts.push(String(e.detail)));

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
  if (str(12) !== 'fmt ' || str(36) !== 'data') throw new Error('faltan bloques fmt/data');
  return {
    channels: view.getUint16(22, true),
    rate: view.getUint32(24, true),
    bits: view.getUint16(34, true),
    dataBytes: view.getUint32(40, true),
    riffSize: view.getUint32(4, true),
    total: bytes.byteLength,
  };
}

const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;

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

async function run() {
  localStorage.clear();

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
    if (clockTime(3723) !== '1:02:03') throw new Error('clockTime(3723) = ' + clockTime(3723));
    if (rateLabel(44100) !== '44,1 kHz') throw new Error('rateLabel = ' + rateLabel(44100));
    return clockTime(221) + ' · ' + rateLabel(44100);
  });

  await step('nombre de salida', () => {
    if (outputName('cancion.mp3', 'mp3') !== 'cancion-convertido.mp3') throw new Error(outputName('cancion.mp3', 'mp3'));
    if (outputName('cancion.wav', 'mp3') !== 'cancion.mp3') throw new Error(outputName('cancion.wav', 'mp3'));
    return outputName('cancion.wav', 'mp3');
  });

  const wavBytes = makeWav();
  const wavFile = new File([wavBytes], 'tono.wav', { type: 'audio/wav' });

  await step('decodificar el WAV de prueba', async () => {
    const buffer = await decodeAudio(wavFile);
    if (!near(buffer.duration, 2, 0.05)) throw new Error('duración ' + buffer.duration);
    if (buffer.sampleRate !== 44100) throw new Error('frecuencia ' + buffer.sampleRate);
    if (buffer.numberOfChannels !== 2) throw new Error('canales ' + buffer.numberOfChannels);
    return `${buffer.duration.toFixed(3)} s · ${buffer.sampleRate} Hz · ${buffer.numberOfChannels} canales`;
  });

  await step('analizar: picos y volumen', async () => {
    const info = await analyzeAudio(wavFile);
    if (info.peaks.length !== 150) throw new Error('picos ' + info.peaks.length);
    if (!near(info.peak, 0.5, 0.02)) throw new Error('pico ' + info.peak);
    const silent = info.peaks.filter((p) => p > 0.01).length;
    if (silent < 140) throw new Error('pocos picos con señal: ' + silent);
    return `duración ${info.duration.toFixed(3)} s · pico ${info.peak.toFixed(3)}`;
  });

  await step('WAV → WAV conserva frecuencia, canales y tamaño', async () => {
    const out = await convertAudio(wavFile, { format: 'wav' });
    const bytes = new Uint8Array(await out.blob.arrayBuffer());
    const info = readWav(bytes);
    if (info.rate !== 44100) throw new Error('frecuencia ' + info.rate);
    if (info.channels !== 2) throw new Error('canales ' + info.channels);
    if (info.bits !== 16) throw new Error('bits ' + info.bits);
    if (info.dataBytes !== 44100 * 2 * 2 * 2) throw new Error('bytes de datos ' + info.dataBytes);
    if (info.riffSize !== info.total - 8) throw new Error('tamaño RIFF descuadrado');
    return `${info.total} bytes · ${info.rate} Hz · ${info.channels} canales`;
  });

  await step('WAV → MP3 128 kbps', async () => {
    const out = await convertAudio(wavFile, { format: 'mp3', bitrate: 128 });
    if (out.ext !== 'mp3') throw new Error('extensión ' + out.ext);
    if (out.blob.type !== 'audio/mpeg') throw new Error('tipo ' + out.blob.type);
    if (out.blob.size < 12000) throw new Error('demasiado pequeño: ' + out.blob.size);
    const decoded = await decodeAudio(new File([out.blob], 'tono.mp3', { type: 'audio/mpeg' }));
    if (!near(decoded.duration, 2, 0.15)) throw new Error('duración ' + decoded.duration);
    if (decoded.sampleRate !== 44100) throw new Error('frecuencia ' + decoded.sampleRate);
    return `${out.blob.size} bytes · vuelve a sonar ${decoded.duration.toFixed(2)} s`;
  });

  let mp3File = null;
  await step('MP3 → WAV (ida y vuelta)', async () => {
    const mp3 = await convertAudio(wavFile, { format: 'mp3', bitrate: 192 });
    mp3File = new File([mp3.blob], 'tono.mp3', { type: 'audio/mpeg' });
    const back = await convertAudio(mp3File, { format: 'wav' });
    const info = readWav(new Uint8Array(await back.blob.arrayBuffer()));
    if (info.rate !== 44100) throw new Error('frecuencia ' + info.rate);
    if (info.channels !== 2) throw new Error('canales ' + info.channels);
    return `${info.total} bytes · ${info.rate} Hz`;
  });

  await step('remuestreo a 22.050 Hz y mezcla a mono', async () => {
    const out = await convertAudio(wavFile, { format: 'wav', rate: '22050', channels: 'mono' });
    const info = readWav(new Uint8Array(await out.blob.arrayBuffer()));
    if (info.rate !== 22050) throw new Error('frecuencia ' + info.rate);
    if (info.channels !== 1) throw new Error('canales ' + info.channels);
    return `${info.rate} Hz · ${info.channels} canal · ${info.total} bytes`;
  });

  await step('MP3 a 48.000 Hz y estéreo', async () => {
    const out = await convertAudio(wavFile, { format: 'mp3', bitrate: 320, rate: '48000', channels: 'stereo' });
    if (out.sampleRate !== 48000) throw new Error('frecuencia ' + out.sampleRate);
    if (out.blob.size < 15000) throw new Error('tamaño ' + out.blob.size);
    return `${out.blob.size} bytes · ${out.sampleRate} Hz · ${out.channels} canales`;
  });

  await step('MP3 mono a 22.050 Hz', async () => {
    const out = await convertAudio(wavFile, { format: 'mp3', bitrate: 96, rate: '22050', channels: 'mono' });
    const decoded = await decodeAudio(new File([out.blob], 'mono.mp3', { type: 'audio/mpeg' }));
    if (decoded.numberOfChannels !== 1) throw new Error('canales ' + decoded.numberOfChannels);
    if (decoded.sampleRate !== 22050) throw new Error('frecuencia ' + decoded.sampleRate);
    return `${out.blob.size} bytes · ${decoded.numberOfChannels} canal · ${decoded.sampleRate} Hz`;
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
    const root = createRoot(document.getElementById('root'));
    root.render(React.createElement(App));
    await waitFor('Inicio', () => document.querySelector('.page-title')?.textContent === 'Inicio');
    return 'Inicio';
  });

  await step('soltar un audio en Inicio lleva a la sección Audio', async () => {
    const dt = new DataTransfer();
    dt.items.add(new File([makeWav()], 'desde-inicio.wav', { type: 'audio/wav' }));
    document.querySelector('.home-col-upload .dropzone').dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
    );
    await waitFor('sección Audio', () => document.querySelector('.page-title')?.textContent === 'Audio');
    await waitFor('ficha del audio', () => document.querySelectorAll('.audio-item').length === 1);
    await waitFor('onda dibujada', () => document.querySelectorAll('.audio-wave rect').length > 100);
    const sub = document.querySelector('.audio-sub').textContent;
    if (!sub.includes('0:02') || !sub.includes('44,1 kHz') || !sub.includes('Estéreo')) throw new Error('ficha: ' + sub);
    return sub;
  });

  await step('convertir a WAV desde la página Audio', async () => {
    const wavChoice = [...document.querySelectorAll('.audio-choice')].find((b) => b.textContent.includes('WAV'));
    wavChoice.click();
    await waitFor('WAV marcado', () => wavChoice.getAttribute('aria-pressed') === 'true');
    const button = document.querySelector('.audio-col-options .btn-primary');
    if (button.disabled) throw new Error('el botón está desactivado');
    button.click();
    await waitFor('resultado', () => !!document.querySelector('.audio-result'), 40000);
    const name = document.querySelector('.audio-result-name').textContent;
    if (!name.endsWith('.wav')) throw new Error('nombre ' + name);
    await waitFor('historial guardado', () => {
      const saved = JSON.parse(localStorage.getItem('filee-app-settings-v1') || '{}');
      return (saved.history || []).some((h) => h.file && h.file.endsWith('.wav'));
    });
    return name;
  });

  await step('convertir a MP3 desde la página Audio', async () => {
    const mp3Choice = [...document.querySelectorAll('.audio-choice')].find((b) => b.textContent.includes('MP3'));
    mp3Choice.click();
    await waitFor('MP3 marcado', () => mp3Choice.getAttribute('aria-pressed') === 'true');
    document.querySelector('.audio-col-options .btn-primary').click();
    await waitFor('resultado MP3', () => {
      const el = document.querySelector('.audio-result-name');
      return !!el && el.textContent.endsWith('.mp3');
    }, 40000);
    return document.querySelector('.audio-result-name').textContent;
  });

  await step('convertir dos audios a la vez (uno en ZIP)', async () => {
    const dt = new DataTransfer();
    dt.items.add(new File([makeWav({ seconds: 1, rate: 22050, channels: 1 })], 'segundo.wav', { type: 'audio/wav' }));
    document.querySelector('.audio-drop').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    await waitFor('dos audios', () => document.querySelectorAll('.audio-item').length === 2);
    await waitFor('segundo leído', () => document.querySelectorAll('.audio-item .audio-wave').length === 2);
    document.querySelector('.audio-col-options .btn-primary').click();
    await waitFor('dos resultados', () => document.querySelectorAll('.audio-result-row').length === 2, 60000);
    const rows = [...document.querySelectorAll('.audio-result-name')].map((el) => el.textContent);
    if (!rows.every((name) => name.endsWith('.mp3'))) throw new Error(rows.join(' | '));
    return rows.join(' + ');
  });

  await step('sin avisos de error', () => {
    const bad = toasts.filter((t) => /no puede|error|fall|no soport/i.test(t));
    if (bad.length) throw new Error(bad.join(' / '));
    return toasts.length ? 'avisos: ' + toasts.join(' / ') : 'ninguno';
  });

  if (mp3File) push('     (MP3 de ida y vuelta: ' + mp3File.size + ' bytes)');
  push('FIN');
  await fetch('/report', { method: 'POST', body: log.join('\n') });
  document.title = 'DONE';
}

run().catch(async (err) => {
  push('FAIL :: ' + (err && (err.stack || err.message || err)));
  push('avisos: ' + (toasts.length ? toasts.join(' / ') : 'ninguno'));
  try {
    await fetch('/report', { method: 'POST', body: log.join('\n') });
  } catch {
    /* nada */
  }
  document.title = 'DONE';
});
