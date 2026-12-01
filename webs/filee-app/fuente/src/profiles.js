// Catálogo de formatos y perfiles del menú circular.
// El perfil «Predeterminado» puede llevar cualquier formato de los demás perfiles.

/** Todos los formatos de la réplica, agrupados para poder elegirlos. */
export const FORMAT_GROUPS = [
  { id: 'image', label: 'Imágenes', formats: ['JPG', 'PNG', 'WEBP', 'AVIF', 'ICO'] },
  { id: 'doc', label: 'Documentos', formats: ['PDF', 'DOCX', 'TXT', 'MD', 'HTML', 'EPUB'] },
  { id: 'video', label: 'Vídeo', formats: ['MP4', 'WEBM', 'MKV', 'GIF'] },
  { id: 'audio', label: 'Audio', formats: ['MP3', 'WAV', 'AIFF', 'FLAC', 'OGG', 'M4A', 'AAC'] },
];

/** Todos los formatos, sin repetir y en el orden de los grupos. */
export const ALL_FORMATS = FORMAT_GROUPS.flatMap((group) => group.formats);

/** El círculo admite hasta este número de porciones. */
export const MAX_SEGMENTS = 12;

/** Formatos que trae marcados el perfil «Predeterminado» de fábrica. */
const DEFAULT_FORMATS = ['JPG', 'PNG', 'WEBP', 'PDF', 'DOCX', 'AVIF', 'ICO'];

export const PROFILES = [
  { id: 'default', label: 'Predeterminado', formats: ALL_FORMATS, initial: DEFAULT_FORMATS },
  { id: 'image', label: 'Imágenes', formats: ['PNG', 'JPG', 'WEBP', 'AVIF', 'ICO', 'PDF'] },
  { id: 'doc', label: 'Documentos', formats: ['PDF', 'DOCX', 'TXT', 'MD', 'HTML', 'EPUB'] },
  { id: 'video', label: 'Vídeo', formats: ['MP4', 'WEBM', 'MKV', 'GIF', 'MP3'] },
  { id: 'audio', label: 'Audio', formats: ['MP3', 'WAV', 'AIFF', 'FLAC', 'OGG', 'M4A', 'AAC'] },
];

/** Formatos que esta réplica puede generar de verdad en el navegador. */
export const CONVERTIBLE = new Set(['JPG', 'PNG', 'WEBP', 'PDF', 'ICO', 'AVIF', 'DOCX', 'TXT', 'MD', 'HTML', 'EPUB']);
