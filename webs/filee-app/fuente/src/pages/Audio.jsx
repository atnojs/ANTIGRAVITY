import { useEffect, useRef, useState } from 'react';
import Icon from '../icons.jsx';
import { Button, Field, Pill, Select, Switch } from '../ui.jsx';
import { useSettings } from '../state.jsx';
import { downloadBlob, humanSize } from '../convert.js';
import { zipFiles } from '../docs.js';
import {
  AUDIO_ACCEPT,
  AUDIO_OUTPUTS,
  analyzeAudio,
  channelLabel,
  clockTime,
  convertAudio,
  isAudioFile,
  outputName,
  rateLabel,
} from '../audio.js';
import { takeAudioFiles } from '../audioInbox.js';

const BITRATES = [
  { value: '96', label: '96 kbps · voz y notas' },
  { value: '128', label: '128 kbps · estándar' },
  { value: '192', label: '192 kbps · buena calidad' },
  { value: '256', label: '256 kbps · alta' },
  { value: '320', label: '320 kbps · la máxima' },
];

const RATES = [
  { value: 'auto', label: 'Como el archivo (recomendada)' },
  { value: '48000', label: '48.000 Hz' },
  { value: '44100', label: '44.100 Hz' },
  { value: '32000', label: '32.000 Hz' },
  { value: '22050', label: '22.050 Hz' },
  { value: '16000', label: '16.000 Hz' },
];

const CHANNELS = [
  { value: 'auto', label: 'Como el archivo' },
  { value: 'stereo', label: 'Estéreo (2 canales)' },
  { value: 'mono', label: 'Mono (1 canal)' },
];

const toast = (text) => window.dispatchEvent(new CustomEvent('filee-toast', { detail: text }));

const extOf = (name) => (String(name || '').match(/\.([a-z0-9]+)$/i)?.[1] || '').toUpperCase();

function Waveform({ peaks, label }) {
  return (
    <svg className="audio-wave" viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" role="img" aria-label={label}>
      {peaks.map((value, i) => {
        const height = Math.max(2, Math.min(100, value * 100));
        return <rect key={i} x={i + 0.1} y={(100 - height) / 2} width={0.8} height={height} />;
      })}
    </svg>
  );
}

