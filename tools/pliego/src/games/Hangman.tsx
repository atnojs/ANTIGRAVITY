import {useState} from 'react';
import {createPortal} from 'react-dom';
import {useRoundHistory} from '../lib/useRoundHistory';
import {vocabulary} from './mentalEngine';

const alphabet='ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
const bank=[...vocabulary,['araña','Teje su propia tela'],['pañuelo','Pieza de tela que cabe en un bolsillo'],['piñata','Se llena de dulces para una fiesta']];
function pick(previous=''){
  const options=bank.filter(([word])=>word!==previous);
  return options[Math.floor(Math.random()*options.length)];
}
const keyFor=(letter:string)=>letter.toUpperCase().replace(/[ÁÉÍÓÚÜ]/g,c=>({Á:'A',É:'E',Í:'I',Ó:'O',Ú:'U',Ü:'U'}[c]!));
export function Hangman(){
  const [[word,hint],setWord]=useState(()=>pick());
  const [letters,setLetters]=useState<string[]>([]);
  const {finishRound,resetHistory}=useRoundHistory("ahorcado","Estándar");
  const keys=[...word].map(keyFor);
  const errors=letters.filter(c=>!keys.includes(c)).length;
  const won=keys.every(c=>letters.includes(c));
  const finished=won||errors===6;
  function guess(key:string){
    if(finished||letters.includes(key))return;
    const next=[...letters,key];
    setLetters(next);
    if(keys.every(c=>next.includes(c)))finishRound();
  }
  function reset(){resetHistory(); setWord(pick(word));setLetters([])}
  const pieces=[<circle cx="70" cy="30" r="8"/>,<path d="M70 38v23"/>,<path d="M70 42l-13 12"/>,<path d="M70 42l13 12"/>,<path d="M70 61l-11 16"/>,<path d="M70 61l11 16"/>];
  return <section className="paper-sheet col-gap"><h1>Ahorcado</h1><p>Adivina la palabra antes de cometer seis fallos.</p><div className="hang-round">
    <svg viewBox="0 0 100 90" width="145" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M9 85h38M24 85V8h46v14"/>{pieces.slice(0,errors).map((part,i)=><g key={i}>{part}</g>)}</svg>
    <div><p><strong>Pista</strong> · {hint}</p><p className="hang-word" aria-live="polite">{[...word].map((c,i)=>finished||letters.includes(keys[i])?c.toUpperCase():'＿').join(' ')}</p><p role="status">{errors===6?'Se acabaron los intentos. La palabra era '+word+'.':'Fallos: '+errors+' de 6'}</p></div></div>
    <div className="hang-keys" aria-label="Letras">{[...alphabet].map(key=><button key={key} className="btn" disabled={finished||letters.includes(key)} onClick={()=>guess(key)}>{key}</button>)}</div>
    <div className="row-gap"><button className="btn btn--primary" onClick={reset}>Nueva palabra</button><button className="btn" onClick={()=>window.print()}>Imprimir A4</button></div>
    {createPortal(<div className="print-portal"><h1>Ahorcado</h1><p>Pista · {hint}</p><p>{keys.map(()=>'___').join(' ')}</p><p>Letras disponibles · {[...alphabet].join(' ')}</p><p>Fallos · □ □ □ □ □ □</p></div>,document.body)}</section>
}
