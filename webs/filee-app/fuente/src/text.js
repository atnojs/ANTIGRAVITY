// Documentos de texto: leer PDF, DOCX, TXT, MD, HTML y EPUB, y escribir
// TXT, MD, HTML, EPUB, DOCX y PDF. Todo dentro del navegador.

import { canvasesToPdf, buildDocx } from './docs.js';

export const TEXT_FORMATS = new Set(['txt', 'md', 'html', 'epub']);

const TEXT_EXT = /\.(txt|text|md|markdown|html|htm|xhtml|epub)$/i;

const extOf = (name) => (String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || '').toLowerCase();

/** Extensión de texto reconocida (txt, md, html, epub) o cadena vacía. */
export function textKindOf(file) {
  const ext = extOf(file?.name) || extOf(file?.type?.split('/').pop());
  if (ext === 'txt' || ext === 'text') return 'txt';
  if (ext === 'md' || ext === 'markdown') return 'md';
  if (ext === 'html' || ext === 'htm' || ext === 'xhtml') return 'html';
  if (ext === 'epub') return 'epub';
  return '';
}

export function isTextFile(file) {
  return TEXT_EXT.test(String(file?.name || ''));
}

/* ── leer ────────────────────────────────────────────────────────── */

const normalize = (text) =>
  String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+$/gm, '');

const toParagraphs = (text) =>
  normalize(text)
    .split('\n')
    .map((line) => line.trim())
    .filter((line, index, all) => line || (index > 0 && all[index - 1]));

/** Texto de un HTML: primero se marcan los saltos y luego se quitan las etiquetas. */
export function htmlToText(html) {
  const clean = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|section|article|blockquote|pre)>/gi, '\n');
  const holder = document.createElement('div');
  holder.innerHTML = clean;
  return holder.textContent || '';
}

/** Páginas de párrafos de un PDF (una lista por página). */
export async function pdfTextPages(doc) {
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const lines = [];
    for (const item of content.items || []) {
      const text = item.str;
      if (!text) continue;
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;
      const h = Math.abs(item.transform?.[3] ?? 10) || 10;
      let line = lines.find((l) => Math.abs(l.y - y) <= Math.max(1.5, h * 0.35));
      if (!line) {
        line = { y, parts: [] };
        lines.push(line);
      }
      line.parts.push({ x, text });
    }
    lines.sort((a, b) => b.y - a.y);
    const paragraphs = lines
      .map((l) =>
        l.parts
          .sort((a, b) => a.x - b.x)
          .map((p) => p.text)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter(Boolean);
    pages.push(paragraphs);
  }
  return pages;
}

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

/** Páginas de párrafos de un .docx (leyendo word/document.xml). */
export async function docxTextPages(bytes) {
  const { unzipSync } = await import('fflate');
  const files = unzipSync(new Uint8Array(bytes));
  const xml = files['word/document.xml'];
  if (!xml) throw new Error('El .docx no tiene texto legible.');
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(xml), 'application/xml');
  const paragraphs = [...doc.getElementsByTagNameNS(W_NS, 'p')]
    .map((p) => [...p.getElementsByTagNameNS(W_NS, 't')].map((t) => t.textContent).join(''))
    .map((text) => text.replace(/\s+/g, ' ').trim());
  if (!paragraphs.length) throw new Error('El .docx no tiene texto.');
  return [paragraphs];
}

