# Facebook en la app de Descargas: qué funciona y cuándo hacen falta cookies

**Comprobado el 2026-12-27 con yt-dlp 2026.08.19:** los vídeos y reels públicos de Facebook
suelen bajar sin configurar nada. Algunos enlaces muestran el muro de inicio de sesión o
responden `Cannot parse data`; en ese caso Facebook exige una sesión y hay que darle las
cookies al worker. La app no puede saltarse un contenido privado, restringido o borrado.

## Opción A (recomendada): exportar un `cookies.txt` de Facebook

1. En **Chrome**, instala la extensión **Cookie-Editor** (o «Get cookies.txt LOCALLY»).
2. Abre <https://www.facebook.com> y comprueba que estás **con tu cuenta**.
3. Pulsa el icono de **Cookie-Editor** → **Export** → elige **Netscape**.
4. Guarda el fichero **fuera del repositorio**, por ejemplo:
   `D:\Vídeos\ytdownloader\cookies-facebook.txt`.
5. Añade esta línea a `.private\descargas-worker.json`:

   ```json
   "facebook_cookies": "D:\\Vídeos\\ytdownloader\\cookies-facebook.txt"
   ```

6. **Reinicia el worker** (cierra su proceso y vuelve a abrir `tools\descargador\iniciar-worker.bat`).

> El fichero contiene tu sesión de Facebook: no lo compartas, no lo versiones y no lo pegues
> en capturas ni en conversaciones. Si se filtra, cierra la sesión de Facebook en todos los
> dispositivos y vuelve a exportarlo.

## Opción B: leer las cookies de Firefox

En Chrome y Edge modernos yt-dlp no siempre puede abrir la base de cookies cifrada. Si usas
Firefox con la sesión de Facebook iniciada, añade:

```json
"facebook_browser": "firefox"
```

y reinicia el worker. Esta opción no está activada por defecto: solo se usa si pones
`facebook_browser` en la configuración.

## Cómo comprobarlo

1. En la app elige **Facebook**, pega un enlace público (`facebook.com/reel/…`,
   `facebook.com/watch?v=…`, `facebook.com/videos/…` o `fb.watch/…`).
2. Elige **Vídeo** y pulsa **DESCARGAR**. Si sale **EN COLA** y luego **LISTO**, ya está.
3. Si ves «Facebook no dio este vídeo sin una sesión iniciada…», pulsa **Cómo dar las cookies**
   y sigue esta guía. Si ya las tienes configuradas, vuelve a exportarlas (pueden haber caducado).

> Los vídeos privados solo se pueden descargar si la cuenta configurada tiene permiso para
> verlos. Si el enlace está borrado o restringido, no hay configuración que lo arregle.
