<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/auth/lib.php';
header('Cache-Control: no-store, private, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
header('X-Expression-Version: 20261217-hostinger-3');
if (!au_sesion_ok('acceso')) {
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
?>
<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/iconos/favicon1.ico" type="image/x-icon">
<title>Acceso a Expression Studio IA</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#101014;color:#f6f5fc;font:16px system-ui}
main{width:min(92vw,460px);padding:26px;background:#1b1b22;border:1px solid #494359;border-radius:20px}h1{font-size:25px}p,label{line-height:1.55}input,button{width:100%;margin:7px 0;padding:12px;border-radius:9px;font:inherit}input{background:#262630;color:white;border:1px solid #777086}button{background:#bda4ff;color:#181224;font-weight:bold;border:0;cursor:pointer}#login-status{min-height:1.5em;color:#ffd091}button:focus-visible,input:focus-visible{outline:2px solid #e1d3ff;outline-offset:3px}
</style>
<main><h1>Expression Studio IA</h1><p>El estudio usa tu Google Flow. Entra con la contraseña de acceso de atnojs.es.</p>
<form id="login"><label for="access-code">Contraseña de acceso</label>
<input id="access-code" type="password" autocomplete="current-password" maxlength="256" required>
<button id="enter" type="submit">Entrar al estudio</button><p id="login-status" role="status" aria-live="polite"></p></form></main>
<script>
document.getElementById('login').addEventListener('submit',async e=>{
 e.preventDefault();const button=document.getElementById('enter'), field=document.getElementById('access-code'), msg=document.getElementById('login-status');if(button.disabled)return;button.disabled=true;msg.textContent='Comprobando…';
 try{
  const r=await fetch('/auth/validar.php',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),body:JSON.stringify({tipo:'acceso',password:field.value})});
  const data=await r.json();if(!r.ok||!data.success){msg.textContent=r.status===403?'La contraseña no es correcta.':'No se pudo iniciar sesión. Inténtalo más tarde.';field.select();return;}
  field.value='';location.reload();
 }catch{msg.textContent='No se pudo conectar. Inténtalo de nuevo.';}
 finally{button.disabled=false}
});
</script></html>
<?php
    exit;
}
if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
?>


