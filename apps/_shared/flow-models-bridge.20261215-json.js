/**
 * Puente compartido de los 4 modelos Flow gratis para apps que solo tienen API.
 *
 * - Inyecta un grupo FLOW en el selector existente (una sola vez).
 * - Si el usuario elige un modelo flow-*, envuelve fetch() hacia proxy.php:
 *   encola en FlowClient, espera el resultado y devuelve un JSON con TODAS las
 *   formas que usan los frontends del proyecto (image, dataUrl, imageUrl y
 *   candidates/inlineData).
 * - No toca las apps que ya tienen Flow propio: si detecta botones flow-* en el
 *   selector, no inyecta nada y deja el fetch intacto.
 */
(function () {
  'use strict';
  if (window.__flowModelsBridge) return;
  window.__flowModelsBridge = true;

  var FLOW = {
    'flow-nano-banana-3': 'Nano Banana 3',
    'flow-nano-banana-2': 'Nano Banana 2',
    'flow-nano-banana-pro': 'Nano Banana Pro',
    'flow-nano-banana-2-lite': 'Nano Banana 2 Lite'
  };
  var selected = null;
  var userTouched = false;
  var clientPromise = null;
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  var injectQueued = false;

  function isFlow(id) { return Object.prototype.hasOwnProperty.call(FLOW, String(id || '')); }

  function loadClient() {
    if (window.FlowClient) return Promise.resolve(window.FlowClient);
    if (clientPromise) return clientPromise;
    clientPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = '/apps/_shared/flow-client.20261210.js?v=1';
      s.async = true;
      s.onload = function () {
        if (window.FlowClient) resolve(window.FlowClient);
        else reject(new Error('FlowClient no se inicializó.'));
      };
      s.onerror = function () { reject(new Error('No se pudo cargar el conector de Flow.')); };
      document.head.appendChild(s);
    });
    return clientPromise;
  }

  function markFlow(btn) {
    var host = btn.closest('#model-selector, .model-selector, .model-provider-layout, #modelSelector, #story-model-selector') || document;
    host.querySelectorAll('[data-model]').forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('active', on);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function clearFlow() {
    document.querySelectorAll('[data-model^="flow-"]').forEach(function (b) {
      b.classList.remove('active', 'is-active');
      b.setAttribute('aria-pressed', 'false');
    });
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-model]') : null;
    if (!btn) return;
    userTouched = true;
    var id = btn.getAttribute('data-model');
    if (isFlow(id)) {
      selected = id;
      markFlow(btn);
      if (window.FlowClient) window.FlowClient.start();
    } else {
      selected = null;
      clearFlow();
    }
  }, true);


  function injectStyle() {
    if (document.getElementById('flow-bridge-style')) return;
    var style = document.createElement('style');
    style.id = 'flow-bridge-style';
    style.textContent = '.flow-bridge-host{max-width:100%!important;min-width:0!important;flex-wrap:wrap!important;width:100%!important;}' +
      '[data-flow-bridge]{max-width:100%!important;min-width:0!important;flex:0 1 auto!important;}' +
      '[data-flow-bridge] .model-toggle-group{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;max-width:100%!important;}' +
      '[data-flow-bridge] .model-toggle{max-width:100%!important;white-space:normal!important;font-size:.68rem!important;padding:.45rem .55rem!important;}' +
      '@media(max-width:480px){[data-flow-bridge]{flex:1 1 100%!important;width:100%!important;}[data-flow-bridge] .model-toggle-group{width:100%!important;}}';
    document.head.appendChild(style);
  }


  var defaultApplied = false;
  function applyDefaultFlow() {
    if (userTouched) return;
    var lites = document.querySelectorAll('[data-model="flow-nano-banana-2-lite"]');
    if (!lites.length) return;
    selected = 'flow-nano-banana-2-lite';
    document.querySelectorAll('[data-model]').forEach(function (b) {
      var on = b.getAttribute('data-model') === 'flow-nano-banana-2-lite';
      b.classList.toggle('active', on);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    defaultApplied = true;
    if (window.FlowClient) window.FlowClient.start();
  }

  function inject() {
    if (injectQueued) return;
    injectQueued = true;
    setTimeout(function () {
      injectQueued = false;
      injectStyle();
      var hosts = document.querySelectorAll('#model-selector, .model-selector, #modelSelector, #story-model-selector, .model-provider-layout');
      for (var i = 0; i < hosts.length; i++) {
        var host = hosts[i];
        host.classList.add('flow-bridge-host');
        if (host.closest('[data-flow-bridge-host]') || host.hasAttribute('data-flow-bridge-host') || host.querySelector('[data-flow-bridge]') || host.querySelector('[data-model^="flow-"]')) continue;
        var target = host.querySelector('.model-provider-layout') || host;
        var sample = host.querySelector('[data-model]');
        var cls = sample ? String(sample.className).replace(/\b(active|is-active)\b/g, '').trim() : 'model-toggle';
        if (!cls) cls = 'model-toggle';
        var group = document.createElement('div');
        group.setAttribute('data-flow-bridge', '1');
        group.className = 'model-provider-column flow-bridge-group';
        group.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:.35rem;width:100%;max-width:100%;flex:0 0 100%;';
        var title = document.createElement('span');
        title.className = 'model-provider-title';
        title.textContent = 'FLOW';
        group.appendChild(title);
        var hint = document.createElement('span');
        hint.className = 'model-quality-hint';
        hint.textContent = 'Gratis · PC';
        group.appendChild(hint);
        var box = document.createElement('div');
        box.className = 'model-toggle-group';
        Object.keys(FLOW).forEach(function (id) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = cls;
          b.setAttribute('data-model', id);
          b.setAttribute('aria-pressed', 'false');
          b.setAttribute('data-tooltip', 'Flow · ' + FLOW[id] + ' (gratis en el PC)');
          b.textContent = id === 'flow-nano-banana-3' ? 'NANO BANANA 3' : (id === 'flow-nano-banana-2' ? 'NANO BANANA 2' : (id === 'flow-nano-banana-pro' ? 'NANO BANANA PRO' : 'NANO BANANA 2 LITE'));
          box.appendChild(b);
        });
        group.appendChild(box);
        var mount = target.parentElement || target;
        mount.appendChild(group);
        host.setAttribute('data-flow-bridge-host', '1');
        target.setAttribute('data-flow-bridge-host', '1');
      }
      applyDefaultFlow();
    }, 0);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
  new MutationObserver(inject).observe(document.documentElement, { childList: true, subtree: true });

  function textOf(value) {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join('\n');
    if (value && typeof value === 'object') {
      if (typeof value.text === 'string') return value.text.trim();
      if (typeof value.content === 'string') return value.content.trim();
    }
    return '';
  }

  function promptFrom(body) {
    var p = textOf(body.prompt);
    if (p) return p;
    p = textOf(body.message);
    if (p) return p;
    if (body.contents) {
      var parts = Array.isArray(body.contents) ? body.contents : [body.contents];
      for (var i = 0; i < parts.length; i++) {
        var c = parts[i];
        if (c && c.parts) { p = textOf(c.parts); if (p) return p; }
      }
    }
    if (Array.isArray(body.messages)) {
      p = textOf(body.messages.map(function (m) { return m && m.content; }));
      if (p) return p;
    }
    return '';
  }

  function asDataUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    var v = value.trim();
    if (/^data:image\//i.test(v)) return v;
    if (/^https?:\/\//i.test(v)) return v;
    return 'data:image/jpeg;base64,' + v.replace(/\s+/g, '');
  }

  function pushImage(out, value) {
    if (!value) return;
    if (typeof value === 'string') { var u = asDataUrl(value); if (u) out.push(u); return; }
    if (Array.isArray(value)) { value.forEach(function (x) { pushImage(out, x); }); return; }
    if (typeof value === 'object') {
      if (value.data) pushImage(out, 'data:' + (value.mimeType || value.mime_type || 'image/jpeg') + ';base64,' + value.data);
      else if (value.url) pushImage(out, value.url);
    }
  }

  function refsFrom(body) {
    var out = [];
    ['image', 'imageData', 'subject', 'referenceImage', 'backgroundImage', 'imageA', 'imageB'].forEach(function (k) { pushImage(out, body[k]); });
    pushImage(out, body.images);
    if (body.contents) {
      var cs = Array.isArray(body.contents) ? body.contents : [body.contents];
      cs.forEach(function (c) {
        (c && c.parts ? c.parts : []).forEach(function (p) {
          if (p && (p.inlineData || p.inline_data)) pushImage(out, p.inlineData || p.inline_data);
        });
      });
    }
    return out.slice(0, 2);
  }

  function ratioFrom(body) {
    var r = body.aspectRatio || body.aspect_ratio || (body.generationConfig && body.generationConfig.imageConfig && body.generationConfig.imageConfig.aspectRatio) || '1:1';
    var map = { '1:1': '1:1', '3:4': '3:4', '4:3': '4:3', '16:9': '16:9', '9:16': '9:16', '2:3': '3:4', '3:2': '4:3', '4:5': '3:4', '5:4': '4:3', '21:9': '16:9' };
    return map[String(r)] || '1:1';
  }

  function responseFor(dataUrl, model, isChat, body) {
    var m = /^data:([^;]+);base64,(.*)$/i.exec(dataUrl || '');
    var mime = m ? m[1] : 'image/png';
    var b64 = m ? m[2] : '';
    if (isChat) {
      return new Response(JSON.stringify({
        conversacion_id: (body && body.conversacion_id) || null,
        respuesta: 'Imagen generada con Flow.',
        imagen_url: dataUrl,
        fase: 'cualificacion'
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    var payload = {
      success: true, type: 'image', provider: 'flow', model: model,
      mimeType: mime, image: b64, dataUrl: dataUrl, imageUrl: dataUrl,
      candidates: [{ content: { parts: [{ inlineData: { mimeType: mime, data: b64 } }] } }]
    };
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  function errorResponse(err) {
    return new Response(JSON.stringify({ success: false, error: { message: String(err && err.message || err) } }), {
      status: 502, headers: { 'Content-Type': 'application/json' }
    });
  }

  function flowFetch(prompt, refs, ratio, model, isChat, body) {
    return loadClient().then(function (client) {
      client.start();
      return client.request({ prompt: prompt, ratio: ratio, model: FLOW[model], count: 1, refs: refs }).then(function (queued) {
        var ids = (queued && queued.ids) || [];
        if (!ids.length) throw new Error('La cola de Flow no devolvió trabajo.');
        // The local worker can take 5 minutes after a queued image starts.
        // Leave extra time for the queue and final download, without resending the job.
        return client.waitJob(ids[0], { timeoutMs: 420000 });
      }).then(function (job) {
        var jobUrl = String((job && job.url) || '');
        if (!/^https?:\/\//i.test(jobUrl)) jobUrl = client.QUEUE_DIR + jobUrl.replace(/^\.?\//, '');
        return client.imageToDataUrl(jobUrl);
      }).then(function (url) {
        return responseFor(url, model, isChat, body);
      });
    }).catch(errorResponse);
  }

  if (nativeFetch) {
    window.fetch = function (input, init) {
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        if (selected && isFlow(selected) && init && typeof init.body === 'string') {
          var isChat = /api\.php\?action=chat/i.test(url);
          if (/proxy\.php(?:$|[?#])/i.test(url) || isChat) {
            var body = JSON.parse(init.body);
            var prompt = isChat ? textOf(body.message) : promptFrom(body);
            if (prompt) return flowFetch(prompt, refsFrom(body), ratioFrom(body), selected, isChat, body);
          }
        }
      } catch (e) { /* deja pasar el fetch original */ }
      return nativeFetch.apply(this, arguments);
    };
  }
})();
