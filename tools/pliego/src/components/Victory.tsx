import { useEffect, useRef } from 'react';
export const celebrate=()=>window.dispatchEvent(new Event('pliego-victoria'));
export function Victory(){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    function show(){if(ref.current && !ref.current.open) ref.current.showModal()}
    window.addEventListener('pliego-victoria',show);
    return ()=>window.removeEventListener('pliego-victoria',show);
  },[]);
  return <dialog ref={ref} className="victory" aria-labelledby="win-title"><span aria-hidden="true">🏆</span><h2 id="win-title">¡Enhorabuena!</h2><p>Has completado el juego.</p><button className="btn btn--primary" onClick={()=>ref.current?.close()}>Continuar</button></dialog>
}
