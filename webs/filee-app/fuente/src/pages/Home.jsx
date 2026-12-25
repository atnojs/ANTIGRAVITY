import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../icons.jsx';
import { Button, Empty, Select } from '../ui.jsx';
import { useSettings } from '../state.jsx';
import { CONVERTIBLE, FORMAT_GROUPS, MAX_SEGMENTS, PROFILES } from '../profiles.js';
import {
  AUDIO_FORMAT_IDS,
  analyzeAudio,
  channelLabel,
  clockTime,
  convertAudio,
  MEDIA_ACCEPT,
  mediaKind,
  outputName,
  rateLabel,
} from '../audio.js';
import { TEXT_FORMATS, docxTextPages, isTextFile, pdfTextPages, textFromFile, textKindOf, textPreview, textTo } from '../text.js';
import Waveform from '../components/Waveform.jsx';
import { fileFromUrl, nameFromUrl } from '../urlfile.js';
import { DESCARGA_APP, DescargasAuthError, loginDescargas, queueSocialDownload, socialPlatform } from '../descargas.js';

import {
  canvasBlobOf,
  convertImage,
  downloadBlob,
  humanSize,
  icoFromCanvas,
  makePreview,
  toCanvas,
} from '../convert.js';
import {
  canvasesToDocx,
  canvasesToPdf,
  docxPreview,
  docxToCanvases,
  fileKind,
  imageToDocx,
  openPdf,
  pdfPreview,
  pdfToCanvases,
  pdfToDocx,
  zipFiles,
} from '../docs.js';

const PLATFORM_LABEL = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok' };

/** Nombre visible de una URL en «Preparados» (el definitivo llega al traerla). */
function linkTitle(urlObj, platform) {
  if (!platform) return nameFromUrl(urlObj);
  const parts = urlObj.pathname.split('/').filter(Boolean);
  let id = '';
  if (platform === 'youtube') {
    if (urlObj.hostname.replace(/^www\./, '') === 'youtu.be') id = parts[0] || '';
    else if (parts[0] === 'watch') id = urlObj.searchParams.get('v') || '';
    else if (['shorts', 'embed', 'live', 'v'].includes(parts[0] || '')) id = parts[1] || '';
  } else {
    id = parts[parts.length - 1] || '';
  }
  return `Vídeo de ${PLATFORM_LABEL[platform]}${id ? ` · ${id}` : ''}`;
}

/** Tipo aproximado por el nombre (para saber qué formatos vale antes de bajarla). */
function kindFromLinkName(name) {
  const probe = { name, type: '' };
  const kind = mediaKind(probe) || (isTextFile(probe) ? 'text' : fileKind(probe));
  return kind === 'other' ? 'remote' : kind;
}

const TYPE_LABEL = {
  svg: 'SVG',
  pdf: 'PDF',
  png: 'PNG',
  jpg: 'JPG',
  webp: 'WEBP',
  avif: 'AVIF',
  ico: 'ICO',
  docx: 'DOCX',
  mp3: 'MP3',
  wav: 'WAV',
  aiff: 'AIFF',
  flac: 'FLAC',
  ogg: 'OGG',
  m4a: 'M4A',
  aac: 'AAC',
  error: 'ERR',
};

const KIND_LABEL = { image: 'Imagen', pdf: 'PDF', docx: 'DOCX', audio: 'Audio', video: 'Vídeo', text: 'Texto' };

/** Formatos de audio que se generan en el navegador (en minúsculas). */
const AUDIO_FORMATS = new Set(AUDIO_FORMAT_IDS);

/** Familia de cada formato, para cambiar de perfil al soltar un archivo. */
const DOC_FORMATS = new Set(['PDF', 'DOCX', 'TXT', 'MD', 'HTML', 'EPUB']);
const IMAGE_FORMATS = new Set(['JPG', 'PNG', 'WEBP', 'AVIF', 'ICO']);

const BITRATES = [
  { value: '96', label: '96 kbps' },
  { value: '128', label: '128 kbps' },
  { value: '192', label: '192 kbps' },
  { value: '256', label: '256 kbps' },
  { value: '320', label: '320 kbps' },
];

const AUDIO_RATES = [
  { value: 'auto', label: 'Como el archivo' },
  { value: '48000', label: '48.000 Hz' },
  { value: '44100', label: '44.100 Hz' },
  { value: '32000', label: '32.000 Hz' },
  { value: '22050', label: '22.050 Hz' },
  { value: '16000', label: '16.000 Hz' },
];

const AUDIO_CHANNELS = [
  { value: 'auto', label: 'Como el archivo' },
  { value: 'stereo', label: 'Estéreo (2 canales)' },
  { value: 'mono', label: 'Mono (1 canal)' },
];

const point = (r, deg) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)];

function segmentPath(a0, a1, ro, ri) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = point(ro, a0);
  const [x1, y1] = point(ro, a1);
  const [x2, y2] = point(ri, a1);
  const [x3, y3] = point(ri, a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${ro} ${ro} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${ri} ${ri} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}

function toast(text) {
  window.dispatchEvent(new CustomEvent('filee-toast', { detail: text }));
}

/** Nombre sin extensión. */
const baseName = (name) => String(name || 'archivo').replace(/\.[^.]+$/, '');

/** Salidas de imagen a partir de una o varias páginas. */
async function imageOutputs(canvases, base, fmt) {
  if (fmt === 'ico') {
    const blob = await icoFromCanvas(canvases[0]);
    return [{ blob, name: `${base}.ico`, type: 'ico' }];
  }
  const mime = fmt === 'jpg' ? 'image/jpeg' : `image/${fmt}`;
  const pages = [];
  for (let i = 0; i < canvases.length; i++) {
    const blob = await canvasBlobOf(canvases[i], mime, fmt === 'jpg' ? 0.92 : undefined);
    if (!blob) throw new Error(`El navegador no puede generar ${fmt.toUpperCase()}`);
    pages.push({ blob, name: canvases.length > 1 ? `${base}-pagina-${i + 1}.${fmt}` : `${base}.${fmt}` });
  }
  if (pages.length === 1) return [{ blob: pages[0].blob, name: pages[0].name, type: fmt }];
  const zip = await zipFiles(pages);
  return [{ blob: zip, name: `${base}-${fmt}.zip`, type: fmt }];
}

