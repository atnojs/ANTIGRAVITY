import {useRoundHistory} from '../lib/useRoundHistory';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { generate, matches, mentalGames, type MentalId } from './mentalEngine';
import './mental.css';

export function MentalGame({id}:{id:Exclude<MentalId,"crucigrama"|"ahorcado">}) {
  const info=mentalGames.find(game=>game.id===id)!;
  const [size,setSize]=useState(id==="cadena"?5:4);
  const {finishRound,resetHistory}=useRoundHistory(id, id==="cadena"?size+" palabras":id==="deduccion"?size+" personas":"Estándar");
  const [round,setRound]=useState(()=>generate(id));
  const [input,setInput]=useState('');
  const [choices,setChoices]=useState<string[]>([]);
  const [marks,setMarks]=useState<number[]>([]);
  const [feedback,setFeedback]=useState('');
  function reset(nextSize=size){
    resetHistory(); let next=generate(id,nextSize);
    for(let i=0;i<20 && next.prompt===round.prompt && next.answer===round.answer;i++) next=generate(id,nextSize);
    setRound(next); setInput(''); setChoices([]); setMarks([]); setFeedback('');
  }
  function check(chain=choices){
    let value=input;
    if(id==='espejo'){
      const filled=Array.from({length:40},(_,i)=>marks.includes(i)||round.answer[i]==='1');
      setMarks(filled.flatMap((on,i)=>on?[i]:[]));
      value=filled.map(Number).join('');
    }else if(id==='deduccion'){
      const filled=round.answer.split(' ').map((pet,i)=>chain[i]||pet);
      setChoices(filled);
      value=filled.join(' ');
    }else if(id==='cadena') value=chain.join(' ');
    else if(!input.trim()){value=round.answer;setInput(value)}
    if(matches(id,round,value)) finishRound();
    setFeedback(matches(id,round,value)?'¡Correcto! Puedes generar otro reto.':'Todavía no encaja. Puedes volver a intentarlo.');
  }
  function grid(print=false){
    return <div className="mirror-board">{round.pixels?.map((row,r)=> <div className="mirror-row" key={r}>
      {row.map((on,c)=><span key={c} className={on?'ink':''} aria-label={on?'Marcada':'Vacía'}/>)}
      {row.map((_,c)=>{const index=r*5+c; return print?<span key={c+5}/>:<button key={c+5} aria-label={'Fila '+(r+1)+', columna '+(c+1)} aria-pressed={marks.includes(index)} className={marks.includes(index)?'ink':''} onClick={()=>{setMarks(marks.includes(index)?marks.filter(n=>n!==index):[...marks,index]);setFeedback('')}}/>})}
    </div>)}</div>
  }
  const clues=round.hints && <ul>{round.hints.map(h=><li key={h}>{h}</li>)}</ul>;
  return <section className="paper-sheet col-gap mental-game"><h1>{info.title}</h1><p>{info.description}</p>
    {(id==='cadena'||id==='deduccion') && <label>{id==='cadena'?'Número de palabras':'Personas y mascotas'} <select value={size} onChange={event=>{const n=Number(event.target.value);setSize(n);reset(n)}}>{(id==='cadena'?[5,6,7,8,9,10]:[4,5,6,7,8]).map(n=><option key={n}>{n}</option>)}</select></label>}
    <strong>{round.prompt}</strong>{clues}
    {id==='espejo'?grid():id==='cadena'?<>
      <div className="row-gap">{round.options!.map(w=><button className="btn" key={w} disabled={choices.includes(w)} onClick={()=>{const chain=[...choices,w];setChoices(chain);if(chain.length===size) check(chain);else setFeedback('')}}>{w}</button>)}</div>
      <p aria-live="polite">{choices.join(' → ')||'Tu cadena empieza aquí.'}</p>
      <button className="btn" disabled={!choices.length} onClick={()=>{setChoices(choices.slice(0,-1));setFeedback('')}}>Deshacer última palabra</button>
    </>:id==='deduccion'?round.people!.map((p,i)=><label key={p}>{p} <select value={choices[i]||''} onChange={e=>{const values=[...choices];values[i]=e.target.value;setChoices(values);setFeedback('')}}><option value="">Elige una mascota</option>{round.options!.map(w=><option key={w}>{w}</option>)}</select></label>):
    <label>Tu respuesta <input value={input} inputMode={id==='serie'?'numeric':'text'} onChange={e=>{setInput(e.target.value);setFeedback('')}} onKeyDown={e=>{if(e.key==='Enter')check()}}/></label>}
    <div className="row-gap">{id!=='cadena' && <button className="btn btn--primary" onClick={()=>check()}>Comprobar</button>}<button className="btn" onClick={()=>reset()}>Nuevo reto</button><button className="btn" onClick={()=>window.print()}>Imprimir A4</button></div>
    <p role="status">{feedback}</p>
    {createPortal(<div className="print-portal"><h1>{info.title}</h1><p>{round.prompt}</p>{clues}
      {round.options && <p>{round.options.join(' · ')}</p>}
      {round.pixels?grid(true):round.people?round.people.map(p=><p key={p}>{p} __________________</p>):<p>Respuesta __________________________________________________</p>}
    </div>,document.body)}
  </section>
}