/** Páginas de párrafos de un EPUB (lee el OPF, el orden de lectura y cada capítulo). */
export async function epubTextPages(bytes) {
  const { unzipSync, strFromU8 } = await import('fflate');
  const files = unzipSync(new Uint8Array(bytes));
  const names = Object.keys(files);
  const find = (suffix) => names.find((n) => n.toLowerCase().endsWith(suffix));

  const containerName = find('meta-inf/container.xml');
  let opfName = find('.opf');
  if (containerName) {
    const container = new DOMParser().parseFromString(strFromU8(files[containerName]), 'application/xml');
    const rootfile = container.getElementsByTagName('rootfile')?.[0];
    const path = rootfile?.getAttribute('full-path');
    if (path && files[path]) opfName = path;
  }
  if (!opfName) throw new Error('El EPUB no tiene índice (OPF).');

  const opf = new DOMParser().parseFromString(strFromU8(files[opfName]), 'application/xml');
  const title = opf.getElementsByTagName('dc:title')?.[0]?.textContent || opf.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'title')?.[0]?.textContent || 'Documento';
  const base = opfName.includes('/') ? opfName.slice(0, opfName.lastIndexOf('/') + 1) : '';

  const manifest = {};
  for (const item of opf.getElementsByTagName('item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href) manifest[id] = base + href;
  }
  const spine = [...opf.getElementsByTagName('itemref')].map((ref) => manifest[ref.getAttribute('idref')]).filter(Boolean);

  const chapters = spine.length ? spine : names.filter((n) => /\.x?html?$/i.test(n)).sort();
  const pages = [];
  for (const chapter of chapters) {
    const file = files[chapter];
    if (!file) continue;
    const text = htmlToText(strFromU8(file));
    const paragraphs = toParagraphs(text);
    if (paragraphs.length) pages.push(paragraphs);
  }
  if (!pages.length) throw new Error('El EPUB no tiene texto.');
  return { pages, title };
}

/** Lee un archivo de texto (txt, md, html, epub) y devuelve páginas y título. */
export async function textFromFile(file, kind) {
  if (kind === 'epub') return epubTextPages(await file.arrayBuffer());
  const raw = await file.text();
  const baseTitle = String(file.name || 'Documento').replace(/\.[^.]+$/, '');
  if (kind === 'html') return { pages: [toParagraphs(htmlToText(raw))], title: baseTitle };
  return { pages: [toParagraphs(raw)], title: baseTitle };
}

/* ── escribir ────────────────────────────────────────────────────── */

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const joined = (pages) => pages.map((paragraphs) => paragraphs.join('\n')).join('\n\n');

/** Texto plano. */
export function toTxt(pages) {
  return new Blob([joined(pages) + '\n'], { type: 'text/plain;charset=utf-8' });
}

/** Markdown: un párrafo por bloque, separados por una línea en blanco. */
export function toMd(pages, title = '') {
  const body = pages.map((paragraphs) => paragraphs.filter(Boolean).join('\n\n')).filter(Boolean).join('\n\n---\n\n');
  const head = title ? `# ${title}\n\n` : '';
  return new Blob([head + body + '\n'], { type: 'text/markdown;charset=utf-8' });
}

/** Página HTML completa. */
export function toHtml(pages, title = 'Documento') {
  const body = pages
    .map((paragraphs) => paragraphs.map((p) => (p ? `<p>${escapeHtml(p)}</p>` : '<p>&#160;</p>')).join('\n'))
    .join('\n');
  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title>
<style>body{font-family:Georgia,'Times New Roman',serif;line-height:1.6;max-width:42rem;margin:2rem auto;padding:0 1rem;color:#1a1a1a}p{margin:0 0 .8rem}</style></head>
<body>
${body}
</body>
</html>
`;
  return new Blob([html], { type: 'text/html;charset=utf-8' });
}

/** EPUB 3 con un capítulo por página. */
export async function toEpub(pages, title = 'Documento') {
  const { zipSync, strToU8 } = await import('fflate');
  const chapters = pages.map((paragraphs, i) => {
    const body = paragraphs.map((p) => (p ? `<p>${escapeHtml(p)}</p>` : '<p>&#160;</p>')).join('\n');
    return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="es" lang="es">
<head><meta charset="utf-8"/><title>${escapeHtml(title)}${pages.length > 1 ? ` (${i + 1})` : ''}</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head>
<body><h1>${escapeHtml(title)}${pages.length > 1 ? ` (${i + 1})` : ''}</h1>
${body}
</body></html>`;
  });

  const id = 'filee';
  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="es">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="uid">urn:uuid:${(crypto.randomUUID?.() || String(Date.now())).replace(/-/g, '')}</dc:identifier>