export default function Home() {
  const { settings, addHistory, set, toggleFormat } = useSettings();
  const [pending, setPending] = useState([]);
  const [query, setQuery] = useState('');
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState(null);
  const [converting, setConverting] = useState(null);
  const [lastDone, setLastDone] = useState(null);
  const [preview, setPreview] = useState(null);
  /** Zoom de la vista previa: escala y desplazamiento en píxeles. */
  const [zoom, setZoom] = useState({ scale: 1, x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [urlText, setUrlText] = useState('');
  const [urlBusy, setUrlBusy] = useState(false);
  const [urlError, setUrlError] = useState('');
  /** Descargas (YouTube/Instagram/TikTok) pide sesión: se enseña su login aquí mismo. */
  const [urlLogin, setUrlLogin] = useState(false);
  const [urlPassword, setUrlPassword] = useState('');
  const [urlProgress, setUrlProgress] = useState('');
  const urlAbort = useRef(null);
  /** Formato que se estaba convirtiendo cuando Descargas pidió iniciar sesión. */
  const urlRetry = useRef(null);
  const input = useRef(null);
  const blobs = useRef(new Map());
  const lightbox = useRef(null);
  const lightboxImg = useRef(null);
  const panStart = useRef(null);

  // Si se sale de Inicio con una descarga en curso, se corta el sondeo.
  useEffect(() => () => urlAbort.current?.abort(), []);

  // Al aparecer el login de Descargas, el foco va a la contraseña.
  useEffect(() => {
    if (!urlLogin) return undefined;
    const t = setTimeout(() => document.getElementById('url-password')?.focus(), 0);
    return () => clearTimeout(t);
  }, [urlLogin]);

  const profile = PROFILES.find((p) => p.id === settings.profile) || PROFILES[0];
  // Sólo los formatos marcados en «Perfil» llegan al círculo, y en el orden del perfil.
  const checked = settings.profileFormats?.[profile.id] ?? profile.formats;
  const formats = useMemo(() => profile.formats.filter((f) => checked.includes(f)).slice(0, MAX_SEGMENTS), [profile, checked]);
  const full = formats.length >= MAX_SEGMENTS;

  /** Una fila de formato con su interruptor; en «Predeterminado» hay muchas. */
  const renderFormatRow = (f) => {
    const on = formats.includes(f);
    const blocked = !on && full;
    return (
      <button
        key={f}
        type="button"
        className={`format-row${on ? ' is-on' : ''}${blocked ? ' is-blocked' : ''}`}
        aria-pressed={on}
        aria-disabled={blocked || undefined}
        title={blocked ? `El círculo admite ${MAX_SEGMENTS} formatos: quita uno para añadir este` : undefined}
        onClick={() => {
          if (blocked) {
            toast(`El círculo admite ${MAX_SEGMENTS} formatos: quita uno para añadir «${f}».`);
            return;
          }
          toggleFormat(profile.id, f);
        }}
      >
        <span>{f}</span>
        <span className={`switch${on ? ' is-on' : ''}`} aria-hidden="true">
          <span className="switch-track">
            <span className="switch-knob" />
          </span>
        </span>
      </button>
    );
  };

  const segments = useMemo(() => {
    const step = 360 / Math.max(formats.length, 1);
    return formats.map((name, i) => {
      const a0 = i * step + 1.2;
      const a1 = (i + 1) * step - 1.2;
      return { name, d: segmentPath(a0, a1, 104, 56), mid: (a0 + a1) / 2 };
    });
  }, [formats]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return settings.history;
    return settings.history.filter((h) => `${h.title} ${h.file} ${h.type}`.toLowerCase().includes(q));
  }, [settings.history, query]);

  /* ── Vista previa ampliable: rueda para acercar, arrastrar para mover ── */
  const clampZoom = (value) => Math.min(6, Math.max(1, value));

  /** Limita el desplazamiento para que la imagen no se pierda de vista. */
  const limitPan = (next) => {
    const img = lightboxImg.current;
    if (!img || next.scale <= 1) return { scale: next.scale, x: 0, y: 0 };
    const maxX = ((next.scale - 1) * img.offsetWidth) / 2;
    const maxY = ((next.scale - 1) * img.offsetHeight) / 2;
    return { ...next, x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) };
  };

  /** Acerca o aleja alrededor del centro de la imagen (botones y teclas). */
  function zoomBy(factor) {
    setZoom((z) => limitPan({ ...z, scale: clampZoom(z.scale * factor) }));
  }

  /** Doble clic en la vista: tamaño normal o 2× en el punto pulsado. */
  const toggleZoomAt = (e) => {
    if (e.target.closest('button')) return;
    e.stopPropagation();
    if (zoom.scale > 1) {
      setZoom({ scale: 1, x: 0, y: 0 });
      return;
    }
    const img = lightboxImg.current;
    if (!img) return;
    const box = img.getBoundingClientRect();
    const cx = e.clientX - (box.left + box.width / 2);
    const cy = e.clientY - (box.top + box.height / 2);
    setZoom(limitPan({ scale: 2, x: -cx, y: -cy }));
  };

  const startPan = (e) => {
    if (zoom.scale <= 1 || e.button !== 0) return;
    if (e.target.closest('button')) return;
    panStart.current = { px: e.clientX, py: e.clientY, x: zoom.x, y: zoom.y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPanning(true);
  };

  const movePan = (e) => {
    const start = panStart.current;
    if (!start) return;
    setZoom((z) => limitPan({ ...z, x: start.x + (e.clientX - start.px), y: start.y + (e.clientY - start.py) }));
  };

  const endPan = () => {
    panStart.current = null;
    setPanning(false);
  };

  // El zoom arranca limpio en cada vista previa y la rueda amplía sobre el cursor.
  useEffect(() => {
    setZoom({ scale: 1, x: 0, y: 0 });
    setPanning(false);
    panStart.current = null;
  }, [preview]);

  // Si la ficha cambia (por ejemplo, al terminar de leer el audio), la vista
  // previa abierta se actualiza; y si la quitan de la lista, se cierra.
  useEffect(() => {
    if (!preview) return;
    const current = pending.find((item) => item.id === preview.id);
    if (!current) {
      setPreview(null);
      return;
    }
    if (current !== preview) setPreview(current);
  }, [pending, preview]);

  useEffect(() => {
    const el = lightbox.current;
    if (!preview || !el) return;
    const onWheel = (e) => {
      e.preventDefault();
      setZoom((z) => {
        const scale = clampZoom(z.scale * Math.exp(-e.deltaY * 0.0018));
        if (scale === z.scale) return z;
        if (scale === 1) return { scale: 1, x: 0, y: 0 };
        const img = lightboxImg.current;
        const box = (img || lightbox.current)?.getBoundingClientRect();
        if (!box) return z;
        // El rect ya está transformado: su centro es el centro del diseño más
        // (x, y), así que se deshace el desplazamiento para anclar el cursor.
        const cx = e.clientX - (box.left + box.width / 2 - z.x);
        const cy = e.clientY - (box.top + box.height / 2 - z.y);
        return limitPan({ scale, x: cx - ((cx - z.x) * scale) / z.scale, y: cy - ((cy - z.y) * scale) / z.scale });
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.removeEventListener('wheel', onWheel);
      document.body.style.overflow = previous;
    };
  }, [preview]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setPreview(null);
      else if (e.key === '+' || e.key === '=') zoomBy(1.3);
      else if (e.key === '-') zoomBy(1 / 1.3);
      else if (e.key === '0') setZoom({ scale: 1, x: 0, y: 0 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  /** Cambia el perfil activo si no tiene ningún formato de la familia que llega. */
  const ajustarPerfil = (kinds) => {
    const total = kinds.length;
    if (!total) return;
    const audios = kinds.filter((k) => k === 'audio' || k === 'video').length;
    const docs = kinds.filter((k) => k === 'pdf' || k === 'docx' || k === 'text').length;
    const imagenes = kinds.filter((k) => k === 'image').length;
    const hayVideo = kinds.includes('video');
    const marcados = (settings.profileFormats?.[settings.profile] ?? []).map((f) => String(f).toUpperCase());
    const familia = (set) => marcados.some((f) => set.has(f));
    if (audios === total && settings.profile !== 'audio' && !familia(AUDIO_FORMATS)) {
      set({ profile: 'audio' });
      toast(hayVideo ? 'Perfil cambiado a «Audio»: del vídeo se saca el audio.' : 'Perfil cambiado a «Audio»: elige el formato en el círculo.');
    } else if (docs === total && settings.profile !== 'doc' && !familia(DOC_FORMATS)) {
      set({ profile: 'doc' });
      toast('Perfil cambiado a «Documentos»: elige el formato en el círculo.');
    } else if (imagenes === total && settings.profile !== 'image' && !familia(IMAGE_FORMATS)) {
      set({ profile: 'image' });
      toast('Perfil cambiado a «Imágenes».');
    }
  };

  /* ── Preparar: no se convierte nada todavía ───────────────────── */
  const addFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const accepted = files
      .map((f) => ({ file: f, kind: mediaKind(f) || (isTextFile(f) ? 'text' : fileKind(f)) }))
      .filter((x) => x.kind !== 'other');
    const rejected = files.length - accepted.length;
    if (!accepted.length) {
      toast('Formatos admitidos: imágenes (JPG, PNG, WEBP, AVIF, ICO…), PDF, DOCX, TXT, MD, HTML, EPUB, audio y vídeo (del vídeo se saca el audio).');
      return;
    }
    if (rejected) toast(`${rejected} archivo(s) con formato no admitido se han omitido.`);

    // El perfil se ajusta solo si el activo no tiene ningún formato de la familia
    // de lo que acabas de soltar (audio/vídeo, documentos o imágenes).
    ajustarPerfil(accepted.map((x) => x.kind));

    setLastDone(null);
    setPending((list) => [
      ...list,
      ...accepted.map(({ file: f, kind }) => ({
        id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 7)}`,
        file: f,
        name: f.name,
        size: f.size,
        kind,
        pages: null,
        dims: null,
        preview: null,
        audio: null,
        doc: null,
      })),
    ]);

    accepted.forEach(async ({ file: f, kind }) => {
      const patch = (data) => setPending((list) => list.map((it) => (it.file === f ? { ...it, ...data } : it)));
      try {
        if (kind === 'image') {
          const { dataUrl, width, height } = await makePreview(f);
          patch({ preview: dataUrl, dims: `${width}×${height}`, pages: 1 });
        } else if (kind === 'pdf') {
          const { dataUrl, width, height, pages } = await pdfPreview(f);
          patch({ preview: dataUrl, dims: `${width}×${height}`, pages });
        } else if (kind === 'docx') {
          const { dataUrl, width, height, pages } = await docxPreview(await f.arrayBuffer());
          patch({ preview: dataUrl, dims: `${width}×${height}`, pages: pages || 1 });
        } else if (kind === 'audio' || kind === 'video') {
          patch({ audio: await analyzeAudio(f) });
        } else if (kind === 'text') {
          const docKind = textKindOf(f);
          const { pages, title } = await textFromFile(f, docKind);
          patch({ doc: { kind: docKind, title, preview: textPreview(pages) }, pages: pages.length });
        }
      } catch (err) {
        toast(`No se pudo leer ${f.name}: ${err?.message || err}`);
      }
    });
  };

  /* ── Pegar una URL: se queda en «Preparados» sin bajarse hasta elegir formato ── */
  const onUrlSubmit = async (e) => {
    e.preventDefault();
    if (urlBusy) return;

    // Descargas pidió sesión al intentar convertir una URL: se entra y se repite.
    if (urlLogin) {
      if (!urlPassword) {
        setUrlError('Escribe la contraseña de acceso de Descargas.');
        return;
      }
      setUrlError('');
      setUrlBusy(true);
      try {
        await loginDescargas(urlPassword);
        setUrlLogin(false);
        setUrlPassword('');
        const reintento = urlRetry.current;
        urlRetry.current = null;
        setUrlBusy(false);
        if (reintento) await convertAll(reintento);
      } catch (err) {
        setUrlError(err?.message || 'No se pudo iniciar sesión en Descargas.');
      } finally {
        setUrlBusy(false);
      }
      return;
    }

    const raw = urlText.trim();
    if (!raw) return; // doble Enter/clic después de preparar: el campo ya está vacío
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      setUrlError('La URL no es válida. Escribe una dirección completa que empiece por http:// o https://.');
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      setUrlError('Solo se admiten direcciones http:// o https://.');
      return;
    }
    if (pending.some((p) => p.url === raw && !p.file)) {
      toast('Esa URL ya está en «Preparados».');
      return;
    }

    const platform = socialPlatform(raw);
    const name = linkTitle(parsed, platform);
    const kind = platform ? 'video' : kindFromLinkName(name);

    setPending((list) => [
      ...list,
      {
        id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: raw,
        platform: platform || null,
        file: null,
        name,
        size: null,
        kind,
        pages: null,
        dims: null,
        preview: null,
        audio: null,
        doc: null,
      },
    ]);
    if (kind !== 'remote') ajustarPerfil([kind]);
    setUrlText('');
    setUrlError('');
    setUrlProgress('');
    setLastDone(null);
    toast(
      platform
        ? 'URL preparada: elige un formato en el círculo; solo se descarga lo convertido.'
        : 'URL preparada: elige un formato en el círculo para traerla y convertirla.',
    );
  };

  /** Convierte un elemento preparado al formato pedido. */
  const convertItem = async (item, format) => {
    const fmt = format.toLowerCase();
    const base = baseName(item.name);

    if (item.kind === 'audio' || item.kind === 'video') {
      const out = await convertAudio(item.file, {
        format: fmt,
        bitrate: settings.audioBitrate,
        rate: settings.audioRate,
        channels: settings.audioChannels,
        normalize: settings.audioNormalize,
      });
      return [{ blob: out.blob, name: outputName(item.name, out.ext), type: out.ext }];
    }

    if (item.kind === 'image') {
      if (fmt === 'docx') {
        const canvas = await toCanvas(item.file, null);
        return [{ blob: await imageToDocx(canvas), name: `${base}.docx`, type: 'docx' }];
      }
      const { blob, ext } = await convertImage(item.file, format);
      return [{ blob, name: `${base}.${ext}`, type: ext }];
    }

    if (item.kind === 'text') {
      const docKind = item.doc?.kind || textKindOf(item.file);
      const { pages, title } = await textFromFile(item.file, docKind);
      const blob = await textTo(pages, title, fmt);
      return [{ blob, name: `${base}.${fmt}`, type: fmt }];
    }

    if (item.kind === 'pdf') {
      if (fmt === 'pdf') return [{ blob: item.file, name: `${base}.pdf`, type: 'pdf' }];
      const doc = await openPdf(item.file);
      try {
        if (fmt === 'docx') {
          return [{ blob: await pdfToDocx(doc), name: `${base}.docx`, type: 'docx' }];
        }
        if (TEXT_FORMATS.has(fmt)) {
          const pages = await pdfTextPages(doc);
          if (!pages.flat().join('').trim()) throw new Error('Este PDF no tiene texto seleccionable (parece escaneado).');
          return [{ blob: await textTo(pages, base, fmt), name: `${base}.${fmt}`, type: fmt }];
        }
        const canvases = await pdfToCanvases(doc, 2200);
        return await imageOutputs(canvases, base, fmt);
      } finally {
        try {
          doc.destroy?.();
        } catch {
          /* nada */
        }
      }
    }

    if (TEXT_FORMATS.has(fmt)) {
      const pages = await docxTextPages(await item.file.arrayBuffer());
      if (!pages.flat().join('').trim()) throw new Error('El .docx no tiene texto.');
      return [{ blob: await textTo(pages, base, fmt), name: `${base}.${fmt}`, type: fmt }];
    }

    // .docx
    if (fmt === 'docx') return [{ blob: item.file, name: `${base}.docx`, type: 'docx' }];
    const canvases = await docxToCanvases(await item.file.arrayBuffer(), 2200);
    if (fmt === 'pdf') {
      return [{ blob: await canvasesToPdf(canvases), name: `${base}.pdf`, type: 'pdf' }];
    }
    return await imageOutputs(canvases, base, fmt);
  };

  /** Trae una URL de «Preparados» (solo al elegir formato) y la vuelve un archivo normal. */
  const resolverRemoto = async (item, signal) => {
    let incoming;
    let cleaned = true;
    if (item.platform) {
      const result = await queueSocialDownload(item.url, { signal, onProgress: setUrlProgress });
      incoming = result.files;
      cleaned = result.cleaned !== false;
    } else {
      incoming = [await fileFromUrl(item.url)];
    }
    const file = incoming[0];
    if (!file) throw new Error('No se pudo traer el archivo de la URL.');
    if (!cleaned) toast('El archivo se trajo, pero no se pudo borrar el original de Descargas. Revísalo en Descargas.');

    const kind = mediaKind(file) || (isTextFile(file) ? 'text' : fileKind(file));
    if (kind === 'other') {
      throw new Error(
        'Esa URL no devuelve un formato que Filee pueda convertir. Prueba con una imagen, PDF, DOCX, TXT/MD/HTML/EPUB, audio o vídeo.',
      );
    }

    // La URL ya es un archivo de verdad: se sustituye el hueco por el archivo normal
    // (con su vista previa y su onda). Se puede reconvertir sin volver a bajarlo.
    setPending((list) => list.filter((x) => x.id !== item.id));
    addFiles(incoming);
    return {
      id: item.id,
      file,
      name: file.name,
      size: file.size,
      kind,
      pages: null,
      dims: null,
      preview: null,
      audio: null,
      doc: null,
    };
  };

  /* ── Convertir al elegir formato en el menú ───────────────────── */
  const convertAll = async (format) => {
    if (!pending.length || converting || !formats.length) return;
    const fmt = format.toLowerCase();
    const audioTarget = AUDIO_FORMATS.has(fmt);
    const textTarget = TEXT_FORMATS.has(fmt);
    if (!audioTarget && !CONVERTIBLE.has(format)) {
      toast(`${format} lo convierte la app de escritorio; en el navegador no está disponible.`);
      return;
    }
    const rechazar = (kind, nombre) => {
      const esAudio = kind === 'audio' || kind === 'video';
      if (esAudio && !audioTarget) {
        toast(kind === 'video' ? `${nombre}: del vídeo solo se puede sacar el audio en el navegador.` : `${nombre}: «${format}» no es un formato de audio.`);
        return true;
      }
      if (!esAudio && audioTarget) {
        toast(`${nombre}: «${format}» es un formato de audio.`);
        return true;
      }
      if (kind === 'image' && textTarget) {
        toast(`${nombre}: de una imagen no se puede sacar texto (haría falta OCR).`);
        return true;
      }
      // Solo el texto plano se limita a documentos: PDF y DOCX también salen a imagen (JPG, PNG…).
      if (kind === 'text' && !textTarget && fmt !== 'pdf' && fmt !== 'docx') {
        toast(`${nombre}: «${format}» no es un formato de documento.`);
        return true;
      }
      return false;
    };

    setConverting(format);
    setLastDone(null);
    const results = [];
    for (const item of pending) {
      let active = item;
      if (item.url && !item.file) {
        // Las URL no se bajan al añadirlas: se traen justo aquí, al elegir formato.
        if (item.kind !== 'remote' && rechazar(item.kind, item.name)) continue;
        setUrlError('');
        urlAbort.current?.abort();
        const controller = new AbortController();
        urlAbort.current = controller;
        try {
          active = await resolverRemoto(item, controller.signal);
        } catch (err) {
          // Abortado = se ha salido de Inicio a mitad: se corta todo el bucle.
          if (err?.name === 'AbortError') break;
          if (err?.code === 'auth' || err instanceof DescargasAuthError) {
            urlRetry.current = format;
            setUrlLogin(true);
            setUrlError(
              'Para convertir vídeos de YouTube, Instagram o TikTok, Filee usa la cola de Descargas. Escribe la contraseña de acceso para iniciar sesión.',
            );
          } else {
            const mensaje = err?.message || 'No se pudo traer la URL.';
            setUrlError(mensaje);
            toast(mensaje);
          }
          continue;
        } finally {
          if (urlAbort.current === controller) {
            urlAbort.current = null;
            setUrlProgress('');
          }
        }
        if (rechazar(active.kind, active.name)) continue;
      } else if (rechazar(active.kind, active.name)) {
        continue;
      }
      try {
        const out = await convertItem(active, format);
        for (const r of out) {
          blobs.current.set(r.name, r.blob);
          results.push({ name: r.name, type: r.type, size: r.blob.size });
        }
      } catch (err) {
        toast(String(err?.message || err));
      }
    }
    // El archivo se queda preparado: se puede volver a convertir a otro formato.
    setConverting(null);
    if (!results.length) return;
    setLastDone(results[0].name);

    results.forEach((r) =>
      addHistory({
        type: r.type,
        title: r.type === 'pdf' ? 'PDF' : `Convertido a ${r.type.toUpperCase()}`,
        file: r.name,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        ok: true,
        real: true,
        size: r.size,
      }),
    );

    if (results.length === 1) {
      downloadBlob(blobs.current.get(results[0].name), results[0].name);
      toast(`Listo: ${results[0].name}`);
    } else {
      const zip = await zipFiles(results.map((r) => ({ name: r.name, blob: blobs.current.get(r.name) })));
      const zipName = `filee-${fmt}.zip`;
      downloadBlob(zip, zipName);
      toast(`${results.length} archivos convertidos a ${format}: ${zipName}`);
    }
  };

  return (
    <>
      <h1 className="page-title">Inicio</h1>

      <div className="home-grid">
        {/* ── Zona izquierda: subida + miniatura ─────────────────── */}
        <section className="home-col home-col-upload" aria-label="Archivo">
          <div
            className={`dropzone${dragging ? ' is-over' : ''}`}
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
              <Icon name="upload" />
            </span>
            <div className="drop-copy">
              <p className="drop-title">Suelta archivos aquí</p>
              <p className="drop-sub">Imágenes, PDF, DOCX, TXT/MD/HTML/EPUB, audio y vídeo (del vídeo se saca el audio) · o mantén Ctrl mientras arrastras</p>
            </div>
            <button type="button" className="drop-link" onClick={() => input.current?.click()}>
              Elegir archivo
            </button>
            <input
              ref={input}
              type="file"
              accept={`image/*,.pdf,.docx,.txt,.md,.markdown,.html,.htm,.epub,text/plain,text/markdown,text/html,application/epub+zip,${MEDIA_ACCEPT},application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document`}
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          <form className={`url-form${urlLogin ? ' is-login' : ''}`} onSubmit={onUrlSubmit} noValidate aria-busy={urlBusy}>
            <label className="field-label" htmlFor="file-url">
              O pega la URL de un archivo o de un vídeo
            </label>
            <div className="url-row">
              <input
                id="file-url"
                className="input url-input"
                type="url"
                inputMode="url"
                placeholder="https://…"
                autoComplete="off"
                spellCheck={false}
                value={urlText}
                onChange={(e) => {
                  setUrlText(e.target.value);
                  if (urlError) setUrlError('');
                }}
                aria-describedby={urlLogin ? 'file-url-help url-login-help' : 'file-url-help'}
                aria-invalid={urlError ? 'true' : undefined}
                disabled={urlBusy}
              />
              <button type="submit" className="btn url-submit" disabled={urlBusy}>
                {urlBusy ? 'Entrando…' : urlLogin ? 'Entrar y convertir' : 'Preparar URL'}
              </button>
            </div>
            <p className="url-help" id="file-url-help">
              La URL se queda en «Preparados» <strong>sin bajarse</strong>. Elige un formato en el círculo y entonces se trae y se convierte: solo se descarga el resultado. Los vídeos de YouTube, Instagram y TikTok van por la cola de Descargas.
            </p>
            {urlLogin ? (
              <div className="url-login">
                <label className="field-label" htmlFor="url-password">
                  Contraseña de acceso de Descargas
                </label>
                <input
                  id="url-password"
                  className="input"
                  type="password"
                  autoComplete="current-password"
                  value={urlPassword}
                  onChange={(e) => {
                    setUrlPassword(e.target.value);
                    if (urlError) setUrlError('');
                  }}
                  disabled={urlBusy}
                  aria-describedby="url-login-help"
                />
                <p className="url-help" id="url-login-help">
                  La misma contraseña de acceso de la web. Se valida en Descargas y no se guarda en Filee.{' '}
                  <a href={DESCARGA_APP} target="_blank" rel="noopener noreferrer">
                    Abrir Descargas
                  </a>
                  {' · '}
                  <button
                    type="button"
                    className="link-btn url-login-cancel"
                    onClick={() => {
                      setUrlLogin(false);
                      setUrlPassword('');
                      urlRetry.current = null;
                      setUrlError('');
                    }}
                  >
                    Cancelar
                  </button>
                </p>
              </div>
            ) : null}
            {urlProgress ? (
              <p className="url-progress" role="status" aria-live="polite">
                {urlProgress}
              </p>
            ) : null}
            {urlError ? (
              <p className="url-error" role="alert">
                {urlError}
              </p>
            ) : null}
          </form>

          {pending.length === 0 ? (
            <p className="pending-empty">
              El archivo que sueltes aparecerá aquí y no se tocará hasta que elijas un formato. Si pegas una URL también se queda aquí, sin bajarse, hasta que elijas el formato. Se admiten imágenes, PDF, DOCX, TXT, MD, HTML, EPUB, audio y vídeo (del vídeo se saca el audio).
            </p>
          ) : (
            <ul className="pending-list">
              {pending.map((p) => {
                const remoto = Boolean(p.url && !p.file);
                return (
                  <li key={p.id} className={`pending-card${remoto ? ' is-remote' : ''}`}>
                    <button
                      type="button"
                      className={`pending-figure${remoto ? ' is-remote' : ''}${!remoto && (p.kind === 'audio' || p.kind === 'video') ? ' is-audio' : ''}${!remoto && p.kind === 'text' ? ' is-text' : ''}`}
                      onClick={() =>
                        remoto ? toast('Elige un formato en el menú circular para traerla y convertirla.') : setPreview(p)
                      }
                      aria-label={remoto ? `${p.name}: elige un formato para traerla y convertirla` : `Ver ${p.name} en grande`}
                    >
                      {remoto ? (
                        <span className="pending-remote">
                          <Icon name="external" />
                          <span>URL preparada · elige un formato para traerla y convertirla</span>
                        </span>
                      ) : p.kind === 'text' ? (
                        p.doc && p.doc.preview ? (
                          <pre className="pending-text">{p.doc.preview}</pre>
                        ) : (
                          <span className="pending-loading">Leyendo el texto…</span>
                        )
                      ) : p.kind === 'audio' || p.kind === 'video' ? (
                        p.audio ? (
                          p.audio.skipped ? (
                            <span className="pending-loading">Audio largo: no se dibuja la onda</span>
                          ) : (
                            <Waveform peaks={p.audio.peaks} label={`Onda de ${p.name}`} />
                          )
                        ) : (
                          <span className="pending-loading">Leyendo el audio…</span>
                        )
                      ) : p.preview ? (
                        <img src={p.preview} alt={p.name} />
                      ) : (
                        <span className="pending-loading">Preparando vista previa…</span>
                      )}
                    </button>
                    <div className="pending-bar">
                      <div className="pending-meta">
                        <span className="pending-name" title={p.name}>
                          {p.name}
                        </span>
                        <span className="pending-sub">
                          {remoto ? (
                            <>URL · sin descargar · elige un formato en el círculo</>
                          ) : (
                            <>
                              {p.doc?.kind ? p.doc.kind.toUpperCase() : KIND_LABEL[p.kind] || 'Archivo'}
                              {p.pages && p.pages > 1 ? ` · ${p.pages} páginas` : ''}
                              {p.kind === 'audio' || p.kind === 'video'
                                ? p.audio && p.audio.duration
                                  ? ` · ${clockTime(p.audio.duration)} · ${rateLabel(p.audio.sampleRate)} · ${channelLabel(p.audio.channels)}`
                                  : ''
                                : ''}{' '}
                              · {humanSize(p.size)}
                              {p.dims ? ` · ${p.dims}` : ''}
                            </>
                          )}
                        </span>
                      </div>
                      <button type="button" className="icon-btn" aria-label={`Quitar ${p.name}`} onClick={() => setPending((list) => list.filter((x) => x.id !== p.id))}>
                        <Icon name="close" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {pending.length > 1 ? (
            <button type="button" className="link-btn pending-clear" onClick={() => setPending([])}>
              Vaciar la lista
            </button>
          ) : null}
        </section>

        {/* ── Zona central: perfil activo ────────────────────────── */}
        <section className="home-col home-col-profile" aria-label="Perfil activo">
          <h2 className="home-col-title">Perfil</h2>
          <label className="field-label" htmlFor="home-profile">
            Perfil activo
          </label>
          <Select id="home-profile" value={profile.id} onChange={(v) => set({ profile: v })} options={PROFILES.map((p) => ({ value: p.id, label: p.label }))} width="100%" />
          <div className={`format-list${profile.id === 'default' ? ' is-catalog' : ''}`} role="group" aria-label="Formatos del menú circular">
            <p className="field-label">Formatos del menú circular</p>
            {profile.id === 'default'
              ? FORMAT_GROUPS.map((group) => (
                  <div className="format-group" key={group.id}>
                    <p className="format-group-title">{group.label}</p>
                    {group.formats.map(renderFormatRow)}
                  </div>
                ))
              : profile.formats.map(renderFormatRow)}
          </div>
          {profile.id === 'audio' ? (
            <div className="audio-options" role="group" aria-label="Opciones del audio">
              <p className="field-label">Opciones del audio</p>
              <label className="audio-option-label" htmlFor="home-audio-bitrate">
                Calidad
              </label>
              <Select id="home-audio-bitrate" value={String(settings.audioBitrate)} onChange={(v) => set({ audioBitrate: Number(v) })} options={BITRATES} width="100%" />
              <label className="audio-option-label" htmlFor="home-audio-rate">
                Frecuencia
              </label>
              <Select id="home-audio-rate" value={String(settings.audioRate)} onChange={(v) => set({ audioRate: v })} options={AUDIO_RATES} width="100%" />
              <label className="audio-option-label" htmlFor="home-audio-channels">
                Canales
              </label>
              <Select id="home-audio-channels" value={String(settings.audioChannels)} onChange={(v) => set({ audioChannels: v })} options={AUDIO_CHANNELS} width="100%" />
              <button
                type="button"
                className={`format-row audio-normalize${settings.audioNormalize ? ' is-on' : ''}`}
                aria-pressed={!!settings.audioNormalize}
                onClick={() => set({ audioNormalize: !settings.audioNormalize })}
              >
                <span>Igualar el volumen</span>
                <span className={`switch${settings.audioNormalize ? ' is-on' : ''}`} aria-hidden="true">
                  <span className="switch-track">
                    <span className="switch-knob" />
                  </span>
                </span>
              </button>
              <p className="home-col-note muted audio-note">OGG, M4A y AAC necesitan WebCodecs (Chrome o Edge).</p>
            </div>
          ) : null}
          <p className="home-col-note">
            {formats.length
              ? profile.id === 'default'
                ? `${formats.length} de ${MAX_SEGMENTS} en el círculo · hay ${FORMAT_GROUPS.reduce((n, g) => n + g.formats.length, 0)} formatos: desliza la lista.`
                : `${formats.length === 1 ? '1 formato marcado' : `${formats.length} formatos marcados`} · el círculo de la derecha los muestra. Pulsa uno para convertir.`
              : 'Ningún formato marcado: el círculo está vacío. Marca en la lista los formatos que quieras ver.'}
          </p>
          {profile.id === 'default' && full ? (
            <p className="home-col-note muted">El círculo admite {MAX_SEGMENTS}: quita uno para añadir otro.</p>
          ) : null}
          <p className="home-col-note muted">
            {pending.length ? `${pending.length} archivo(s) listos.` : 'Sin archivos preparados.'}
          </p>
        </section>

        {/* ── Zona derecha: menú circular ────────────────────────── */}
        <section className={`home-col home-col-menu${pending.length ? ' is-active' : ''}`} aria-label="Menú circular">
          <h2 className="home-col-title">Menú circular</h2>
          <div className="menu-stage">
            <svg viewBox="-120 -120 240 240" className="menu-svg" role="group" aria-label={`Formatos de ${profile.label}`}>
              <circle className="menu-back" r="112" />
              {!segments.length ? <circle className="menu-empty" r="96" /> : null}
              {segments.map((s, i) => (
                <g
                  key={s.name}
                  className={`menu-seg${hover === i ? ' is-hover' : ''}${converting === s.name ? ' is-busy' : ''}`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => convertAll(s.name)}
                  role="button"
                  tabIndex={pending.length && !converting && formats.length ? 0 : -1}
                  aria-label={`Convertir a ${s.name}`}
                  aria-disabled={!pending.length || !!converting || !formats.length}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      convertAll(s.name);
                    }
                  }}
                >
                  <path d={s.d} />
                  <text transform={`translate(${point(80, s.mid)[0].toFixed(1)} ${point(80, s.mid)[1].toFixed(1)})`}>{s.name}</text>
                </g>
              ))}
              <circle className="menu-hub" r="52" />
              <text className="menu-hub-title" x="0" y="-4">
                {converting ? 'Convirtiendo' : profile.label}
              </text>
              <text className="menu-hub-hint" x="0" y="12">
                {converting ? converting : formats.length ? `${formats.length} formatos` : 'sin formatos'}
              </text>
            </svg>
          </div>
          <p className="menu-hint">
            {converting
              ? 'Generando el archivo…'
              : !formats.length
                ? 'Marca formatos en «Perfil» y aparecerán aquí.'
                : pending.length
                  ? lastDone
                    ? `Listo: ${lastDone}. El archivo sigue preparado: pulsa otro formato para volver a convertirlo.`
                    : 'Pasa el ratón por una porción para resaltarla y pulsa para convertir.'
                  : 'Cuando prepares un archivo, el menú se activa.'}
          </p>
        </section>
      </div>

      <div className="section-row">
        <h2 className="section-title">Conversiones recientes</h2>
        <Button
          variant="ghost"
          disabled={!settings.history.length}
          onClick={() => {
            set({ history: [] });
            toast('Historial borrado');
          }}
        >
          Borrar
        </Button>
      </div>

      <div className="search">
        <Icon name="search" />
        <input type="search" placeholder="Buscar" aria-label="Buscar en el historial" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {items.length === 0 ? (
        <Empty icon="clock" title={query ? 'Ningún resultado para esa búsqueda.' : 'Todavía no hay conversiones.'}>
          {query ? null : <p className="empty-sub">Prepara un archivo, elige un formato en el menú circular y aparecerá aquí.</p>}
        </Empty>
      ) : (
        <ul className="history">
          {items.map((h) => (
            <li key={h.id} className="history-item">
              <span className={`badge badge-${h.type}`}>{TYPE_LABEL[h.type] || h.type.toUpperCase()}</span>
              <div className="history-main">
                <span className="history-title">{h.title}</span>
                <span className="history-meta">
                  {h.file} <i>·</i> {h.time}
                  {h.size ? (
                    <>
                      {' '}
                      <i>·</i> {humanSize(h.size)}
                    </>
                  ) : null}
                </span>
              </div>
              {h.ok ? <Icon name="check" className="history-ok" /> : null}
              <div className="history-actions">
                <button type="button" className="icon-btn" aria-label="Abrir con" onClick={() => toast('En la app de escritorio se elige el programa con el que abrir.')}>
                  <Icon name="external" />
                </button>
                <Button variant="ghost" icon="folderOpen" onClick={() => toast('La carpeta del archivo solo existe en la app de escritorio.')}>
                  Abrir carpeta
                </Button>
                <Button
                  variant="ghost"
                  icon="undo"
                  onClick={() => {
                    set({ history: settings.history.filter((x) => x.id !== h.id) });
                    toast('Entrada retirada del historial');
                  }}
                >
                  Deshacer
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="foot-note">La conversión se ejecuta en tu navegador: los archivos no salen de este equipo.</p>

      {preview ? (
        <div
          className={`lightbox${panning ? ' is-panning' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={`Vista previa de ${preview.name}`}
          onClick={() => setPreview(null)}
        >
          <figure
            className="lightbox-figure"
            ref={lightbox}
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={toggleZoomAt}
            onPointerDown={startPan}
            onPointerMove={movePan}
            onPointerUp={endPan}
            onPointerCancel={endPan}
          >
            {preview.kind === 'text' ? (
              preview.doc?.preview ? (
                <pre className="lightbox-text">{preview.doc.preview}</pre>
              ) : (
                <span className="pending-loading">Leyendo el texto…</span>
              )
            ) : preview.kind === 'audio' || preview.kind === 'video' ? (
              <div
                ref={lightboxImg}
                className={`lightbox-wave${zoom.scale > 1 ? ' is-zoomed' : ''}`}
                style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }}
              >
                {preview.audio && preview.audio.peaks ? (
                  <Waveform peaks={preview.audio.peaks} label={`Onda de ${preview.name}`} className="audio-wave audio-wave-big" />
                ) : (
                  <span className="pending-loading">{preview.audio?.skipped ? 'Audio largo: no se dibuja la onda' : 'Leyendo el audio…'}</span>
                )}
              </div>
            ) : preview.preview ? (
              <img
                ref={lightboxImg}
                className={`lightbox-img${zoom.scale > 1 ? ' is-zoomed' : ''}`}
                src={preview.preview}
                alt={preview.name}
                draggable={false}
                style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }}
              />
            ) : null}
            <figcaption>
              <span>
                {preview.name}
                {preview.pages && preview.pages > 1 ? ` · ${preview.pages} páginas` : ''}
                {preview.kind === 'text' && preview.doc ? ` · ${preview.doc.kind.toUpperCase()}` : ''}
                {preview.kind === 'audio' || preview.kind === 'video' ? (
                  preview.audio && preview.audio.duration
                    ? ` · ${clockTime(preview.audio.duration)} · ${rateLabel(preview.audio.sampleRate)} · ${channelLabel(preview.audio.channels)}`
                    : ''
                ) : null}
                {preview.dims ? ` · ${preview.dims}` : ''}
              </span>
              <div className="lightbox-tools">
                <button type="button" className="icon-btn" aria-label="Alejar" title="Alejar (rueda hacia abajo)" onClick={() => zoomBy(1 / 1.3)}>
                  <Icon name="minus" />
                </button>
                <span className="lightbox-zoom" aria-live="polite">
                  {Math.round(zoom.scale * 100)}%
                </span>
                <button type="button" className="icon-btn" aria-label="Acercar" title="Acercar (rueda hacia arriba)" onClick={() => zoomBy(1.3)}>
                  <Icon name="plus" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Tamaño normal"
                  title="Tamaño normal (doble clic)"
                  onClick={() => setZoom({ scale: 1, x: 0, y: 0 })}
                >
                  <Icon name="undo" />
                </button>
                <button type="button" className="icon-btn" aria-label="Cerrar la vista previa" onClick={() => setPreview(null)}>
                  <Icon name="close" />
                </button>
              </div>
            </figcaption>
            <p className="lightbox-hint">Rueda del ratón: ampliar · arrastrar: mover · doble clic: tamaño normal · Esc: cerrar</p>
          </figure>
        </div>
      ) : null}
    </>
  );
}
