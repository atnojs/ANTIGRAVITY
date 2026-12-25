/**
 * Traer un archivo desde una URL pública para prepararlo en Filee.
 * La descarga la hace el navegador (fetch + CORS); no hay proxy ni se sube nada
 * a un servidor. Si la web de origen no permite CORS, se explica con claridad.
 */

export const MAX_URL_BYTES = 200 * 1024 * 1024;
const TIMEOUT_MS = 60000;

const EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'text/x-markdown': 'md',
  'text/html': 'html',
  'application/xhtml+xml': 'html',
  'application/epub+zip': 'epub',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/x-flac': 'flac',
  'audio/aac': 'aac',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aiff': 'aiff',
  'audio/x-aiff': 'aiff',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-matroska': 'mkv',
  'video/x-msvideo': 'avi',
  'video/x-ms-wmv': 'wmv',
  'video/x-flv': 'flv',
  'video/3gpp': '3gp',
  'video/mpeg': 'mpg',
  'video/ogg': 'ogv',
  'video/x-m4v': 'm4v',
};

/** Extensión razonable según el Content-Type, o cadena vacía si no se conoce. */
export function extensionForMime(type) {
  const clean = String(type || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  return EXT_BY_MIME[clean] || '';
}

function safeName(name) {
  return String(name || '')
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f<>:"|?*]/g, '_')
    .trim();
}

function decodePart(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Nombre del archivo anunciado en Content-Disposition (filename* o filename). */
export function nameFromDisposition(header) {
  if (!header) return '';
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star) return safeName(decodePart(star[1].trim().replace(/^"|"$/g, '')));
  const plain = /filename\s*=\s*"([^"]+)"/i.exec(header) || /filename\s*=\s*([^;]+)/i.exec(header);
  if (plain) return safeName(decodePart(plain[1].trim().replace(/^"|"$/g, '')));
  return '';
}

/** Último tramo de la ruta de la URL, o el host si la ruta no trae nombre. */
export function nameFromUrl(url) {
  const part = url.pathname.split('/').filter(Boolean).pop() || '';
  const name = safeName(decodePart(part));
  return name || safeName(url.hostname.replace(/^www\./, '')) || 'archivo';
}

/**
 * Descarga la URL y devuelve un File listo para `addFiles`.
 * Lanza Error con un mensaje en español que se puede mostrar tal cual.
 */
export async function fileFromUrl(raw, { timeoutMs = TIMEOUT_MS } = {}) {
  const input = String(raw || '').trim();
  if (!input) throw new Error('Pega la URL de un archivo.');
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error('La URL no es válida. Escribe una dirección completa que empiece por http:// o https://.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Solo se admiten direcciones http:// o https://.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res;
    try {
      res = await fetch(url.href, { signal: controller.signal, credentials: 'omit', redirect: 'follow' });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('La URL tardó demasiado en responder. Inténtalo otra vez.');
      }
      throw new Error(
        'No se pudo descargar esa URL. Puede que la web de origen no permita el acceso desde el navegador (CORS) o que la dirección no responda; descarga el archivo y suéltalo aquí, o pega un enlace directo que permita CORS.',
      );
    }

    if (!res.ok) {
      throw new Error(`La URL respondió ${res.status}${res.statusText ? ` ${res.statusText}` : ''}.`);
    }
    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > MAX_URL_BYTES) {
      throw new Error('El archivo de esa URL supera los 200 MB y no se puede traer.');
    }

    const blob = await res.blob();
    if (!blob.size) throw new Error('La URL no devolvió ningún archivo.');
    if (blob.size > MAX_URL_BYTES) {
      throw new Error('El archivo de esa URL supera los 200 MB y no se puede traer.');
    }

    const mime = String(res.headers.get('content-type') || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const fromHeader = nameFromDisposition(res.headers.get('content-disposition'));
    let name = fromHeader || nameFromUrl(url);
    const ext = extensionForMime(mime);
    if (ext && !/\.[a-zA-Z0-9]{1,8}$/.test(name)) name = `${name}.${ext}`;
    const type = mime && mime !== 'application/octet-stream' ? mime : '';
    return new File([blob], name, { type, lastModified: Date.now() });
  } catch (err) {
    // El timeout también puede saltar mientras se lee el cuerpo (res.blob()).
    if (err?.name === 'AbortError') {
      throw new Error('La URL tardó demasiado en responder. Inténtalo otra vez.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
