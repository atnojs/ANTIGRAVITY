import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {useRoundHistory} from '../lib/useRoundHistory';
import {generate,modes,type Mode,type Sheet} from './cuaderno';
import './cuaderno.css';

interface Round {sheet:Sheet;values:Record<number,string>;path:number[];won:boolean}
function fresh(mode:Mode):Round{
  const sheet=generate(mode);
  return {sheet,values:{},path:mode==='lab'?[sheet.clues.indexOf('A')]:[],won:false}
}
function restore(mode:Mode):Round{
  try {
    const data=JSON.parse(localStorage.getItem('pliego.cuaderno.1.'+mode)||'null') as Round|null;
    if(data?.sheet?.cols && Array.isArray(data.sheet.clues) && Array.isArray(data.sheet.answers) && data.values && Array.isArray(data.path)){
      if(mode==='sumas' && data.sheet.clues[8]==='■'){
        data.sheet.clues[8]='';
        data.sheet.answers[8]=String(Number(data.sheet.clues[6])+Number(data.sheet.clues[7]));
        if(data.won)data.values[8]=data.sheet.answers[8];
      }
      return data;
    }
  }catch{/* A new round is available when storage is unavailable. */}
  return fresh(mode);
}
const normalize=(s:string)=>s.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function Cuaderno({mode}:{mode:Mode}){
  const [round,setRound]=useState(()=>restore(mode)),[notice,setNotice]=useState('');
  const {finishRound,resetHistory}=useRoundHistory(mode,modes[mode]); const {sheet,values,path,won}=round;
  useEffect(()=>{try{localStorage.setItem('pliego.cuaderno.1.'+mode,JSON.stringify(round))}catch{setNotice('El navegador no ha podido guardar la partida.')}},[round,mode]);
  function check(){
    const filled={...values};
    sheet.answers.forEach((answer,i)=>{if(answer && !filled[i]?.trim()) filled[i]=answer});
    const correct=mode==='lab'?sheet.clues[path[path.length-1]]==='B':
      sheet.answers.every((v,i)=>normalize(filled[i]||'')===normalize(v));
    setRound({...round,values:filled,won:correct}); if(correct&&!won)finishRound();
    setNotice(correct?'¡Pasatiempo resuelto!':'Todavía quedan casillas por revisar.');
  }
  function enterValue(i:number,value:string,input:HTMLInputElement,enter=false){
    const next={...values,[i]:value.trim().toUpperCase()};
    const editable=sheet.answers.map((answer,index)=>({answer,index})).filter(cell=>cell.answer);
    const complete=editable.every(cell=>normalize(next[cell.index]||'')===normalize(cell.answer));
    setRound({...round,values:next,won:complete});
    if(complete){setNotice('¡Pasatiempo resuelto!');if(!won)finishRound();return}
    const full=editable.every(cell=>next[cell.index]);
    setNotice(full?'El tablero está lleno. Revisa las respuestas.':'');
    if(!enter && (mode==='auto'||mode==='cuentas') && next[i].length===sheet.answers[i].length){
      const fields=Array.from(input.closest('.cuadro')!.querySelectorAll('input')); fields.slice(fields.indexOf(input)+1).find(field=>!field.value)?.focus();
    }
    if(enter){
      if(normalize(next[i])!==normalize(sheet.answers[i])){setNotice('Revisa esta casilla.');input.select();return}
      setNotice('Casilla correcta.');
      const fields=Array.from(input.closest('.cuadro')!.querySelectorAll('input'));
      const pos=fields.indexOf(input);const ordered=[...fields.slice(pos+1),...fields.slice(0,pos)];
      (ordered.find(field=>!field.value)||ordered[0])?.focus();
    }
  }
  function walk(i:number){
    const last=path[path.length-1],n=sheet.cols;
    if(i===path[path.length-2]){setRound({...round,path:path.slice(0,-1)});return}
    if(path.includes(i)||Math.abs(last%n-i%n)+Math.abs(Math.floor(last/n)-Math.floor(i/n))!==1)return;
    const done=sheet.clues[i]==='B';
    setRound({...round,path:[...path,i],won:done});if(done){finishRound();setNotice('¡Has llegado a la salida!')}
  }
  function board(print:boolean){
    return <div className={'cuadro modo-'+mode} style={{gridTemplateColumns:mode==='claves'?'2fr 1fr':mode==='auto'?'minmax(5em,2fr) repeat('+(sheet.cols-1)+',1fr)':'repeat('+sheet.cols+',minmax(0,1fr))'}}>{sheet.clues.map((v,i)=>{
      const style={borderLeftWidth:sheet.blockWidth&&i%sheet.cols%sheet.blockWidth===0?2:undefined,borderTopWidth:sheet.blockHeight&&Math.floor(i/sheet.cols)%sheet.blockHeight===0?2:undefined};
      const label='Fila '+(Math.floor(i/sheet.cols)+1)+', columna '+(i%sheet.cols+1);
      if(!print && mode==='lab' && v!=='■')return <button key={i} aria-label={label+' '+v} disabled={won} className={path.includes(i)?'marked':''} onClick={()=>walk(i)}>{v}</button>;
      if(!print && mode==='diferencias' && i%11>=6)return <button key={i} aria-label={label+' '+v} aria-pressed={!!values[i]} disabled={won} className={values[i]?'marked':''} onClick={()=>setRound({...round,values:{...values,[i]:values[i]?'':'✓'}})}>{v}</button>;
      if(!print && !v)return <input key={i} aria-label={label} style={style} disabled={won} value={values[i]||''} onChange={e=>enterValue(i,e.target.value,e.currentTarget)} onFocus={e=>e.currentTarget.select()} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();enterValue(i,e.currentTarget.value,e.currentTarget,true)}}}/>;
      return <span key={i} className={v==='■'?'wall':''} style={style}>{v==='■'?'':v}</span>;
    })}</div>
  }
  return <section className="paper-sheet col-gap"><h1>{modes[mode]}</h1><p>{sheet.instructions}</p>{board(false)}<div className="row-gap">
    {mode!=='lab'&&<button className="btn btn--primary" onClick={check}>Comprobar</button>}
    <button className="btn" onClick={()=>{resetHistory();setRound(fresh(mode));setNotice('')}}>Nuevo reto</button>
    <button className="btn" onClick={()=>window.print()}>Imprimir A4</button></div><p role="status">{notice}</p>
    {createPortal(<div className="print-portal"><h1>{modes[mode]}</h1><p>{sheet.instructions}</p>{board(true)}</div>,document.body)}</section>
}