export default function AudioPage() {
  const { settings, set, addHistory } = useSettings();
  const [items, setItems] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);
  const input = useRef(null);

  const format = settings.audioFormat === 'wav' ? 'wav' : 'mp3';

  const addFiles = (list) => {
    const files = Array.from(list || []);
    if (!files.length) return;
    const audios = files.filter(isAudioFile);
    if (!audios.length) {
      toast('En «Audio» solo se admiten audios: MP3, WAV, OGG, FLAC, M4A…');
      return;
    }
    if (audios.length < files.length) {
      toast(`${files.length - audios.length} archivo(s) que no son audio se han omitido.`);
    }
    setResult(null);
    const added = audios.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      name: file.name,
      size: file.size,
      info: null,
      error: null,
    }));
    setItems((current) => [...current, ...added]);

    added.forEach(async (item) => {
      const patch = (data) => setItems((current) => current.map((x) => (x.id === item.id ? { ...x, ...data } : x)));
      try {
        patch({ info: await analyzeAudio(item.file) });
      } catch (err) {
        patch({ error: String(err?.message || err) });
      }
    });
  };

  // Un audio soltado en Inicio llega aquí al cambiar de sección.
  useEffect(() => {
    const incoming = takeAudioFiles();
    if (incoming.length) addFiles(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const convert = async () => {
    if (!items.length || busy) return;
    const options = {
      format,
      bitrate: settings.audioBitrate,
      rate: settings.audioRate,
      channels: settings.audioChannels,
      normalize: settings.audioNormalize,
    };
    setBusy({ progress: 0, label: 'Leyendo…' });
    setResult(null);
    const outputs = [];
    const step = 100 / items.length;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const base = i * step;
      setBusy({ progress: Math.round(base), label: `Generando ${item.name}…` });
      try {
        const out = await convertAudio(item.file, {
          ...options,
          onProgress: (progress) =>
            setBusy({
              progress: Math.round(base + (progress / 100) * step),
              label: `Codificando ${item.name}…`,
            }),
        });
        outputs.push({ ...out, name: outputName(item.name, out.ext), source: item.name });
      } catch (err) {
        toast(`${item.name}: ${err?.message || err}`);
      }
    }

    setBusy(null);
    if (!outputs.length) return;

    if (outputs.length === 1) {
      downloadBlob(outputs[0].blob, outputs[0].name);
    } else {
      const zip = await zipFiles(outputs.map((o) => ({ name: o.name, blob: o.blob })));
      downloadBlob(zip, `audio-${format}.zip`);
    }

    setResult({ items: outputs, target: format });
    outputs.forEach((o) =>
      addHistory({
        type: o.ext,
        title: `Convertido a ${o.ext.toUpperCase()}`,
        file: o.name,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        ok: true,
        real: true,
        size: o.blob.size,
      }),
    );
    toast(
      outputs.length === 1
        ? `Listo: ${outputs[0].name}`
        : `${outputs.length} audios convertidos a ${format.toUpperCase()}`,
    );
  };

  return (
    <>
      <h1 className="page-title">Audio</h1>
      <p className="lead-line">
        Cambia el formato de tus audios eligiendo la salida: MP3 (ocupa poco) o WAV (sin pérdida). Se leen MP3, WAV, OGG, FLAC, M4A, AAC y AIFF.
        Todo ocurre en tu navegador: el archivo no se sube a ningún servidor.
      </p>

      <div className="audio-grid">
        <section className="card audio-col" aria-label="Audios preparados">
          <h2 className="audio-col-title">Tus audios</h2>
          <div
            className={`dropzone audio-drop${dragging ? ' is-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
          >
            <span className="drop-icon">
              <Icon name="music" />
            </span>
            <div className="drop-copy">
              <p className="drop-title">Suelta audios aquí</p>
              <p className="drop-sub">MP3, WAV, OGG, FLAC, M4A, AAC, AIFF · varios a la vez</p>
            </div>
            <button type="button" className="drop-link" onClick={() => input.current?.click()}>
              Elegir archivo
            </button>
            <input
              ref={input}
              type="file"
              accept={AUDIO_ACCEPT}
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {items.length === 0 ? (
            <p className="pending-empty">
              De momento no hay ningún audio. Suelta uno y aparecerá aquí con su duración, su frecuencia y su onda.
            </p>
          ) : (
            <>
              <ul className="audio-list">
                {items.map((item) => (
                  <li className="audio-item" key={item.id}>
                    <div className="audio-item-top">
                      <div className="audio-meta">
                        <span className="audio-name" title={item.name}>
                          {item.name}
                        </span>
                        <span className="audio-sub">
                          {extOf(item.name) || 'Audio'}
                          {item.info && !item.info.skipped
                            ? ` · ${clockTime(item.info.duration)} · ${rateLabel(item.info.sampleRate)} · ${channelLabel(item.info.channels)}`
                            : ''}{' '}
                          · {humanSize(item.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Quitar ${item.name}`}
                        onClick={() => setItems((current) => current.filter((x) => x.id !== item.id))}
                      >
                        <Icon name="close" />
                      </button>
                    </div>
                    {item.error ? (
                      <p className="audio-error">{item.error}</p>
                    ) : item.info?.skipped ? (
                      <p className="audio-loading">Archivo largo: se convierte igual, pero no se dibuja la onda.</p>
                    ) : item.info ? (
                      <Waveform peaks={item.info.peaks} label={`Onda de ${item.name}, ${clockTime(item.info.duration)}`} />
                    ) : (
                      <p className="audio-loading">Leyendo el audio…</p>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" className="link-btn audio-clear" onClick={() => setItems([])}>
                Vaciar la lista
              </button>
            </>
          )}
        </section>

        <section className="card audio-col audio-col-options" aria-label="Formato de salida">
          <h2 className="audio-col-title">Formato de salida</h2>
          <div className="audio-choices" role="group" aria-label="Formato de salida">
            {AUDIO_OUTPUTS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`audio-choice${format === option.id ? ' is-active' : ''}`}
                aria-pressed={format === option.id}
                onClick={() => set({ audioFormat: option.id })}
              >
                <strong>{option.label}</strong>
                <small>{option.note}</small>
              </button>
            ))}
          </div>

          {format === 'mp3' ? (
            <Field label="Calidad" htmlFor="audio-bitrate" hint="Más kbps es mejor sonido y también más peso.">
              <Select
                id="audio-bitrate"
                value={String(settings.audioBitrate)}
                onChange={(v) => set({ audioBitrate: Number(v) })}
                options={BITRATES}
                width="100%"
              />
            </Field>
          ) : (
            <p className="field-hint audio-wav-hint">El WAV no se comprime: guarda el audio tal cual, en PCM de 16 bits.</p>
          )}

          <Field label="Frecuencia de muestreo" htmlFor="audio-rate" hint="Si dudas, deja «Como el archivo».">
            <Select
              id="audio-rate"
              value={String(settings.audioRate)}
              onChange={(v) => set({ audioRate: v })}
              options={RATES}
              width="100%"
            />
          </Field>

          <Field label="Canales" htmlFor="audio-channels">
            <Select
              id="audio-channels"
              value={String(settings.audioChannels)}
              onChange={(v) => set({ audioChannels: v })}
              options={CHANNELS}
              width="100%"
            />
          </Field>

          <Field hint="Sube el pico al máximo sin distorsión; útil si el audio se oye bajo.">
            <Switch
              checked={!!settings.audioNormalize}
              onChange={(value) => set({ audioNormalize: value })}
              label="Igualar el volumen (normalizar)"
            />
          </Field>

          <Button variant="primary" icon="music" disabled={!items.length || !!busy} onClick={convert}>
            {busy ? 'Convirtiendo…' : `Convertir a ${format.toUpperCase()}`}
          </Button>

          {busy ? (
            <div
              className="progress audio-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={busy.progress}
              aria-label="Progreso de la conversión"
            >
              <span style={{ width: `${busy.progress}%` }} />
              <em>
                {busy.progress} % · {busy.label}
              </em>
            </div>
          ) : null}

          {result ? (
            <div className="audio-result">
              <p className="audio-result-title">
                Listo · {result.items.length === 1 ? '1 archivo' : `${result.items.length} archivos`} en {result.target.toUpperCase()}
              </p>
              {result.items.map((out) => (
                <div className="audio-result-row" key={out.name}>
                  <span className="audio-result-name" title={out.name}>
                    {out.name}
                  </span>
                  <span className="audio-result-size">{humanSize(out.blob.size)}</span>
                  <Button variant="ghost" icon="download" onClick={() => downloadBlob(out.blob, out.name)}>
                    Descargar
                  </Button>
                </div>
              ))}
              <p className="field-hint">
                {result.items.length > 1 ? 'También se han descargado juntos en un ZIP. ' : ''}
                Cada conversión queda apuntada en «Conversiones recientes», en Inicio.
              </p>
            </div>
          ) : null}
        </section>
      </div>

      <div className="audio-notes">
        <div>
          <p className="audio-notes-title">Se puede leer</p>
          <div className="audio-chips">
            {['MP3', 'WAV', 'OGG', 'Opus', 'FLAC', 'M4A', 'AAC', 'AIFF'].map((name) => (
              <Pill key={name} tone="muted">
                {name}
              </Pill>
            ))}
          </div>
        </div>
        <div>
          <p className="audio-notes-title">Se puede generar</p>
          <div className="audio-chips">
            {AUDIO_OUTPUTS.map((option) => (
              <Pill key={option.id} tone="accent">
                {option.label}
              </Pill>
            ))}
          </div>
        </div>
      </div>

      <p className="foot-note">
        <Icon name="music" /> El audio se decodifica y se vuelve a codificar en tu equipo. Los formatos que dependen de un motor externo de la app de escritorio
        (FLAC, OGG, M4A) solo se pueden leer aquí, no generar.
      </p>
    </>
  );
}
