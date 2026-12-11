#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera un informe HTML autocontenido a partir de un JSON y la plantilla.

Uso:
    python generar.py datos.json salida.html

El JSON se describe en LEEME.md. No usa dependencias externas: solo la
biblioteca estándar de Python 3.
"""
import json
import os
import re
import sys
import unicodedata

BASE = os.path.dirname(os.path.abspath(__file__))


def esc(texto):
    """Escapa texto plano para usarlo en HTML."""
    return (str(texto)
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;"))


def slug(texto):
    """Convierte un título en un id válido para anclas."""
    plano = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    plano = re.sub(r"[^a-zA-Z0-9]+", "-", plano).strip("-").lower()
    return plano or "seccion"


def leer_css():
    with open(os.path.join(BASE, "estilo.css"), encoding="utf-8") as f:
        return f.read()


def leer_plantilla():
    with open(os.path.join(BASE, "plantilla.html"), encoding="utf-8") as f:
        return f.read()


def render_tabla(bloque):
    cabeceras = bloque.get("cabeceras", [])
    filas = bloque.get("filas", [])
    clase = bloque.get("clase", "")
    ancho = bloque.get("ancho_min", 900)
    primera_th = bloque.get("primera_columna_th", True)
    partes = []
    aviso = bloque.get("aviso")
    if aviso:
        partes.append('<p class="scroll-hint">%s</p>' % aviso)
    partes.append('<div class="table-wrap small">')
    partes.append('<table class="plain %s" style="min-width:%spx">' % (clase, ancho))
    partes.append("<thead><tr>")
    for cab in cabeceras:
        partes.append('<th scope="col">%s</th>' % cab)
    partes.append("</tr></thead><tbody>")
    for fila in filas:
        partes.append("<tr>")
        for i, valor in enumerate(fila):
            if i == 0 and primera_th:
                partes.append('<th scope="row">%s</th>' % valor)
            else:
                partes.append("<td>%s</td>" % valor)
        partes.append("</tr>")
    partes.append("</tbody></table></div>")
    return "\n".join(partes)


def render_lista(bloque):
    etiqueta = bloque.get("etiqueta", "ol")
    clase = bloque.get("clase", "route")
    items = "".join("<li>%s</li>" % item for item in bloque.get("items", []))
    return '<%s class="%s">%s</%s>' % (etiqueta, clase, items, etiqueta)


def render_bloque(bloque):
    tipo = bloque.get("tipo", "html")
    if tipo == "tabla":
        return render_tabla(bloque)
    if tipo == "nota":
        return '<div class="note-box">%s</div>' % bloque.get("html", "")
    if tipo == "lista":
        return render_lista(bloque)
    return bloque.get("html", "")


def render_seccion(seccion, indice):
    numero = seccion.get("numero", "%02d" % (indice + 1))
    titulo = seccion.get("titulo", "Sección")
    sid = seccion.get("id") or slug(titulo)
    clase = (" " + seccion["clase"]) if seccion.get("clase") else ""
    intro = seccion.get("intro", "")
    bloques = "\n".join(render_bloque(b) for b in seccion.get("bloques", []))
    return (
        '<section id="%s" class="merged%s">\n'
        '  <div class="sec-head"><span class="sec-num">%s</span><h2>%s</h2></div>\n'
        '%s\n%s\n</section>'
        % (sid, clase, esc(numero), esc(titulo),
           ('  <p class="sub">%s</p>' % intro) if intro else "", bloques)
    )


def render_fuentes(fuentes, numero):
    if not fuentes:
        return ""
    filas = []
    for f in fuentes:
        filas.append(
            '<tr><th scope="row"><a href="%s" target="_blank" rel="noopener noreferrer">%s</a></th>'
            '<td class="nowrap">%s</td><td>%s</td></tr>'
            % (esc(f.get("url", "")), esc(f.get("titulo", "")), esc(f.get("fecha", "")), esc(f.get("aporta", "")))
        )
    return (
        '<section id="fuentes">\n'
        '  <div class="sec-head"><span class="sec-num">%02d</span><h2>Fuentes</h2></div>\n'
        '  <p class="sub">Documentación y enlaces consultados. Cada dato del informe debe poder rastrearse hasta aquí.</p>\n'
        '  <p class="scroll-hint">En móvil, desliza esta tabla.</p>\n'
        '  <div class="table-wrap small"><table class="plain sources">\n'
        '  <thead><tr><th scope="col">Fuente</th><th scope="col">Fecha</th><th scope="col">Qué aporta</th></tr></thead>\n'
        '  <tbody>%s</tbody></table></div>\n'
        '</section>'
        % (numero, "\n".join(filas))
    )


def construir(datos):
    secciones = datos.get("secciones", [])
    nav = "".join(
        '<li><a href="#%s">%s</a></li>' % (s.get("id") or slug(s.get("titulo", "")), esc(s.get("titulo", "")))
        for s in secciones
    )
    if datos.get("fuentes"):
        nav += '<li><a href="#fuentes">Fuentes</a></li>'

    meta = "".join(
        "<span><b>%s</b> %s</span>" % (esc(m[0]), esc(m[1])) for m in datos.get("meta", [])
    )

    cuerpo = "\n".join(render_seccion(s, i) for i, s in enumerate(secciones))
    cuerpo += "\n" + render_fuentes(datos.get("fuentes"), len(secciones) + 1)

    pie = datos.get("pie") or (
        "<p><b>%s</b> — documento del %s.</p>" % (esc(datos.get("titulo", "Informe")), esc(datos.get("fecha", "")))
    )

    plantilla = leer_plantilla()
    reemplazos = {
        "{{CSS}}": leer_css(),
        "{{TITULO}}": esc(datos.get("titulo", "Informe")),
        "{{DESCRIPCION}}": esc(datos.get("descripcion", "")),
        "{{KICKER}}": esc(datos.get("kicker", "Informe")),
        "{{FECHA}}": esc(datos.get("fecha", "")),
        "{{RESUMEN}}": datos.get("resumen", ""),
        "{{H1A}}": esc(datos.get("h1_linea1", datos.get("titulo", "Informe"))),
        "{{H1B}}": esc(datos.get("h1_linea2", "")),
        "{{LEDE}}": datos.get("lede", ""),
        "{{META}}": meta,
        "{{NAV}}": nav,
        "{{SECCIONES}}": cuerpo,
        "{{PIE}}": pie,
    }
    salida = plantilla
    for token, valor in reemplazos.items():
        salida = salida.replace(token, valor)
    faltan = re.findall(r"\{\{[A-Z0-9_]+\}\}", salida)
    if faltan:
        raise SystemExit("Quedaron tokens sin sustituir: %s" % ", ".join(sorted(set(faltan))))
    return salida


def main():
    if len(sys.argv) < 2:
        raise SystemExit("Uso: python generar.py datos.json [salida.html]")
    entrada = sys.argv[1]
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.splitext(entrada)[0] + ".html"
    with open(entrada, encoding="utf-8") as f:
        datos = json.load(f)
    html = construir(datos)
    with open(salida, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("Generado: %s (%d caracteres)" % (salida, len(html)))


if __name__ == "__main__":
    main()
