/* Flow Studio V2. El menú nativo conserva las tres pieles propias y
   habilita Bruma, Nácar y la preferencia global con el catálogo compartido.
   La clave histórica queda como respaldo si no hay elección en el Centro. */
(() => {
    'use strict';

    const KEY = 'flow_studio_hoola_v2.estilo';
    const THEMES = {
        original: { label: 'Original', rotulo: 'Original' },
        aurora: { label: 'Aurora', rotulo: 'Aurora' },
        orbita: { label: 'Órbita', rotulo: 'Órbita' },
    };
    Object.assign(THEMES,{bruma:{label:'Bruma',rotulo:'Bruma'},nacar:{label:'Nácar',rotulo:'Nácar'}});
    let shared=null;
    const estiloPersonalizado=document.createElement('style');
    estiloPersonalizado.textContent=`
      html[data-ag-app="flow"][data-ag-personalizado] body{background:var(--ag-bg) fixed!important;color:var(--ag-ink);font-family:var(--ag-font,system-ui)}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(.smoke-stage,.ambient-grid),html[data-ag-app="flow"][data-ag-personalizado] body::before,html[data-ag-app="flow"][data-ag-personalizado] body::after{display:none!important}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(.panel,.topbar,.glass,.mode-switch,.estilo-trigger,.composer-actions,.composer-footer,.panel-footer,.panel-head,.pc,.grid,.empty,.control,textarea,input,button,select){
        background:var(--ag-panel)!important;border-color:var(--ag-line)!important;color:var(--ag-ink)!important}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(.panel,.topbar){box-shadow:var(--ag-shadow)!important}
      html[data-ag-app="flow"][data-ag-personalizado] body .panel{border-radius:var(--ag-radio)!important}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(.panel,.topbar,.estilo-picker) :is(h1,h2,h3,p,label,legend,button,span,small,b,i,strong,a,div){
        color:var(--ag-ink)!important;text-shadow:none!important;-webkit-text-fill-color:currentColor}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(input,textarea)::placeholder{color:var(--ag-muted)!important;opacity:1}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(.panel,.topbar) :is(.btn-generate,.is-active,button[aria-pressed=true]){
        background:var(--ag-action)!important;color:var(--ag-action-ink,white)!important}
      html[data-ag-app="flow"][data-ag-personalizado] body :is(.panel,.topbar) :is(.btn-generate,.is-active,button[aria-pressed=true]) *{color:var(--ag-action-ink,white)!important}
    `;
    document.head.append(estiloPersonalizado);
    const DEFAULT = 'aurora';

    const root = document.documentElement;
    const picker = document.getElementById('estiloPicker');
    const button = document.getElementById('cambiar-estilo');
    const menu = document.getElementById('estiloMenu');
    const label = document.getElementById('estiloActual');
    const rotulo = document.getElementById('estiloActualRotulo');
    const options = Array.from(document.querySelectorAll('[data-estilo-opcion]'));
    const auroraCss = document.getElementById('aurora-theme');
    const auroraBg = document.getElementById('aurora-bg');
    const orbitaBg = document.getElementById('orbita-bg');
    if (!picker || !button || !menu || !options.length) return;

    const normalize = (value) => (Object.prototype.hasOwnProperty.call(THEMES, value) ? value : DEFAULT);
    const stored = () => {
        try { return localStorage.getItem(KEY); } catch { return null; }
    };

    // Cintas de luz de Aurora (semilla 879): se dibujan una sola vez.
    function paintAurora() {
        const sky = auroraBg && auroraBg.querySelector('.aurora');
        if (!sky || sky.querySelector('canvas')) return;
        let seed = 879;
        const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < 2; i++) {
            const canvas = document.createElement('canvas');
            canvas.width = 1800;
            canvas.height = 1000;
            canvas.setAttribute('aria-hidden', 'true');
            sky.append(canvas);
            const c = canvas.getContext('2d');
            if (!c) return;
            c.globalCompositeOperation = 'lighter';
            const hue = i ? 265 : 177;
            function y(x, t) {
                const u = x / 1800, a = Math.sin(u * 16 + t * .8), b = Math.sin(u * 33 + t * 1.5);
                return (i ? 760 : 500) - (i ? 110 : 230) * Math.exp(-Math.pow((u - .99) / .082, 2)) + a * (i ? 46 : 98) + b * (i ? 14 : 34) + (i ? 0 : 92 * Math.sin(u * 8)) +
                    t * (30 + 27 * Math.sin(u * 20)) + 12 * Math.sin(u * 57 + t);
            }
            for (let x = 0; x < 1800; x++) {
                const h = y(x, 0), size = 190 + 75 * Math.sin(x / 55) + random() * 30;
                const g = c.createLinearGradient(0, h - size * 1.7, 0, h + size * .5);
                const col = 'hsla(' + (hue + 20 * Math.sin(x / 140)) + ',100%,53%,';
                for (const [p, v] of [[0, 0], [.45, .09], [.68, .56], [.77, .67], [.84, .24], [1, 0]]) {
                    g.addColorStop(p, col + v * (.7 + random() * .3) + ')');
                }
                c.fillStyle = g;
                c.fillRect(x, 0, 1, 1000);
            }
            for (let j = 0; j < 130; j++) {
                const t = (random() - .5) * 2.9;
                c.strokeStyle = 'hsla(' + (hue + random() * 28) + ',100%,66%,' + (.014 + random() * .035) + ')';
                c.lineWidth = random() * 3 + .6;
                c.beginPath();
                for (let x = 0; x <= 1800; x += 3) c.lineTo(x, y(x, t) + Math.sin(x / 62 + j) * 4);
                c.stroke();
            }
            for (let j = 0; j < 970; j++) {
                const x = random() * 1800, h = random() * 1000, r = random() ** 6 * 2 + .35;
                c.fillStyle = 'hsla(' + hue + ',90%,72%,' + random() * .7 + ')';
                c.beginPath();
                c.arc(x, h, r, 0, 7);
                c.fill();
            }
        }
    }

    let isOpen = false;
    let current = normalize(root.dataset.estilo || stored());

    const visibleOptions = () => [...options.filter((option) => !option.hidden),document.getElementById('irCentro')];

    let preview=false, closeTimer;
    function restore(){
        if(!preview)return;
        preview=false;
        applyTheme(current,false,true);
    }
    function setOpen(open, focusOption) {
        clearTimeout(closeTimer);
        if(!open)restore();
        isOpen = open;
        menu.hidden = !open;
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && focusOption) {
            const first = visibleOptions()[0];
            if (first) first.focus();
        }
    }

    function applyTheme(theme, persist, transient=false) {
        const next = normalize(theme);
        if(!transient){current=next;preview=false}
        const visual=THEMES[next].baseVisual||next;
        root.toggleAttribute('data-ag-personalizado',Boolean(THEMES[next].custom&&!THEMES[next].baseVisual));
        if(visual!==next)root.dataset.agRelieve=next;
        else delete root.dataset.agRelieve;
        if(visual==='original')delete root.dataset.agTema;
        else root.dataset.agTema=visual;
        root.dataset.estilo = visual;
        if (auroraCss) auroraCss.media = visual === 'aurora' ? 'all' : 'not all';
        if (auroraBg) auroraBg.hidden = visual !== 'aurora';
        if (orbitaBg) orbitaBg.hidden = visual !== 'orbita';
        const meta = THEMES[next];
        if (label) label.textContent = meta.label;
        if (rotulo) rotulo.textContent = meta.rotulo + ' / 01';
        // El nombre accesible incluye el texto visible («Estilo Aurora») para
        // cumplir label-content-name-mismatch; el resto anuncia la acción.
        button.setAttribute('aria-label', 'Estilo ' + meta.label + ' · cambiar estilo');
        if(transient)return;
        options.forEach((option) => {
            const id=option.dataset.estiloOpcion;
            const config=shared?.config('flow');
            option.hidden=id==='auto'?(!config||config.choice==='auto'||config.global==='original'||config.options.length===1||!config.options.some(t=>t.id===config.global)):
              id===next||!(config?config.options.some(t=>t.id===id):['original','aurora','orbita'].includes(id));
            if(id==='auto'&&config)option.querySelector('small').textContent=config.options.find(t=>t.id===config.global)?.nombre||'Original';
        });
        if (isOpen) setOpen(false, false);
        if (persist) {
            try { localStorage.setItem(KEY, next); } catch { /* almacenamiento bloqueado: vale para esta sesión */ }
        }
    }

    import('/apps/centro-estilos/biblioteca/selector.js?v=62').then(async ({listo,sistema})=>{
        if(!await listo)return;
        shared=sistema;
        const sync=()=>{
            const config=sistema.config('flow');
            for(const t of config.options.filter(t=>t.custom)){
                THEMES[t.id]={custom:true,label:t.nombre,rotulo:t.nombre,baseVisual:t.extras?.baseVisual};
                if(options.some(b=>b.dataset.estiloOpcion===t.id))continue;
                const opcion=menu.querySelector('[data-estilo-opcion="bruma"]').cloneNode(true);
                opcion.dataset.estiloOpcion=t.id;
                opcion.querySelector('b').textContent=t.nombre;
                opcion.querySelector('small').textContent=t.detalle||'Personalizado';
                opcion.querySelector('.estilo-muestra').style.background=t.tokens?.['--ag-action']||'';
                menu.insertBefore(opcion,document.getElementById('irCentro'));
                options.push(opcion);
                conectarOpcion(opcion);
            }
            applyTheme(config.current,false);
        };
        window.addEventListener('ag-estilo',sync);
        sync();
    }).catch(()=>{ /* Sin catálogo se conserva el selector nativo. */ });
    paintAurora();
    applyTheme(current, false);
    button.hidden = false;

    picker.addEventListener('pointerenter',e=>{
        if(e.pointerType==='mouse')setOpen(true,false);
    });
    picker.addEventListener('pointerleave',e=>{
        if(e.pointerType==='mouse')closeTimer=setTimeout(()=>setOpen(false,false),180);
    });
    menu.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
    menu.addEventListener('pointerleave',restore);
    button.addEventListener('click', e=>{
        setOpen(e.pointerType==='mouse'||!isOpen,false);
    });
    button.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true, true);
        }
    });

    function conectarOpcion(option){
        option.addEventListener('pointerenter',e=>{
            if(e.pointerType!=='mouse'||option.hidden)return;
            const id=option.dataset.estiloOpcion;
            preview=true;
            applyTheme(id==='auto'?shared.config('flow').global:id,false,true);
        });

        option.addEventListener('click', () => {
            if(shared)shared.elegir('flow',option.dataset.estiloOpcion);
            else applyTheme(option.dataset.estiloOpcion, true);
            button.focus();
        });
    }
    options.forEach(conectarOpcion);

    menu.addEventListener('keydown', (event) => {
        const items = visibleOptions();
        const index = items.indexOf(document.activeElement);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            const next = index < 0 ? 0 : (index + step + items.length) % items.length;
            items[next].focus();
        } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            const target = event.key === 'Home' ? items[0] : items[items.length - 1];
            if (target) target.focus();
        } else if (event.key === 'Tab') {
            setOpen(false, false);
        }
    });

    // Escape cierra el menú esté donde esté el foco (también si sigue en el botón).
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen) {
            event.preventDefault();
            setOpen(false, false);
            button.focus();
        }
    });

    document.addEventListener('pointerdown', (event) => {
        if (isOpen && !picker.contains(event.target)) setOpen(false, false);
    });

    // Si otra pestaña cambia la preferencia, esta se mantiene en sintonía.
    window.addEventListener('storage', (event) => {
        if (shared||event.key !== KEY) return;
        applyTheme(event.newValue, false);
    });
})();