<!doctype html><html lang="es"><meta charset="utf-8"><meta name="description" content="Expression Studio IA: crea láminas de expresiones faciales con tu sujeto, referencias de estilo opcionales y Google Flow."><link rel="icon" href="/iconos/favicon1.ico" type="image/x-icon"><meta name="expression-version" content="20261217-hostinger-3"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Expression Studio IA</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101014;color:#f6f5fc;font:14px system-ui;--l:#bca2ff;--b:#34333f}header,article,.line,footer{display:flex;align-items:center;gap:10px;justify-content:space-between}header{padding:18px 4%;border-bottom:1px solid var(--b);background:#16161c}strong{font-size:19px;letter-spacing:-.7px}b,summary{font-weight:600}i{font-style:normal;color:var(--l)}header i:first-child{background:var(--l);color:#181320;padding:5px 9px;border-radius:10px;margin-right:8px}main{display:grid;grid-template-columns:350px 1fr;gap:3vw;margin:26px auto;width:93%;max-width:1490px}aside,dialog{background:#1b1b22;padding:20px;border:1px solid var(--b);border-radius:18px;color:inherit}section{min-width:0}article{align-items:flex-start}h2{font-size:16px;margin:0 0 15px}h1{font-size:25px;letter-spacing:-1px;margin:5px 0 18px}hr{border:none;border-top:1px solid var(--b);margin:19px 0}button,select,input,textarea,.btn{font:inherit;color:inherit;background:#262630;border:1px solid #41404e;padding:10px;border-radius:9px;min-width:0}button,select,summary,.btn{cursor:pointer}button:hover,.btn:hover,summary:hover,.up:hover{border-color:var(--l);color:var(--l)}.main{background:#bda4ff;color:#181224!important;font-weight:700;width:100%;margin-top:12px;padding:13px}.main:hover{background:#d1bbff}.up{cursor:pointer;flex:1;background:#22212c center/cover;border:1px dashed #71648e;border-radius:13px;height:108px;display:grid;place-content:center;text-align:center;gap:6px}.up i{font-size:25px}.loaded>i,.loaded>b{visibility:hidden}.loaded:hover>i,.loaded:hover>b,.loaded:focus-within>i,.loaded:focus-within>b{visibility:visible;background:#111b}.srfile{position:absolute;width:1px;height:1px;opacity:0;padding:0;pointer-events:none}.up:focus-within,.btn:focus-within,:focus-visible{outline:2px solid #d6c3ff;outline-offset:3px}summary{padding:9px 0}details{border-bottom:1px solid var(--b)}details label{display:block;padding:5px}input{accent-color:var(--l)}.line>*{flex:1}small,p{color:#b4b1c6;line-height:1.55}.tag{color:var(--l);font-size:11px;font-weight:bold;letter-spacing:1.5px}select,textarea,input[type=range],input[type=text],input[type=password]{width:100%;margin:5px 0}#chips{display:flex;flex-wrap:wrap;gap:6px;max-height:105px;overflow:auto;margin:15px 0}#chips button{font-size:12px;padding:6px 9px;background:#302942;color:#dacbff;border-color:#514268}#board{background:radial-gradient(#393844 1px,transparent 1px) 0 0/15px 15px,#19191f;padding:clamp(10px,2vw,32px);border:1px solid var(--b);border-radius:18px;display:grid;place-items:center;min-height:220px}.selection-top{width:93%;max-width:1490px;margin:18px auto 0;padding:13px 16px;background:#1b1b22;border:1px solid var(--b);border-radius:14px}.selection-top h2{margin:0}.selection-top #chips{margin:6px 0}.selection-top #chips:empty{margin:0}.selection-top #chips:empty::after{content:"Aún no has elegido gestos.";color:#b4b1c6;font-size:13px;margin:6px 0}canvas{width:100%;max-height:65vh;object-fit:contain;cursor:zoom-in}footer{flex-wrap:wrap;margin:15px 0;justify-content:start}dialog{width:min(94%,800px)}dialog::backdrop{background:#07070bd9}dialog img{max-width:100%;max-height:68vh;display:block;margin:auto}textarea{height:240px}#status{color:#ffd091}#history button{width:100%;margin:4px 0}#toolbar{position:sticky;top:15px}.muted{color:#bbb8cb;font-size:13px}#tiles{display:flex;gap:7px;flex-wrap:wrap}#tiles button{font-size:12px}button:disabled{opacity:.5}
.styles{margin:12px 0 0;padding-top:10px;border-top:1px dashed var(--b)}
.styles label{display:block;margin:9px 0 0;font-size:12px;color:#b4b1c6}
.styles label:first-of-type{margin-top:0}
.styles select{margin:4px 0 0}
#settings>label{display:block;margin-top:6px}
.model-label{display:block;font-weight:600;margin-bottom:2px}
.flow-models{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0}
.flow-model{flex:1 1 140px;min-height:44px;padding:8px 10px;border-radius:999px;background:#221d2f;border-color:#514268;color:#dacbff;font-size:11px;line-height:1.25;letter-spacing:.02em;text-transform:uppercase}
.flow-model.active{background:#bca2ff;border-color:#bca2ff;color:#181224;font-weight:700}
.flow-model:hover{color:#181224;background:#d1bbff;border-color:#d1bbff}
#viewer.lightbox{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#08080c;color:#f6f5fc;display:none;flex-direction:column;overflow:hidden}
#viewer.lightbox[open]{display:flex}
#viewer::backdrop{background:#07070bd9}
.viewer-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-bottom:1px solid var(--b);background:#16161c;flex:none}
.viewer-bar h2{font-size:16px;margin:0;overflow-wrap:anywhere}
.viewer-close{width:44px;height:44px;min-width:44px;padding:0;font-size:28px;line-height:1;border-radius:50%;background:#262630;border-color:#514268;color:#f6f5fc}
.viewer-close:hover{background:#bca2ff;border-color:#bca2ff;color:#181224}
.viewer-stage{flex:1;min-height:0;display:grid;place-items:center;padding:18px;overflow:hidden;background:radial-gradient(#393844 1px,transparent 1px) 0 0/15px 15px,#111116}
#viewer .viewer-stage img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;margin:0;object-fit:contain;cursor:zoom-in;user-select:none;border-radius:8px}
.viewer-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:12px 18px;border-top:1px solid var(--b);background:#16161c;flex:none}
.viewer-actions:empty{display:none}
.viewer-caption{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 18px;border-top:1px solid var(--b);background:#16161c;flex:none}
.viewer-caption[hidden]{display:none}
.viewer-caption input{flex:1 1 220px;width:auto;margin:0}
.viewer-caption button{flex:none}
#viewer-text-apply{background:#bca2ff;border-color:#bca2ff;color:#181224;font-weight:700}
#viewer-text-apply:hover{background:#d1bbff;border-color:#d1bbff;color:#181224}
.viewer-toast{position:absolute;left:50%;top:82px;transform:translateX(-50%);z-index:3;max-width:min(720px,90vw);max-height:30vh;overflow:auto;margin:0;padding:10px 16px;border:1px solid var(--b);border-radius:999px;background:#1b1b22ee;color:#f6f5fc;text-align:center;pointer-events:none;box-shadow:0 6px 30px #0008}
.viewer-toast[hidden]{display:none}
.viewer-toast.error{border-color:#9b5d5d;color:#ffd9d9}
#viewer #lightbox-zoom-hint{bottom:18px!important}
#viewer.has-caption #lightbox-zoom-hint{bottom:128px!important}
.loading-overlay{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.5rem;background:radial-gradient(ellipse at 30% 20%,rgba(0,40,60,.32) 0%,rgba(0,12,20,.38) 55%),radial-gradient(ellipse at 70% 80%,rgba(0,60,60,.20) 0%,rgba(0,8,14,.28) 60%);backdrop-filter:blur(14px) saturate(1.8);-webkit-backdrop-filter:blur(14px) saturate(1.8);overscroll-behavior:contain}
.loading-overlay.hidden{display:none}
.spinner-triple{position:relative;width:80px;height:80px}
.spinner-triple .ring{position:absolute;border-radius:50%;border:3px solid transparent}
.spinner-triple .ring-1{inset:0;border-top-color:#00D0D0;animation:spin 1.2s linear infinite;box-shadow:0 0 20px rgba(0,208,208,.5)}
.spinner-triple .ring-2{inset:10px;border-right-color:#26C626;animation:spin-reverse 1s linear infinite;box-shadow:0 0 15px rgba(38,198,38,.45)}
.spinner-triple .ring-3{inset:20px;border-bottom-color:#00D0D0;animation:spin .8s linear infinite;box-shadow:0 0 10px rgba(0,208,208,.45)}
.loading-text{color:#00D0D0;font-size:1.125rem;font-weight:400;letter-spacing:.06em;text-transform:uppercase;text-align:center;text-shadow:0 0 12px rgba(0,208,208,.4)}
.progress-panel{width:min(360px,85vw);border:2px solid rgba(0,208,208,.75);border-radius:9px;background:rgba(6,16,24,.8);padding:12px 14px;box-shadow:0 0 18px rgba(0,208,208,.4)}
.progress-bar-track{width:100%;height:6px;background:rgba(255,255,255,.08);border-radius:999px;overflow:hidden;margin-bottom:8px}
.progress-bar-fill{height:100%;width:40%;background:linear-gradient(90deg,#00D0D0,#26C626);border-radius:999px;animation:indeterminateBar 2.5s ease-in-out infinite}
.secondary-status{text-align:center;color:#99CCCC;font-size:.8rem;letter-spacing:.04em}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes spin-reverse{to{transform:rotate(-360deg)}}
@keyframes indeterminateBar{0%{transform:translateX(-100%)}50%{transform:translateX(150%)}100%{transform:translateX(-100%)}}
@media (prefers-reduced-motion:reduce){.spinner-triple .ring,.progress-bar-fill{animation:none}}
@media(max-width:850px){main{grid-template-columns:100%;margin:14px auto}header strong{font-size:16px}article{flex-wrap:wrap}aside{padding:14px}#toolbar{position:static}h1{font-size:21px}}
@media(max-width:520px){.viewer-bar{padding:10px 12px}.viewer-stage{padding:10px}.viewer-caption{padding:10px 12px}.viewer-caption button{flex:1 1 auto}.viewer-actions{padding:10px}.viewer-actions button{flex:1 1 auto}.viewer-close{width:40px;height:40px;min-width:40px}#viewer.has-caption #lightbox-zoom-hint{bottom:174px!important}}
</style>
<header><strong><i>✦</i>Expression Studio <i>IA</i></strong><button onclick="hist()">↶ Historial</button></header>
<section id="selection-top" class="selection-top" aria-labelledby="selection-title"><article><h2 id="selection-title">Tu selección</h2><i id="layout"></i></article><div id="chips"></div><small>El orden de selección determina el orden de las viñetas. Pulsa una etiqueta para quitarla.</small></section>
<main><aside id="controls"><h2><i>01</i>　Referencias</h2>
<div class="line"><label class="up" id="u0"><i>＋</i><b>Subir sujeto</b><input class="srfile" type=file accept="image/png,image/jpeg,image/webp" aria-label="Subir imagen del sujeto" onchange="ref(this,0)"></label><label class="up" id="u1"><i>＋</i><b>Subir estilo</b><input class="srfile" type=file accept="image/png,image/jpeg,image/webp" aria-label="Subir referencia de estilo (opcional)" onchange="ref(this,1)"></label></div>
<small>JPG, PNG o WebP · Pulsa para cambiar. La referencia de estilo es opcional: si no la subes, el estilo se define con estos desplegables.</small>
<div class="styles" aria-label="Estilo por desplegables">
<label for="style-tradition">Tradición geográfica e industrial</label>
<select id="style-tradition">
<option value="">Sin preferencia</option>
<option value="comic">Cómic estadounidense (Mainstream / Superhéroes)</option>
<option value="manga">Manga (Japonés)</option>
<option value="shonen">Shōnen</option>
<option value="shojo">Shōjo</option>
<option value="seinen">Seinen</option>
<option value="chibi">Chibi</option>
<option value="bande">Bande Dessinée (Cómic franco-belga)</option>
<option value="manhwa">Manhwa (Coreano) y Manhua (Chino)</option>
<option value="fumetto">Fumetto (Italiano)</option>
<optgroup label="Estilos populares">
<option value="mortadelo">Mortadelo y Filemón</option>
<option value="simpson">Los Simpson</option>
<option value="ghibli">Ghibli</option>
<option value="anime">Anime</option>
<option value="celretro">Cel retro (Años 80 y 90)</option>
<option value="digital">Digital moderno y brillante</option>
<option value="pastoral">Pastoral suave y acuarela</option>
<option value="chibikawaii">Chibi y Kawaii</option>
<option value="mangabn">Manga en Blanco y Negro (Tinta y Tramas)</option>
</optgroup>
</select>
<label for="style-technique">Nivel de realismo y técnica visual</label>
<select id="style-technique">
<option value="">Sin preferencia</option>
<option value="realista">Realista / Fotorrealista</option>
<option value="cartoon">Cartoon / Caricaturesco</option>
<option value="semireal">Semi-realista</option>
<option value="noir">Noir / Alto contraste (Chiaroscuro)</option>
<option value="acuarela">Acuarela / Pictórico (Independiente/Artístico)</option>
<option value="minimal">Minimalista</option>
<optgroup label="Por década y técnica clásica">
<option value="anime70">Anime de los 70 (Shōjo clásico)</option>
<option value="anime80">Anime de los 80 (City Pop)</option>
<option value="ova90">OVA de los 90 (Oscuro y detallado)</option>
<option value="celshading">Cel Shading puro (Años 2000)</option>
<option value="boceto">Boceto a lápiz (Genga / Keyframe)</option>
</optgroup>
<optgroup label="Por acabado artístico y experimental">
<option value="semireal25">Semi-realista (Ilustración 2.5D)</option>
<option value="superdeformed">Chibi / Super Deformed</option>
<option value="sumie">Tinta tradicional Sumi-e</option>
<option value="ukiyoe">Ukiyo-e moderno</option>
<option value="webtoon">Webtoon / Manhwa a color</option>
</optgroup>
</select>
<label for="style-movement">Corrientes históricas y alternativas</label>
<select id="style-movement">
<option value="">Sin preferencia</option>
<option value="underground">Underground / Comix</option>
<option value="popart">Pop Art / Ben-Day Dots</option>
<option value="pixel">Pixel Art</option>
<option value="collage">Collage / Técnica mixta</option>
<optgroup label="Por atmósfera y género">
<option value="cyberpunk">Cyberpunk / Sci-Fi</option>
<option value="darkfantasy">Dark Fantasy / Gótico</option>
<option value="horrorito">Horror psicológico (Estilo Junji Ito)</option>
<option value="shonenmoderno">Shōnen de acción moderno</option>
<option value="sliceoflife">Slice of Life pastel</option>
</optgroup>
<optgroup label="Por estética de estudio o autor">
<option value="trigger">Estilo Trigger / Gainax</option>
<option value="jojo">Estilo JoJo's Bizarre Adventure</option>
<option value="persona">Estilo Persona (Videojuego)</option>
<option value="burton">Estilo Tim Burton / Anime gótico</option>
<option value="pixelanime">Pixel Art Anime</option>
</optgroup>
</select>
</div>
<hr><article><h2><i>02</i>　Expresiones <i id="count"></i></h2><button onclick="pick([])">Limpiar</button></article>
<select id="pack" aria-label="Bloques de 20 expresiones" onchange="if(this.value)pick(list.slice(+this.value-1,+this.value+19));this.value=''"><option value="">Cargar un bloque de 20…</option><option value="1">01–20 · Emociones básicas</option><option value="21">21–40 · Estados de ánimo</option><option value="41">41–60 · Reacciones</option><option value="61">61–80 · Gestos y manos</option></select>
<div id="groups"></div><div class="line" style="margin-top:10px"><input id="custom" aria-label="Otro gesto" type=text placeholder="Otro gesto…" maxlength=70><button style="flex:0" aria-label="Añadir gesto" onclick="add()">＋</button></div>
<hr><h2><i>03</i>　Configuración</h2>
<div id="settings"><div class="line"><label>Formato<select id="ratio"><option>16:9</option><option>1:1</option><option>9:16</option><option>4:3</option><option>3:4</option></select></label><label>Exportar<select id="res"><option value="1024">1K</option><option selected value="2048">2K</option><option value="3840">4K</option></select></label></div>
<select id="cols" aria-label="Columnas"><option value="0">Columnas automáticas</option></select>
<label><input id="labels" type=checkbox> Etiquetas en español (opcional)</label>
<details><summary>Fondo e intensidad</summary>Fondo<select id="bg"><option value="Original del sujeto" selected>Original del sujeto</option><option value="De la imagen de estilo">De la imagen de estilo (si subes una)</option><option value="Blanco">Blanco</option><option value="Transparente">Transparente</option><option value="Personalizado">Personalizado</option></select><input id="back" type=text hidden maxlength=80 placeholder="Describe el fondo">Expresividad<select id="power"><option>Suave</option><option selected>Normal</option><option>Intensa</option><option>Exagerada</option></select>Fidelidad al sujeto <output id="fo">100</output>%<input id="fid" type=range value=100 oninput="fo.value=value">Influencia del estilo <output id="so">25</output>%<input id="sty" type=range value=25 oninput="so.value=value"></details>
<select id="type" aria-label="Lámina completa o imágenes individuales"><option>Lámina completa</option><option>Imágenes individuales</option></select></div>
<div id="access"><span class="model-label" id="flow-model-label">Modelo de Google Flow</span><div id="flow-models" class="flow-models" role="group" aria-labelledby="flow-model-label" aria-describedby="flow-quota"><button type="button" class="flow-model active" data-model="Nano Banana 2 Lite" data-label="Nano Banana 2 Lite" aria-pressed="true">Nano Banana 2 Lite</button><button type="button" class="flow-model" data-model="Nano Banana 2" data-label="Nano Banana 2.1" aria-pressed="false">Nano Banana 2.1</button><button type="button" class="flow-model" data-model="Nano Banana 3" data-label="Nano Banana 3" aria-pressed="false">Nano Banana 3</button></div><small id="flow-quota">0 créditos por imagen. Se aplican los límites diarios de tu cuenta de Flow.<br>Al generar, el sujeto y, si lo añades, la referencia de estilo pasan por la cola de atnojs.es y Google Flow. El historial de esta app se guarda solo en este navegador. Para probar, elige una lámina corta; el modelo puede variar el encuadre y la cuadrícula.</small></div>
<button class="main" id="run" onclick="start()">✦　Generar con IA</button><p id="status" role=status aria-live=polite></p></aside>
<section><div id="toolbar"><article><div><div class="tag" id="tag">EJEMPLO · ILUSTRACIÓN</div><h1 id="title">Lámina de expresiones</h1></div><label class="btn">↑　Importar lámina<input class="srfile" type=file aria-label="Importar lámina" accept="image/*" onchange="importSheet(this)"></label></article>
<div id="board"><canvas id="cv" role="img" aria-label="Vista previa de la lámina" onclick="zoom()"></canvas></div>
<footer><button onclick="zoom()">⤢　Ampliar</button><button onclick="save(cv,'Lamina.png')">↓　PNG</button><button onclick="zipAll()">↓　ZIP individual</button><span class="muted" id="dims"></span></footer>
<div id="tiles"></div><p id="hint">Las imágenes se generan sin texto por defecto. Pulsa un gesto para ampliarlo, descargarlo, pedirle texto a la IA o regenerarlo.</p>
</div></section></main>
<dialog id="modal" aria-labelledby="heading"><article><h2 id="heading"></h2><button aria-label="Cerrar" onclick="modal.close()">✕</button></article><div id="bodybox"></div></dialog>
<dialog id="viewer" class="lightbox" aria-labelledby="viewer-title"><div class="viewer-bar"><h2 id="viewer-title"></h2><button type="button" id="viewer-close" class="viewer-close" aria-label="Cerrar" title="Cerrar">−</button></div><div class="viewer-stage"><img id="viewer-img" alt=""></div><div id="viewer-caption" class="viewer-caption" hidden><input id="viewer-text" type=text maxlength=60 placeholder="Texto que dibujará la IA" aria-label="Texto que la IA debe dibujar solo en esta imagen"><button type="button" id="viewer-text-apply" aria-label="Crear texto con IA en esta imagen" title="La IA regenera solo esta imagen con el texto">Crear con IA</button><button type="button" id="viewer-text-clear" aria-label="Quitar el texto generado de esta imagen" hidden>Quitar</button></div><p id="viewer-toast" class="viewer-toast" role="status" aria-live="polite" hidden></p><div id="viewer-actions" class="viewer-actions"></div></dialog>
<div id="loading-overlay" class="loading-overlay hidden" role="status" aria-live="polite" aria-busy="true"><div class="spinner-triple" aria-hidden="true"><div class="ring ring-1"></div><div class="ring ring-2"></div><div class="ring ring-3"></div></div><p class="loading-text">IA generando lo solicitado...</p><div class="progress-panel"><div class="progress-bar-track"><div class="progress-bar-fill" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de generación"></div></div><p id="secondary-status" class="secondary-status">Procesando solicitud...</p></div></div>
<script src="lightbox-zoom.js?v=20261217" defer></script>
<script>
const queueUrl='/apps/flow_studio/flow_queue.php';
const $=id=>document.getElementById(id),list='Neutral|Alegría|Ira|Sorpresa|Tristeza|Confusión|Engreído|Miedo|Agotamiento|Asco|Risa|Guiño|Entusiasmo|Euforia|Orgullo|Enamoramiento|Ternura|Alivio|Gratitud|Admiración|Curiosidad|Sospecha|Escepticismo|Duda|Vergüenza|Culpabilidad|Arrepentimiento|Decepción|Frustración|Desesperación|Ansiedad|Nerviosismo|Pánico|Terror|Furia descontrolada|Desprecio|Envidia|Celos|Aburrimiento|Somnolencia|Concentración|Pensativo|Picardía|Sarcasmo|Burla|Llanto|Dolor|Determinación|Lanzando un beso|Sacando la lengua|Ojos en blanco|Ceja levantada|Inflando los mofletes|Mordiéndose el labio|Silbando|Bostezando|Estornudando|Llorando de risa|Haciendo una mueca|Sonrisa maliciosa|Cara de inocente|Guiño y lengua|Silencio|Tapándose la boca de sorpresa|Pulgar arriba|Pulgar abajo|OK|Victoria|Dedos cruzados|Te quiero|Rock|Saludo|Aplausos|Celebración|Manos juntas|Manos en la cara|Ni idea|Mano levantada|Corazón con las manos|Señalando al frente'.split('|')
let sel=[],refs=[],current,busy=false,db;const refRevision=[0,0],styleTradition=$('style-tradition'),styleTechnique=$('style-technique'),styleMovement=$('style-movement')
const STYLES={
 comic:'cómic estadounidense de superhéroes: anatomía musculosa, alto contraste y color intenso',
 manga:'manga japonés: líneas limpias, ojos expresivos, símbolos emocionales y tramas grises',
 shonen:'shōnen: acción rápida, líneas de velocidad y diseño anguloso',
 shojo:'shōjo: líneas finas, ojos grandes, fondos florales o etéreos',
 seinen:'seinen: más realismo, trazo detallado y atmósferas oscuras',
 chibi:'chibi: miniaturizado, cabezón y caricaturesco',
 bande:'Bande Dessinée: fondos detallados, Ligne Claire, contornos uniformes y colores planos',
 manhwa:'Manhwa/Manhua: webtoon vertical a color, estilización elegante y degradados digitales',
 fumetto:'Fumetto: blanco y negro, realismo cinematográfico, aventura o terror',
 realista:'realista: proporciones precisas, luz estudiada, anatomía y texturas reales',
 cartoon:'cartoon: formas redondeadas, proporciones exageradas y gran expresividad',
 semireal:'semi-realista: anatomía creíble con rostros estilizados',
 noir:'noir: blanco y negro puro y sombras muy duras',
 acuarela:'acuarela: manchas de color, pinceladas visibles y textura de papel',
 minimal:'minimalista: trazo mínimo, fondos vacíos y humor conceptual',
 underground:'underground: trazo recargado, sucio o psicodélico, temas tabú y sátira',
 popart:'Pop Art: primarios saturados, puntos Ben-Day, líneas gruesas y onomatopeyas',
 pixel:'pixel art: estética retro de 8 y 16 bits',
 collage:'collage: dibujo con fotos, recortes, tipografías y texturas escaneadas',
 mortadelo:'Mortadelo y Filemón: humor español caricaturesco, colores planos y gestos exagerados',
 simpson:'Los Simpson: animación estadounidense de contorno negro, piel amarilla y colores planos',
 ghibli:'Ghibli: animación japonesa cálida, rasgos suaves, paisajes detallados y luz natural',
 anime:'anime: ojos expresivos, líneas limpias, color vivo y estética de animación japonesa',
 chibikawaii:'chibi kawaii: cabeza grande, ojos brillantes, cuerpo diminuto y expresión adorable',
 superdeformed:'chibi super deformed: cabeza enorme, cuerpo diminuto y acabado cómico adorable',
 shonenmoderno:'shōnen de acción moderno: trazo dinámico, energía brillante, humo y alto impacto',
 webtoon:'webtoon manhwa: cómic coreano a color, luz brillante, degradados suaves y rostros afilados',
 celretro:'cel retro (80-90): animación tradicional, colores planos y contorno marcado',
 digital:'digital moderno y brillante: color saturado, degradados luminosos y reflejos pulidos',
 pastoral:'pastoral suave y acuarela: tonos pastel, luz difusa y textura de papel',
 mangabn:'manga en blanco y negro: tinta, tramas, líneas limpias y sombreado gris',
 celshading:'cel shading de los 2000: colores planos y contorno limpio',
 boceto:'boceto a lápiz (genga): líneas de guía, trazo suelto y sombras rayadas a mano',
 semireal25:'semi-realista 2.5D: proporciones reales, piel suave y ojos estilizados',
 anime70:'anime de los 70: ojos enormes con estrellas, líneas finas y acuarela suave',
 anime80:'anime de los 80 (city pop): estética urbana, sombras duras y neón pastel',
 ova90:'OVA de los 90: trazos gruesos, sombras profundas y atmósfera adulta y realista',
 cyberpunk:'cyberpunk y sci-fi: neón intenso, reflejos metálicos, lluvia y tonos cian y magenta',
 darkfantasy:'dark fantasy gótico: color desaturado, alto contraste y sombras dramáticas',
 horrorito:'horror psicológico (Junji Ito): blanco y negro, tinta fina y sombreado pesado',
 sliceoflife:'slice of life pastel: luz muy suave, bordes difuminados y colores dulces y relajantes',
 sumie:'sumi-e: pinceladas de tinta china, papel de arroz y rasgos de anime',
 ukiyoe:'ukiyo-e moderno: grabado japonés en madera, colores planos terrosos y línea anime',
 trigger:'estilo Trigger/Gainax: líneas angulosas, perspectiva exagerada y colores saturados',
 jojo:'estilo JoJo: sombras faciales en bloques negros y colores excéntricos',
 persona:'estilo Persona: alto contraste, colores sólidos dominantes y gráfica moderna y urbana',
 burton:'Tim Burton gótico: figuras alargadas, ojeras marcadas y tonos fríos',
 pixelanime:'pixel art anime: escena de videojuego retro de 16 o 32 bits con estética japonesa'
}
document.querySelectorAll('.flow-model').forEach(btn=>btn.addEventListener('click',()=>{
 document.querySelectorAll('.flow-model').forEach(x=>{const on=x===btn;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on))})
}))
const viewer=$('viewer'),viewerImg=$('viewer-img'),viewerTitle=$('viewer-title'),viewerActions=$('viewer-actions'),viewerClose=$('viewer-close'),loadingOverlay=$('loading-overlay'),viewerCaption=$('viewer-caption'),viewerText=$('viewer-text'),viewerTextApply=$('viewer-text-apply'),viewerTextClear=$('viewer-text-clear'),viewerToast=$('viewer-toast');
let viewerIndex=null,viewerToastTimer=null;
function setSecondary(t){const el=$('secondary-status');if(el)el.textContent=t}
function syncScrollLock(){document.documentElement.style.overflow=(viewer.open||!loadingOverlay.classList.contains('hidden'))?'hidden':''}
function showLoading(t){loadingOverlay.classList.remove('hidden');syncScrollLock();setSecondary(t||'Procesando solicitud...')}
function hideLoading(){loadingOverlay.classList.add('hidden');syncScrollLock()}
function showViewerToast(message,error=false){if(!viewerToast)return;viewerToast.textContent=message;viewerToast.classList.toggle('error',!!error);viewerToast.hidden=false;clearTimeout(viewerToastTimer);viewerToastTimer=setTimeout(()=>{viewerToast.hidden=true},error?9000:4500)}
function hideViewerToast(){if(viewerToast)viewerToast.hidden=true;clearTimeout(viewerToastTimer)}
function openViewer(title,src,actions){viewerTitle.textContent=title;viewerImg.src=src;viewerImg.alt=title;viewerActions.replaceChildren();if(actions)actions();if(!viewer.open){viewer.showModal();syncScrollLock()}viewerClose.focus()}
function closeViewer(){if(viewer.open)viewer.close()}
viewerClose.onclick=closeViewer;
viewer.addEventListener('close',()=>{viewerIndex=null;viewerCaption.hidden=true;viewer.classList.remove('has-caption');viewerText.value='';viewerTextClear.hidden=true;hideViewerToast();viewerActions.replaceChildren();if(window.AntigravityLightboxZoom)window.AntigravityLightboxZoom.reset();syncScrollLock()});
window.AntigravityLightbox={close:closeViewer};
// Los clics en el fondo de la barra de texto no deben cerrar el visor.
document.addEventListener('click',e=>{const cap=e.target.closest&&e.target.closest('#viewer-caption');if(cap&&!(e.target.closest('button,a,input,select,textarea')))e.stopImmediatePropagation()},true);
viewerTextApply.onclick=()=>{if(!current||viewerIndex==null)return;createTextImage(viewerIndex,viewerText.value)};
viewerTextClear.onclick=()=>{if(!current||viewerIndex==null)return;restoreBaseImage(viewerIndex)};
viewerText.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();viewerTextApply.click()}});
function el(t,s,parent,fn){let e=document.createElement(t);e.textContent=s;parent.append(e);if(fn)e.onclick=fn;return e}
let cats={'Emociones positivas':[2,11,13,14,15,16,17,18,19,20],'Emociones negativas':[3,5,8,10,25,26,27,28,29,30,31,32,33,34,35,36,37,38],'Estados mentales':[1,6,7,9,21,22,23,24,39,40,41,42,48],'Gestos faciales':[12,43,44,45,49,50,51,52,53,54,55,60,61,62,63,64],'Reacciones exageradas':[4,46,47,56,57,58,59],'Gestos con las manos':Array.from({length:16},(_,i)=>65+i)}
for(let [k,v] of Object.entries(cats)){let d=el('details','',groups);el('summary',k+' · '+v.length,d);for(let n of v){let l=el('label','',d),c=el('input','',l);c.type='checkbox';c.value=list[n-1];l.append(' '+c.value);c.onchange=()=>toggle(c.value)}}
for(let i=1;i<=10;i++)cols.add(new Option(i+' columna'+(i>1?'s':''),i))
function toggle(x){pick(sel.includes(x)?sel.filter(a=>a!==x):[...sel,x])}
function pick(a){if(a.length>20)alert('Máximo de 20 por lámina.');else sel=a;chips.replaceChildren();groups.querySelectorAll('input').forEach(c=>c.checked=sel.includes(c.value));sel.forEach(x=>el('button',x+' ×',chips,()=>toggle(x)));count.textContent=sel.length+'/20';info()}
function add(){let a=custom.value.trim();if(a&&!sel.includes(a))toggle(a);custom.value=''}
custom.onkeydown=e=>{if(e.key==='Enter')add()}
function config(){let [w,h]=ratio.value.split(':').map(Number),n=sel.length,c=Math.min(n||1,+cols.value||Math.max(1,Math.round(Math.sqrt(n*w/h/(w>h?1.32:1)))));return {a:[...sel],c,r:Math.ceil(n/c),w,h,b:bg.value==='Personalizado'?back.value:bg.value,p:power.value,f:fid.value,s:sty.value,individual:!!type.selectedIndex,st:[styleTradition.value,styleTechnique.value,styleMovement.value],hasStyle:!!refs[1]}}
function info(){let q=config();layout.textContent=q.c+' × '+q.r;back.hidden=bg.value!=='Personalizado'}
function syncStyleOptions(){const opt=bg.querySelector('option[value="De la imagen de estilo"]');if(opt)opt.disabled=!refs[1];if(!refs[1]&&bg.value==='De la imagen de estilo')bg.value='Original del sujeto'}
cols.addEventListener('change',()=>{if(current){let q=current.q;q.c=Math.min(q.a.length,+cols.value||Math.max(1,Math.round(Math.sqrt(q.a.length*q.w/q.h/(q.w>q.h?1.32:1)))));q.r=Math.ceil(q.a.length/q.c)}})
settings.onchange=()=>{info();if(current)draw()}
function lockControls(locked){for(const el of controls.children){if(el.id!=='status')el.inert=locked}document.querySelector('header').inert=locked;document.querySelector('main>section').inert=locked;toolbar.inert=locked;$('selection-top').inert=locked}
function load(src){let im=new Image;im.src=src;return im.decode().then(()=>im)}
function readLocalImage(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>typeof reader.result==='string'&&reader.result.startsWith('data:image/')?resolve(reader.result):reject(Error('Formato no admitido'));
  reader.onerror=()=>reject(Error('Error al leer el archivo'));
  reader.onabort=()=>reject(Error('Carga cancelada'));
  reader.readAsDataURL(file);
 });
}
async function ref(inp,i){
 const f=inp.files[0],slot=$('u'+i),rev=++refRevision[i];
 refs[i]=null;slot.style.backgroundImage='';slot.classList.remove('loaded');if(!f){syncStyleOptions();return}
 try{
  const im=await load(await readLocalImage(f));if(rev!==refRevision[i])return;
  const c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/webp',.94));if(rev!==refRevision[i])return;if(!blob||blob.type!=='image/webp')throw Error('No se pudo preparar la referencia');
  const preview=await readLocalImage(blob);if(rev!==refRevision[i])return;
  slot.style.backgroundImage='url("'+preview+'")';slot.classList.add('loaded');refs[i]=blob;syncStyleOptions();
 }catch{if(rev===refRevision[i]){inp.value='';syncStyleOptions();alert('No se pudo leer la imagen. Prueba con un JPG, PNG o WebP válido.')}}
}
function styleSummary(q){return (q.st||[]).map(k=>STYLES[k]).filter(Boolean).join('; ')}
function bgText(q){
 if(q.b==='De la imagen de estilo')return q.hasStyle?'de la imagen de estilo':'original del sujeto';
 if(q.b==='Transparente')return 'transparente y liso, fácil de recortar';
 if(q.b==='Original del sujeto')return 'original del sujeto';
 return q.b;
}
function flowPrompt(q,i){
 let a=i==null?q.a:[q.a[i]],refsText='Imagen 1: identidad del sujeto (edad, ropa y accesorios), parecido '+q.f+'%.';
 if(q.hasStyle)refsText+=' Imagen 2: solo estilo ('+q.s+'%), sin copiar su contenido.';
 function build(styles){return refsText+' Fondo: '+bgText(q)+'. Expresividad: '+q.p+'.'+(styles?' Estilo: '+styles+'.'+(q.hasStyle?' Combínalo.':' Influencia: '+q.s+'%.'):'')+' '+(a.length===1?'Retrato con cabeza y manos.':'Lámina '+q.w+':'+q.h+' ('+q.c+'×'+q.r+'), sin huecos ni márgenes; deja '+(q.c*q.r-a.length)+' celdas vacías.')+' Sin texto, letras, números ni marcas de agua. Orden: '+a.map((v,j)=>(j+1)+'. '+({'Te quiero':'Te quiero (pulgar, índice y meñique)','Rock':'Rock (índice y meñique; pulgar recogido)','Ni idea':'Hombros alzados, palmas arriba','Victoria':'V con índice y corazón','Silencio':'Dedo sobre los labios'}[v]||v)).join('; ')}
 let styles=styleSummary(q),out=build(styles);
 // margen de seguridad antes del límite de 1200 de Flow
 if(Array.from(out).length>1150&&styles){const short=(q.st||[]).map(k=>(STYLES[k]||'').split(':')[0]).filter(Boolean).join('; ');if(short)out=build(short)}
 return out
}
function box(t){heading.textContent=t;bodybox.replaceChildren();if(!modal.open)modal.showModal()}
function crop(im,x,y,w,h){let c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(im,x,y,w,h,0,0,c.width,c.height);return c.toDataURL()}
function split(im,q){let w=im.width/q.c,h=im.height/q.r;return q.a.map((_,j)=>crop(im,j%q.c*w,Math.floor(j/q.c)*h,w,h))}
function nearestRatio(w,h){const rs=[['1:1',1],['16:9',16/9],['9:16',9/16],['4:3',4/3],['3:4',3/4]],a=w/h;return rs.reduce((p,c)=>Math.abs(Math.log(c[1]/a))<Math.abs(Math.log(p[1]/a))?c:p)[0]}
function textPrompt(text){return 'Imagen 1: edita esta ilustración. Conserva el personaje, la expresión, los colores y el estilo. '+
 'Añade el texto exacto «'+text+'» una sola vez, escrito por ti dentro de la ilustración, con letras integradas en el dibujo y del mismo estilo visual, no como tipografía digital superpuesta, grande y legible. '+
 'No repitas el texto ni escribas ningún otro texto, letra, número ni marca de agua. '+
 'Colócalo donde mejor encaje y, si hace falta, ajusta un poco el encuadre para que el texto se lea completo sin tapar la cara.'}
async function imageBase64(im){let c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);let blob=await new Promise(r=>c.toBlob(r,'image/webp',.95));if(!blob)throw Error('No se pudo preparar la imagen.');return (await readLocalImage(blob)).split(',')[1]}
function persistCurrent(){if(!db||!current||current.key==null)return;db.transaction('items','readwrite').objectStore('items').put({q:current.q,data:current.data,name:current.name,baseData:current.baseData},current.key)}
async function display(q,data,name,store=true,baseData=null,key=null){let ims=await Promise.all(data.map(load));let base=Array.from({length:data.length},(_,i)=>Array.isArray(baseData)&&typeof baseData[i]==='string'&&baseData[i]?baseData[i]:data[i]);current={q,data,ims,name,key:key==null?null:key,baseData:base};tag.textContent=name;tiles.replaceChildren();q.a.forEach((v,i)=>el('button',v,tiles,()=>zoom(i)));draw();if(store&&db){const k=Date.now();current.key=k;let s=db.transaction('items','readwrite').objectStore('items');s.put({q,data,name,baseData:current.baseData},k);let all=s.getAllKeys();all.onsuccess=()=>all.result.slice(0,-8).forEach(id=>s.delete(id))}}
function hasTextEdit(i){return !!(current&&i!=null&&current.data[i]!==current.baseData[i])}
async function createTextImage(i,rawText){
 let text=String(rawText||'').trim().slice(0,60);
 if(!current||i==null||!current.ims[i]||busy)return;
 if(!text){showViewerToast('Escribe el texto que quieres que dibuje la IA.',true);viewerText.focus();return}
 const modelButton=document.querySelector('.flow-model.active');if(!modelButton){showViewerToast('Elige un modelo de Google Flow.',true);return}
 if(location.protocol==='file:'){showViewerToast('Abre la versión alojada en atnojs.es para usar Google Flow.',true);return}
 const baseUrl=(current.baseData&&current.baseData[i])||current.data[i],prompt=textPrompt(text);
 if(Array.from(prompt).length>1200){showViewerToast('El texto es demasiado largo para Flow.',true);return}
 closeViewer();busy=true;lockControls(true);let msg=$('status'),ok=false,err='';
 try{
  showLoading('Preparando el texto...');msg.textContent='Creando texto con IA...';setSecondary('Preparando el texto...');
  const baseIm=await load(baseUrl),ref=await imageBase64(baseIm);
  const src=await requestFlow({model:modelButton.dataset.model,refs:[ref],prompt,ratio:nearestRatio(baseIm.width,baseIm.height)},msg);
  const im=await load(src);current.data[i]=crop(im,0,0,im.width,im.height);current.ims[i]=im;draw();persistCurrent();msg.textContent='Texto creado con IA en la imagen elegida.';ok=true;
 }catch(e){err='No se pudo crear el texto. '+e.message;msg.textContent=err}
 finally{busy=false;hideLoading();lockControls(false)}
 if(current&&current.ims[i]){zoom(i);viewerText.value=text;showViewerToast(ok?'Texto creado con IA solo en esta imagen.':err,!ok)}
}
async function restoreBaseImage(i){
 if(!current||i==null||!hasTextEdit(i))return;
 try{
  const src=current.baseData[i],im=await load(src);current.data[i]=src;current.ims[i]=im;draw();persistCurrent();
  if(viewer.open&&viewerIndex===i){viewerImg.src=src;if(window.AntigravityLightboxZoom)window.AntigravityLightboxZoom.reset();viewerText.value='';viewerTextClear.hidden=true;showViewerToast('Imagen original restaurada.')}
 }catch{showViewerToast('No se pudo restaurar la imagen original.',true)}
}
function draw(){let {q,ims}=current,[w,h]=ratio.value.split(':').map(Number),m=res.value/Math.max(w,h);cv.width=Math.round(w*m);cv.height=Math.round(h*m);let g=cv.getContext('2d'),W=cv.width/q.c,H=cv.height/q.r,gap=Math.max(2,Math.min(W,H)*.022),L=labels.checked?Math.min(H*.16,W*.17):0
ims.forEach((im,j)=>{let x=j%q.c*W+gap,y=Math.floor(j/q.c)*H+gap,a=W-gap*2,b=H-gap*2-L,s=Math.max(a/im.width,b/im.height);g.save();g.beginPath();g.roundRect(x,y,a,b+L,gap*1.7);g.clip();g.drawImage(im,x+(a-im.width*s)/2,y+(b-im.height*s)*.32,im.width*s,im.height*s);if(L){g.fillStyle='white';g.fillRect(x,y+b,a,L);g.fillStyle='#111018';g.textAlign='center';g.textBaseline='middle';g.font='900 '+L*.58+'px Arial';g.fillText(q.a[j].toUpperCase(),x+a/2,y+b+L*.54,a*.94)}g.restore()});dims.textContent=cv.width+' × '+cv.height+' px · '+q.c+' × '+q.r}
function download(url,n){let a=document.createElement('a');a.href=url;a.download=n;a.click()}
function save(c,n){download(c.toDataURL(),n)}
function filename(i){return (i+1)+'-'+current.q.a[i].replace(/[^a-zA-Z0-9áéíóúñüÁÉÍÓÚÑÜ -]/g,'_')+'.png'}
function zoom(i){if(!current)return;viewerIndex=i==null?null:i;let title=i==null?'Lámina completa':current.q.a[i];openViewer(title,i==null?cv.toDataURL():current.data[i],()=>{if(i!=null){el('button','Descargar PNG',viewerActions,()=>download(current.data[i],filename(i)));el('button','Regenerar con IA',viewerActions,()=>{closeViewer();start(i)})}});viewerCaption.hidden=i==null;viewer.classList.toggle('has-caption',i!=null);viewerText.value='';viewerTextClear.hidden=!hasTextEdit(i);hideViewerToast()}
async function importSheet(input){let f=input.files[0];input.value='';if(!f||busy)return;let q=config();if(!sel.length)return alert('Selecciona los gestos en orden.');if(!confirm('Dividir en '+q.c+' columnas y '+q.r+' filas según tu selección actual. ¿Continuar?'))return;try{const im=await load(await readLocalImage(f));if(im.width<q.c||im.height<q.r)throw Error();await display(q,split(im,q),'IMPORTACIÓN LOCAL')}catch{alert('No se pudo importar la imagen.')}}
function hist(){box('Historial local');el('p','Últimas 8 láminas de este navegador. Para regenerar, vuelve a cargar las referencias originales.',bodybox);if(!db)return;let h=el('div','',bodybox);h.id='history';let req=db.transaction('items').objectStore('items').openCursor(null,'prev');req.onsuccess=()=>{let c=req.result;if(!c)return;let {q,data,name,baseData}=c.value;el('button',new Date(c.key).toLocaleString('es')+' · '+q.a.length+' gestos · '+q.a[0],h,()=>{if(busy)return;cols.value=q.c;ratio.value=q.w+':'+q.h;pick(q.a);display(q,data,name,false,baseData,c.key);modal.close()});c.continue()};el('button','Vaciar historial',bodybox,()=>{if(confirm('¿Borrar todo el historial local?')){db.transaction('items','readwrite').objectStore('items').clear();modal.close()}})}
async function flowReply(options={},suffix=''){
  const res=await fetch(queueUrl+suffix,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000),...options});
  let d;try{d=await res.json()}catch{throw Error('La cola no devolvió una respuesta válida.')}
  if(!res.ok||!d.ok)throw Error(typeof d.error==='string'?d.error.slice(0,400):'La cola de Flow rechazó la petición.');return d;
}
function flowPost(body){return flowReply({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
async function requestFlow(job,msg){
  const promptLength=Array.from(job.prompt).length;
  if(promptLength>1200)throw Error('El texto suma '+promptLength+' caracteres y Flow admite 1200. Reduce gestos o acorta los nombres personalizados o el fondo.');
  if(job.refs.length<1||job.refs.length>2||job.refs.some(r=>r.length>4_200_000))throw Error('Carga el sujeto y, si la usas, una referencia de estilo más ligera.');
  let ping;try{ping=await flowReply({},'?action=ping')}catch{throw Error('No se pudo consultar Flow. No se enviaron las imágenes.')}
  if(!ping.worker)throw Error('El conector de Google Flow de tu PC está desconectado. No se enviaron las imágenes.');
  setSecondary('Enviando la solicitud a Google Flow...');
  let id;try{const p=await flowPost({action:'request',count:1,type:'image',model:job.model,ratio:job.ratio,prompt:job.prompt,refs:job.refs.map(r=>'data:image/webp;base64,'+r)});id=p.ids?.[0]}catch(e){if(e.name==='TimeoutError'||e.name==='TypeError')throw Error('No se pudo confirmar la petición. Revisa el historial de Flow antes de repetir.');throw e}
  if(typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id))throw Error('Flow no confirmó el trabajo. Revisa su historial antes de repetir.');
  setSecondary('En cola...');
  const deadline=Date.now()+395000, label=msg.textContent;
  while(Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,2400));
    let s;try{s=(await flowPost({action:'status',ids:[id]})).jobs?.[id]}catch{continue}
    if(s?.status==='missing')throw Error('El trabajo ya no está en la cola de Flow.');
    if(s?.status==='error')throw Error(typeof s.error==='string'?s.error.slice(0,400):'Flow no pudo generar la imagen.');
    if(s?.status==='done'){
      const response=await fetch(queueUrl+'?action=img&id='+id,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
      const file=await response.blob();if(!response.ok||file.size<32||file.size>20*1024*1024||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Flow terminó, pero no se pudo descargar su imagen.');
      return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('No se pudo leer el resultado.'));reader.readAsDataURL(file)});
    }
    msg.textContent=label+(s?.status==='running'?' Flow está generando.':' En cola.');
    setSecondary(s?.status==='running'?'Flow está generando...':'En cola...');
  }
  throw Error('Flow sigue sin devolver la imagen. Revisa su historial antes de repetir.');
}
async function start(i){if(busy)return;let q=i==null?config():{...config(),a:current.q.a,c:current.q.c,r:current.q.r},single=i!=null||q.individual,n=i==null&&single?q.a.length:1
if(!q.a.length)return $('status').textContent='Selecciona al menos un gesto.'
if(!refs[0])return $('status').textContent='Sube una imagen de sujeto para generar.'
if(location.protocol==='file:')return $('status').textContent='Abre la versión alojada en atnojs.es para usar Google Flow.'
const modelButton=document.querySelector('.flow-model.active');if(!modelButton)return $('status').textContent='Elige un modelo de Google Flow.'
const model=modelButton.dataset.model,modelName=modelButton.dataset.label||model;
let base=i==null?null:[...(current.baseData||current.data)];
busy=true;lockControls(true);let data=i==null?[]:[...current.data],msg=$('status');try{showLoading('Preparando la solicitud...');msg.textContent='';for(let j=0;j<n;j++){msg.textContent='Generando '+(j+1)+' de '+n+'…';setSecondary('Generando '+(j+1)+' de '+n+'...');const activeRefs=refs.filter(Boolean);let images=await Promise.all(activeRefs.map(blob=>new Promise((resolve,reject)=>{let r=new FileReader;r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('No se pudo leer una referencia.'));r.readAsDataURL(blob)})));let src=await requestFlow({model,refs:images,prompt:flowPrompt(q,i??(single?j:null)),ratio:single?'1:1':q.w+':'+q.h},msg);if(single){let im=await load(src);data[i??j]=crop(im,0,0,im.width,im.height)}else data=split(await load(src),q)}
if(i!=null)base[i]=data[i];await display(q,data,'GOOGLE FLOW · '+modelName.toUpperCase(),true,base);msg.textContent='Lámina lista.'}catch(e){if(i==null&&data.length)await display({...q,a:q.a.slice(0,data.length),r:Math.ceil(data.length/q.c)},data,'RESULTADO PARCIAL');msg.textContent='No se completó. '+e.message}finally{busy=false;hideLoading();lockControls(false)}}
function zipAll(){let files=[],dir=[],offset=0,sz=0;const u=n=>[n&255,n>>>8&255],v=n=>[...u(n),...u(n>>>16)]
current.data.forEach((d,i)=>{let a=Uint8Array.from(atob(d.split(',')[1]),x=>x.charCodeAt(0)),name=new TextEncoder().encode(filename(i)),crc=-1;for(let x of a){crc^=x;for(let j=8;j--;)crc=crc>>>1^((crc&1)?0xedb88320:0)}let common=[...u(20),...u(2048),...u(0),...u(0),...u(33),...v(~crc),...v(a.length),...v(a.length),...u(name.length),0,0],h=new Uint8Array([80,75,3,4,...common,...name]),c=new Uint8Array([80,75,1,2,20,0,...common,...Array(10).fill(0),...v(offset),...name]);files.push(h,a);dir.push(c);offset+=h.length+a.length;sz+=c.length})
let url=URL.createObjectURL(new Blob([...files,...dir,new Uint8Array([80,75,5,6,0,0,0,0,...u(dir.length),...u(dir.length),...v(sz),...v(offset),0,0])],{type:'application/zip'}));download(url,'Expresiones.zip');setTimeout(()=>URL.revokeObjectURL(url),60000)}
syncStyleOptions();pick(list.slice(0,6));
const initial=config(), demo=document.createElement('canvas');demo.width=1536;demo.height=864;
const ctx=demo.getContext('2d'),colors=['#f5d477','#f69795','#99c9e8','#a6c5a1','#c4b5e9','#eeaf7f'];
initial.a.forEach((v,i)=>{const w=demo.width/initial.c,h=demo.height/initial.r,x=(i%initial.c)*w,y=Math.floor(i/initial.c)*h;ctx.save();ctx.translate(x+w/2,y+h/2);ctx.scale(w/256,h/256);ctx.fillStyle=colors[i];ctx.fillRect(-128,-128,256,256);ctx.strokeStyle='#251b3b';ctx.lineWidth=7;ctx.lineCap='round';ctx.fillStyle='#ffedda';ctx.beginPath();ctx.ellipse(0,0,77,85,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#251b3b';ctx.fillRect(-36,-18,8,i===3?30:19);ctx.fillRect(28,-18,8,i===3?30:19);ctx.beginPath();if(i===3){ctx.ellipse(0,41,18,24,0,0,Math.PI*2)}else if(i===2||i===4){ctx.moveTo(-26,38);ctx.quadraticCurveTo(0,20,26,38)}else{ctx.moveTo(-26,35);ctx.quadraticCurveTo(0,i===0?37:70,26,35)}ctx.stroke();ctx.restore()});
display(initial,split(demo,initial),'EJEMPLO · ILUSTRACIÓN',false);
try{let req=indexedDB.open('expressionStudio',1);req.onupgradeneeded=()=>req.result.createObjectStore('items');req.onsuccess=()=>db=req.result}catch{}
</script></html>
