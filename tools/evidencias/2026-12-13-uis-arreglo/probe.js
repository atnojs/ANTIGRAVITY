(async()=>{const el=document.querySelector('input[type=password]');if(!el)return 'no input';const out={};
for(const t of ['acceso','edicion']){try{const r=await fetch('/auth/validar.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},body:JSON.stringify({password:el.value,tipo:t})});out[t]=r.status+' '+(await r.text()).slice(0,120);}catch(e){out[t]='ERR '+e.message}}
return JSON.stringify(out);})()