<dc:title>${escapeHtml(title)}</dc:title>
<dc:language>es</dc:language>
<meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="css" href="estilo.css" media-type="text/css"/>
${chapters.map((_, i) => `<item id="cap${i + 1}" href="texto-${i + 1}.xhtml" media-type="application/xhtml+xml"/>`).join('\n')}
</manifest>
<spine>
${chapters.map((_, i) => `<itemref idref="cap${i + 1}"/>`).join('\n')}
</spine>
</package>`;

  const nav = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="es" lang="es">
<head><meta charset="utf-8"/><title>${escapeHtml(title)}</title></head>
<body><nav epub:type="toc" id="toc"><h1>${escapeHtml(title)}</h1><ol>
${chapters.map((_, i) => `<li><a href="texto-${i + 1}.xhtml">${escapeHtml(title)}${pages.length > 1 ? ` (${i + 1})` : ''}</a></li>`).join('\n')}
</ol></nav></body></html>`;

  const files = {
    mimetype: [strToU8('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': strToU8(`<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`),
    'OEBPS/content.opf': strToU8(opf),
    'OEBPS/nav.xhtml': strToU8(nav),
    'OEBPS/estilo.css': strToU8('body{font-family:Georgia,serif;line-height:1.6;margin:1.2em} p{margin:0 0 .8em}'),
  };
  chapters.forEach((chapter, i) => {
    files[`OEBPS/texto-${i + 1}.xhtml`] = strToU8(chapter);
  });
  const zipped = zipSync(files, { level: 6 });
  return new Blob([zipped], { type: 'application/epub+zip' });
}

/** DOCX con párrafos de texto. */
export async function toDocx(pages) {
  return buildDocx(pages);
}

/** PDF de texto: cada página se dibuja en un canvas y se empaqueta como páginas. */
export async function toPdf(pages) {
  const width = 1240;
  const height = 1754;
  const margin = 90;
  const fontSize = 22;
  const lineHeight = Math.round(fontSize * 1.5);
  const maxWidth = width - margin * 2;

  const measure = document.createElement('canvas').getContext('2d');
  measure.font = `${fontSize}px Georgia, serif`;

  const wrap = (text) => {
    if (!text) return [''];
    const words = text.split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const probe = line ? `${line} ${word}` : word;
      if (measure.measureText(probe).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = probe;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const canvases = [];
  for (const paragraphs of pages) {
    let canvas = null;
    let ctx = null;
    let y = margin;
    const newPage = () => {
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#111111';
      ctx.font = `${fontSize}px Georgia, serif`;
      ctx.textBaseline = 'top';
      y = margin;
      canvases.push(canvas);
    };
    newPage();
    for (const paragraph of paragraphs) {
      for (const line of wrap(paragraph)) {
        if (y + lineHeight > height - margin) newPage();
        if (line) ctx.fillText(line, margin, y);
        y += lineHeight;
      }
      y += Math.round(lineHeight * 0.4);
    }
  }
  if (!canvases.length) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    canvases.push(canvas);
  }
  return canvasesToPdf(canvases, 0.92);
}

/** Convierte páginas de párrafos al formato pedido. */
export async function textTo(pages, title, format) {
  switch (format) {
    case 'txt':
      return toTxt(pages);
    case 'md':
      return toMd(pages, title);
    case 'html':
      return toHtml(pages, title);
    case 'epub':
      return toEpub(pages, title);
    case 'docx':
      return toDocx(pages);
    case 'pdf':
      return toPdf(pages);
    default:
      throw new Error(`Formato de texto no soportado: ${format}`);
  }
}

/** Vista previa del texto (primeras líneas). */
export function textPreview(pages, maxChars = 900) {
  const text = joined(pages).replace(/\n{3,}/g, '\n\n').trim();
  return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
}
