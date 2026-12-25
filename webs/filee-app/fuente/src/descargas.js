/**
 * Puente con la cola de Descargas (apps/descargas) para YouTube, Instagram y
 * TikTok. El vídeo lo baja el worker del PC con yt-dlp y Filee lo recibe como
 * un File normal (después se prepara y se convierte igual que cualquier otro).
 *
 * La sesión es la de Descargas (cookie de /apps/descargas/). La contraseña se
 * envía a auth.php, que es quien la valida; aquí no se guarda.
 */

export const DESCARGA_API = '/apps/descargas/api.php';
export const DESCARGA_AUTH = '/apps/descargas/auth.php';
export const DESCARGA_APP = '/apps/descargas/';

const MAX_WAIT_MS = 10 * 60 * 1000;
const POLL_MS = 1800;

const MIME_BY_EXT = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  flac: 'audio/flac',
};

export class DescargasAuthError extends Error {
  constructor(message = 'Inicia sesión en Descargas para bajar vídeos.') {
    super(message);
    this.name = 'DescargasAuthError';
    this.code = 'auth';
  }
}

/** Qué red es: «youtube», «instagram», «tiktok» o '' si no es una de ellas. */
export function socialPlatform(raw) {
  let url;
  try {
    url = new URL(String(raw || '').trim());
  } catch {
    return '';
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtube-nocookie.com' || host.endsWith('.youtube-nocookie.com')) {
    return 'youtube';
  }
  if (host === 'instagram.com' || host.endsWith('.instagram.com') || host === 'instagr.am' || host.endsWith('.instagr.am')) {
    return 'instagram';
  }
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com') || host.endsWith('.tiktokv.com')) {
    return 'tiktok';
  }
  return '';
}

function abortError() {
  return new DOMException('Cancelado', 'AbortError');
}

/** Espera cancelable para el sondeo. */
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/** POST JSON a la API de Descargas valida (success, errores y 401). */
async function descargasRequest(action, payload, signal) {
  let res;
  try {
    res = await fetch(`${DESCARGA_API}?action=${encodeURIComponent(action)}`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('No se pudo conectar con la cola de Descargas. Comprueba la conexión e inténtalo otra vez.');
  }
  const data = await readJson(res);
  if (res.status === 401) throw new DescargasAuthError();
  if (!data) throw new Error('La cola de Descargas devolvió una respuesta ilegible.');
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `La cola de Descargas respondió ${res.status}.`);
  }
  return data;
}

/** Inicia sesión en Descargas con la contraseña de acceso (la valida auth.php). */
export async function loginDescargas(password, signal) {
  let res;
  try {
    res = await fetch(DESCARGA_AUTH, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: new URLSearchParams({ password: String(password || '') }).toString(),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('No se pudo conectar con Descargas. Comprueba la conexión e inténtalo otra vez.');
  }
  const data = await readJson(res);
  if (!res.ok || !data || data.auth !== true) {
    throw new Error(data?.error || 'No se pudo iniciar sesión en Descargas.');
  }
  return true;
}

function progressText(job) {
  if (job.status === 'queued') return 'En cola en Descargas…';
  if (job.status !== 'running') return '';
  const pct = Math.max(0, Math.min(100, Number(job.percent) || 0));
  if (pct > 0) return `Descargando en el PC… ${Math.round(pct)} %`;
  const stage = String(job.stage || '').trim();
  return stage ? `Descargando en el PC… (${stage})` : 'Descargando en el PC…';
}

/**
 * Encola la URL en Descargas, espera al worker del PC y devuelve los ficheros
 * como File de Filee. Lanza DescargasAuthError si no hay sesión en Descargas.
 *
 * @param {string} raw URL de YouTube, Instagram o TikTok
 * @param {{signal?: AbortSignal, onProgress?: (texto: string) => void}} opciones
 * @returns {Promise<{files: File[], title: string, jobId: string}>}
 */
export async function queueSocialDownload(raw, { signal, onProgress } = {}) {
  const platform = socialPlatform(raw);
  if (!platform) throw new Error('Ese enlace no es de YouTube, Instagram ni TikTok.');

  const data = await descargasRequest(
    'add',
    {
      url: String(raw).trim(),
      mode: 'video',
      quality: '1080',
      format: 'mp4',
      playlist: false,
      subir_web: true,
      en_casa: false,
      fuente: platform,
    },
    signal,
  );
  const jobId = data?.job?.id;
  if (!jobId) throw new Error('La cola de Descargas no devolvió el identificador del trabajo.');
  onProgress?.('En cola en Descargas…');

  const started = Date.now();
  let job = null;
  for (;;) {
    await sleep(POLL_MS, signal);
    const status = await descargasRequest('status', { job_id: jobId }, signal);
    job = status.job;
    if (!job) throw new Error('Descargas no encuentra el trabajo.');
    if (job.status === 'done') break;
    if (job.status === 'error') throw new Error(job.error || 'No se pudo descargar el vídeo.');
    if (job.status === 'cancelled') throw new Error('La descarga se canceló en Descargas.');
    if (job.status === 'paused') {
      throw new Error('La descarga está en pausa en Descargas. Reanúdala desde la app de Descargas y vuelve a probar.');
    }
    if (Date.now() - started > MAX_WAIT_MS) {
      throw new Error('La descarga sigue en la cola de Descargas. Puedes ver cómo va en la app de Descargas.');
    }
    const text = progressText(job);
    if (text) onProgress?.(text);
  }

  const files = (Array.isArray(job.files) ? job.files : []).filter((f) => f && f.id && !f.local);
  if (!files.length) {
    const parcial = (Array.isArray(job.files) ? job.files : []).some((f) => f && f.local);
    throw new Error(
      parcial
        ? 'El vídeo se bajó al PC pero no está en la web de Descargas. Vuelve a intentarlo desde Descargas.'
        : 'Descargas terminó pero no devolvió ningún archivo para Filee.',
    );
  }

  onProgress?.('Copiando el archivo a Filee…');
  const salida = [];
  for (const f of files) {
    let res;
    try {
      res = await fetch(`${DESCARGA_API}?action=download&item=${encodeURIComponent(f.id)}`, {
        credentials: 'same-origin',
        cache: 'no-store',
        signal,
      });
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      throw new Error('No se pudo descargar el archivo de Descargas. Comprueba la conexión.');
    }
    if (res.status === 401) throw new DescargasAuthError();
    if (!res.ok) throw new Error(`No se pudo descargar el archivo de Descargas (${res.status}).`);
    const blob = await res.blob();
    if (!blob.size) throw new Error('Descargas devolvió un archivo vacío.');
    const ext = String(f.ext || '').toLowerCase();
    const nombre = f.filename || f.title || `video.${ext || 'mp4'}`;
    salida.push(new File([blob], nombre, { type: MIME_BY_EXT[ext] || '', lastModified: Date.now() }));
  }
  return { files: salida, title: String(job.title || ''), jobId };
}
