"""Comparativas antes/después: caja de texto y esquinas proporcionales.

Uso: python comparar.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = Path(__file__).parent
INTER = Path(r"C:\Windows\Fonts\segoeui.ttf")
INTER_B = Path(r"C:\Windows\Fonts\segoeuib.ttf")


def font(path, size):
    for candidate in (path, INTER, INTER_B):
        try:
            return ImageFont.truetype(str(candidate), size)
        except OSError:
            continue
    return ImageFont.load_default()


def banda(imagen, titulo, subtitulo, ancho, alto, color):
    lienzo = Image.new("RGB", (ancho, alto), "#0d1117")
    escala = min(ancho / imagen.width, (alto - 74) / imagen.height)
    nueva = imagen.resize((int(imagen.width * escala), int(imagen.height * escala)), Image.LANCZOS)
    lienzo.paste(nueva, ((ancho - nueva.width) // 2, 74))
    dibujo = ImageDraw.Draw(lienzo)
    dibujo.rectangle([0, 0, ancho, 5], fill=color)
    dibujo.text((18, 14), titulo, font=font(INTER_B, 20), fill=color)
    dibujo.text((18, 42), subtitulo, font=font(INTER, 14), fill="#9aa7b4")
    return lienzo


def comparativa(antes, despues, salida, caja, titulo_a, sub_a, titulo_d, sub_d):
    a = Image.open(BASE / antes).convert("RGB").crop(caja)
    d = Image.open(BASE / despues).convert("RGB").crop(caja)
    ancho = 1120
    alto = int(ancho * (caja[3] - caja[1]) / (caja[2] - caja[0])) + 74
    arriba = banda(a, titulo_a, sub_a, ancho, alto, "#f85149")
    abajo = banda(d, titulo_d, sub_d, ancho, alto, "#26c626")
    final = Image.new("RGB", (ancho, alto * 2 + 10), "#05080c")
    final.paste(arriba, (0, 0))
    final.paste(abajo, (0, alto + 10))
    final.save(BASE / salida)
    print("ok", salida, final.size)


comparativa(
    "10-antes-texto-caja-grande.png",
    "20-despues-texto-caja-ceñida.png",
    "antes-despues-texto.png",
    (330, 60, 1258, 700),
    "ANTES · la caja del texto medía 819 px para una frase de 367 px",
    "Era `An 819 × Al 78`: el recuadro ocupaba casi todo el lienzo",
    "DESPUÉS · la caja se ciñe a lo que ocupa el texto",
    "`An 369 × Al 78`, y al editar el texto la caja lo sigue",
)

comparativa(
    "12-antes-esquina-deforma.png",
    "22-despues-esquina-proporcion.png",
    "antes-despues-esquina.png",
    (330, 60, 1258, 700),
    "ANTES · las esquinas deformaban el objeto",
    "Arrastre de esquina: 584×1024 → 395×835 (proporción 0,570 → 0,473)",
    "DESPUÉS · las esquinas escalan manteniendo la proporción",
    "Arrastre de esquina: 395×835 → 264×558 (proporción 0,473 → 0,473)",
)
