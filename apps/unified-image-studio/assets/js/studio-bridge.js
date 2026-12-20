// Flow Studio comparte origen y conserva su cola y sus herramientas al volver al lienzo.
export function bindStudio({state, renderer, importFiles, closePanels}) {
  const byId = id => document.getElementById(id);
  const dialog = byId('flowStudio');
  const frame = byId('flowFrame');
  const info = text => { byId('flowMessage').textContent = text; };
  const path = new URL('../flow_studio_hoola_v2/', location.href);
  let ready;
  let previousPrompt = '';
  let previousCanvas = '';
  let previousSource = '';
  let observer;
  let busy = false;

  async function bringBack(img, button) {
    if (busy) return;
    busy = button.disabled = true;
    try {
      const url = new URL(img.src);
      if (url.protocol !== 'data:' && url.origin !== location.origin) throw Error('Origen de imagen no válido.');
      const response = await fetch(url);
      if (!response.ok) throw Error('No se pudo leer el resultado.');
      const blob = await response.blob();
      const ext = {'image/png':'png','image/webp':'webp','image/jpeg':'jpg'}[blob.type];
      if (!ext) throw Error('Descarga la imagen e impórtala como PNG, JPG o WebP.');
      const count = state.doc?.layers.length || 0;
      await importFiles([new File([blob], 'Flow-' + Date.now() + '.' + ext, {type:blob.type})]);
      if (!(state.doc?.layers.length > count)) throw Error('No se pudo añadir la capa. Revisa el formato y el tamaño.');
      if (dialog.open) dialog.close();
      closePanels();
    } catch (e) { info(e.message); }
    finally { busy = button.disabled = false; }
  }

  function install(doc) {
    const decorate = () => {
      for (const media of doc.querySelectorAll('.card.is-done .card-media')) {
        const image = media.querySelector('img');
        if (!image || media.querySelector('.uis-import')) continue;
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'chip uis-import';
        btn.textContent = '+ Al lienzo';
        btn.style.cssText = 'position:absolute;top:8px;left:8px;z-index:6;background:#06393e;color:white;border:1px solid #00d0d0;padding:7px;cursor:pointer';
        btn.onclick = e => { e.stopPropagation(); bringBack(image,btn); };
        media.append(btn);
      }
    };
    observer?.disconnect();
    observer = new MutationObserver(decorate);
    observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    decorate();
  }

  function load() {
    if (ready && !frame.contentDocument?.getElementById('modeEdit')) ready = null;
    if (!ready) ready = new Promise((resolve,reject) => {
      const fail = () => { ready = null; reject(Error('Flow Studio no está disponible. Comprueba la conexión y vuelve a abrirlo.')); };
      const timer = setTimeout(fail,20000);
      frame.onload = () => {
        clearTimeout(timer);
        const doc = frame.contentDocument;
        if (!doc?.getElementById('modeEdit') || doc.location.pathname !== path.pathname) return fail();
        install(doc);
        resolve(doc);
      };
      frame.src = path.href;
    });
    return ready;
  }

  async function open(edit) {
    dialog.showModal();
    info('Abriendo Flow Studio…');
    try {
      const doc = await load();
      if (!dialog.open) return;
      const get = id => doc.getElementById(id);
      get(edit ? 'modeEdit' : 'modeGenerate').click();
      const prompt = byId(edit ? 'inpaintPrompt' : 'promptInput').value;
      const current = get('prompt').value;
      if (!current || current === previousPrompt || (prompt && prompt !== current &&
          confirm('Hay un borrador distinto en Flow. ¿Sustituirlo por el texto del estudio?'))) {
        get('prompt').value = prompt.slice(0,get('prompt').maxLength);
        previousPrompt = get('prompt').value;
        get('prompt').dispatchEvent(new Event('input',{bubbles:true}));
      }
      if (edit) {
        const composite = renderer.compositeToCanvas();
        const blob = await new Promise(resolve => composite.toBlob(resolve));
        if (!blob) throw Error('No se pudo preparar el lienzo.');
        const transfer = new DataTransfer();
        transfer.items.add(new File([blob],'Lienzo.png',{type:'image/png'}));
        const bytes = await blob.arrayBuffer();
        const fingerprint = crypto.subtle ? String(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))) : null;
        if (!fingerprint || fingerprint !== previousCanvas || get('sourceThumb').hidden || get('sourceThumb').src !== previousSource) {
          get('sourceThumb').addEventListener('load', () => {
            previousSource = get('sourceThumb').src;
            previousCanvas = fingerprint;
          }, {once:true});
          get('sourceInput').files = transfer.files;
          get('sourceInput').dispatchEvent(new Event('change',{bubbles:true}));
        }
      }
      const option = [...doc.querySelectorAll('[data-model]')].find(b=>b.dataset.model === state.ui.model);
      if (option && option.getAttribute('aria-pressed') !== 'true') option.click();
      info((edit ? 'Usa «Crear máscara» para delimitar zonas. ' : '') + 'Revisa modelo y texto. Pulsa «+ Al lienzo» en una imagen para añadirla como capa.');
    } catch (e) { info(e.message); }
  }
  byId('flowCreate').onclick = () => open(false);
  byId('flowEdit').onclick = () => open(true);
  byId('flowReturn').onclick = () => dialog.close();
}
