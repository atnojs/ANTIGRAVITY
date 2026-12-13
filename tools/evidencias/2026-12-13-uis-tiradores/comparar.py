"""Componer las comparativas antes/después de la app Unified Image Studio.

Uso: python comparar.py
Genera:
  - antes-despues-tiradores.png   (el salto al arrastrar un tirador)
  - antes-despues-recorte.png     (recorte con números -> recorte con tiradores)
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = Path(__file__).parent
ELECTRO = Path(r"E:\ANTIGRAVITY\apps\conversor_multimedia\vendor\electrolize.ttf")
INTER = Path(r"C:\Windows\Fonts\segoeui.ttf")
INTER_B = Path(r"C:\Windows\Fonts\segoeuib.ttf")


def font(path, size):
    for candidate in (path, INTER, INTER_B):
        try:
            return ImageFont.truetype(str(candidate), size)
        except OSError:
            continue
    return ImageFont.load_default()


def recorta(imagen, caja):
    return imagen.crop(caja)


def banda(imagen, titulo, subtitulo, ancho, alto, color_titulo):
    lienzo = Image.new("RGB", (ancho, alto), "#0d1117")
    escala = min(ancho / imagen.width, (alto - 74) / imagen.height)
    nueva = imagen.resize((int(imagen.width * escala), int(imagen.height * escala)), Image.LANCZOS)
    lienzo.paste(nueva, ((ancho - nueva.width) // 2, 74))
    dibujo = ImageDraw.Draw(lienzo)
    dibujo.rectangle([0, 0, ancho, 5], fill=color_titulo)
    dibujo.text((18, 14), titulo, font=font(INTER_B, 20), fill=color_titulo)
    dibujo.text((18, 42), subtitulo, font=font(INTER, 14), fill="#9aa7b4")
    return lienzo


def comparativa(ruta_antes, ruta_despues, salida, caja, titulo_antes, titulo_despues, subtitulo_antes, subtitulo_despues):
    a = recorta(Image.open(BASE / ruta_antes).convert("RGB"), caja)
    d = recorta(Image.open(BASE / ruta_despues).convert("RGB"), caja)
    ancho = 1120
    alto = int(ancho * (caja[3] - caja[1]) / (caja[2] - caja[0])) + 74
    arriba = banda(a, titulo_antes, subtitulo_antes, ancho, alto, "#f85149")
    abajo = banda(d, titulo_despues, subtitulo_despues, ancho, alto, "#26c626")
    final = Image.new("RGB", (ancho, alto * 2 + 10), "#05080c")
    final.paste(arriba, (0, 0))
    final.paste(abajo, (0, alto + 10))
    final.save(BASE / salida)
    print("ok", salida, final.size)


# El lienzo ocupa aprox. x 400..950, y 100..690 en las capturas de 1280x720.
comparativa(
    "11-antes-salto-tirador.png",
    "12-despues-tirador.png",
    "antes-despues-tiradores.png",
    (330, 60, 1000, 700),
    "ANTES · arrastrar un tirador sacaba la imagen del lienzo",
    "DESPUÉS · el borde contrario queda fijo y la imagen no se mueve",
    "An +76 px pero X saltó de 296 a 4: medio cuerpo fuera del lienzo",
    "X se mantiene en 220 y solo crece el ancho (584 → 660)",
)

comparativa(
    "10-antes-modal-numeros.png",
    "20-despues-recorte-lienzo.png",
    "antes-despues-recorte.png",
    (330, 60, 1000, 700),
    "ANTES · «Recortar» solo abría un diálogo con números",
    "DESPUÉS · se recorta en el lienzo con tiradores, en vivo",
    "Había que calcular X, Y, ancho y alto a mano",
    "Marco con 8 tiradores, guías de tercios y tamaño en vivo",
)
