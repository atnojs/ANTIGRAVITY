import {useState} from 'react';
import {createPortal} from 'react-dom';
import {useRoundHistory} from '../lib/useRoundHistory';
import {vocabulary} from './mentalEngine';

const normalize=(word:string)=>word.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=vocabulary.map(([word,hint])=>({word:normalize(word),hint}));
function shuffled<T>(items:T[]){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
  return result;
}
export const counts=(size:number)=>[3,Math.floor(size/2)+1,Math.floor(size/2)+2];
export function buildCrossword(size:number,level=0){
  const total=counts(size)[level];
  const short=[
    ['sol','Astro que ilumina la Tierra'],['mar','Gran extensión de agua salada'],['sal','Condimento de cristales blancos'],['pan','Alimento de harina, agua y levadura'],['luz','Permite ver en la oscuridad'],['pez','Animal con branquias y aletas'],['oso','Mamífero que puede hibernar'],['uva','Fruta de la vid'],['ave','Animal con plumas'],['ojo','Órgano de la vista'],['ola','Ondulación en la superficie del mar'],['ala','La extiende un pájaro para volar'],['red','Malla para pescar'],['eco','Repetición de un sonido'],['aro','Anillo grande'],['río','Corriente natural de agua'],['día','Dura veinticuatro horas'],['pie','Extremo de la pierna'],['mes','Cada una de las doce partes del año'],['té','Infusión de hojas de la planta del mismo nombre'],['dos','El número que sigue al uno'],['sur','Punto cardinal opuesto al norte'],['tren','Circula por raíles'],['flor','Parte de la planta con pétalos'],['foca','Mamífero marino con aletas'],['cubo','Tiene seis caras cuadradas'],['bota','Calzado que cubre el tobillo']
  ];
  const long=[
    ['marioneta','Muñeco que se mueve mediante hilos'],['carpintero','Trabaja la madera'],['primavera','Estación en que florecen muchas plantas'],['calendario','Muestra los días y los meses'],['ventilador','Mueve el aire con aspas'],['diccionario','Libro que explica el significado de las palabras'],['destornillador','Herramienta para apretar tornillos'],['invernadero','Recinto protegido para cultivar plantas'],['ordenadores','Máquinas que procesan datos'],['sacacorchos','Utensilio para abrir una botella de vino']
  ];
  const pool=[...words,...short.concat(long).map(([w,hint])=>({word:normalize(w),hint}))];
  const row=Math.floor(size/2);
  for(const spine of shuffled(pool.filter(w=>w.word.length<=size && w.word.length>=Math.max(5,2*(total-2)+1)))){
    const grid=Array.from({length:size},()=>Array<string>(size).fill(''));
    const start=Math.floor((size-spine.word.length)/2);
    const entries=[{cell:row*size+start,vertical:false,hint:spine.hint}];
    const used=new Set([spine.word]);
    [...spine.word].forEach((letter,i)=>grid[row][start+i]=letter);
    const cols=shuffled([...spine.word].map((_,i)=>i).filter(i=>i%2===0));
    for(const i of cols){
      for(const entry of shuffled(pool)){
        if(used.has(entry.word))continue;
        const k=[...entry.word].findIndex((ch,k)=>ch===spine.word[i] && row>=k && row-k+entry.word.length<=size);
        if(k<0)continue;
        const top=row-k,col=start+i;
        [...entry.word].forEach((ch,j)=>grid[top+j][col]=ch);
        used.add(entry.word);entries.push({cell:top*size+col,vertical:true,hint:entry.hint});break;
      }
      if(entries.length===total){
        const numbers=new Map([...new Set(entries.map(e=>e.cell))].sort((a,b)=>a-b).map((cell,j)=>[cell,j+1]));
        return {grid,numbers,entries:entries.sort((a,b)=>a.cell-b.cell)};
      }
    }
  }
  throw Error('No se pudo formar el crucigrama');
}
export function Crossword(){
  const [level,setLevel]=useState(0);
  const [size,setSize]=useState(9);
  const {finishRound,resetHistory}=useRoundHistory("crucigrama",size+" × "+size+" · "+["Fácil","Media","Difícil"][level]);
  const [round,setRound]=useState(()=>buildCrossword(9));
  const [answers,setAnswers]=useState<Record<number,string>>({});
  const [feedback,setFeedback]=useState('');
  function reset(n:number,l=level){resetHistory(); setSize(n);setLevel(l);setRound(buildCrossword(n,l));setAnswers({});setFeedback('')}
  const [vertical,setVertical]=useState(false);
  function check(){
    const filled={...answers};
    round.grid.flat().forEach((letter,i)=>{if(letter && !filled[i])filled[i]=letter});
    setAnswers(filled);
    const correct=round.grid.flat().every((ch,i)=>!ch||ch===filled[i]);
    setFeedback(correct?'¡Correcto!':'Revisa las letras y las casillas pendientes.');
    if(correct)finishRound();
  }
  function board(print:boolean){
    return <div className="cross-board" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{round.grid.flat().map((ch,i)=><div key={i} className={ch?'cross-cell':'cross-block'}>{round.numbers.has(i)&&<small>{round.numbers.get(i)}</small>}{ch&&!print&&<input data-cell={i} aria-label={'Fila '+(Math.floor(i/size)+1)+', columna '+(i%size+1)} value={answers[i]||''} autoComplete="off" onKeyDown={e=>{if(e.key!=='Enter')return;e.preventDefault();if(answers[i]!==ch){setFeedback('Revisa esta casilla.');e.currentTarget.select();return}
      if(round.grid.flat().every((v,k)=>!v||answers[k]===v)){check();return}
      setFeedback('Casilla correcta.');const fields=Array.from(e.currentTarget.closest('.cross-board')!.querySelectorAll('input'));const pos=fields.indexOf(e.currentTarget);const ordered=[...fields.slice(pos+1),...fields.slice(0,pos)];(ordered.find(field=>!field.value)||ordered[0])?.focus()}} onFocus={e=>e.target.select()} onChange={e=>{const updated={...answers,[i]:normalize(e.target.value).replace(/[^A-Z]/g,'').slice(-1)};setAnswers(updated);
      if(updated[i]){
        const inputs=Array.from(e.currentTarget.closest('.cross-board')!.querySelectorAll('input'));
        const hasAcross=!!((i%size && round.grid[Math.floor(i/size)][i%size-1]) || round.grid[Math.floor(i/size)][i%size+1]);
        const hasDown=!!(round.grid[Math.floor(i/size)-1]?.[i%size] || round.grid[Math.floor(i/size)+1]?.[i%size]);
        const down=hasDown && (vertical || !hasAcross);
        setVertical(down);
        let target=i;
        do {
          if(!down && target%size===size-1)break;
          target+=down?size:1;
          if(!round.grid.flat()[target])break;
          if(!updated[target])break;
        } while(true);
        const next=inputs.find(field=>Number(field.dataset.cell)===target && !updated[target]) || inputs.find(field=>!updated[Number(field.dataset.cell)]);
        next?.focus();
      }if(round.grid.flat().every((v,k)=>!v||updated[k]===v)){setFeedback('¡Crucigrama resuelto!');finishRound()}else setFeedback('')}}/>}</div>)}</div>
  }
  const clues=[false,true].map(vertical=><section key={String(vertical)}><h3>{vertical?'Verticales':'Horizontales'}</h3>{round.entries.filter(e=>e.vertical===vertical).map(e=><p key={e.cell}><button type="button" className="btn" onClick={()=>{setVertical(vertical);document.querySelector<HTMLInputElement>('.cross-board input[data-cell="'+e.cell+'"]')?.focus()}}><b>{round.numbers.get(e.cell)}.</b> {e.hint}</button></p>)}</section>);
  return <section className="paper-sheet col-gap"><h1>Crucigrama</h1><label>Tamaño <select value={size} onChange={e=>reset(Number(e.target.value))}>{[7,9,11].map(n=><option key={n} value={n}>{n} × {n}</option>)}</select></label><label>Dificultad <select value={level} onChange={e=>reset(size,Number(e.target.value))}>{counts(size).map((count,i)=><option key={i} value={i}>{["Fácil","Media","Difícil"][i]} · {count} palabras</option>)}</select></label><p>Escribe una letra por casilla siguiendo las pistas.</p><div className="cross-layout">{board(false)}<aside>{clues}</aside></div><div className="row-gap"><button className="btn btn--primary" onClick={check}>Comprobar</button><button className="btn" onClick={()=>reset(size)}>Nuevo crucigrama</button><button className="btn" onClick={()=>window.print()}>Imprimir A4</button></div><p role="status">{feedback}</p>{createPortal(<div className="print-portal"><h1>Crucigrama</h1><div className="cross-layout">{board(true)}<aside>{clues}</aside></div></div>,document.body)}</section>
}


