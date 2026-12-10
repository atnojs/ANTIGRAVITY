import {useState,useEffect} from 'react';
import {createPortal} from 'react-dom';
import {useRoundHistory} from '../lib/useRoundHistory';
import {classics,createBoard,computerMove,play,type Board,type Classic} from './clasicos';
import './cuaderno.css';
const icons=Array.from('🍎🍊🍋🍐🍏🍅🍆🥕🌽🥦🍄🌲🌵🌷🌻🍇🍓🍒🥥🍉🍍🌴🌱🌼🎃🦋🐞🐌🐢🐸');
const instructions={minas:'Descubre las 54 casillas libres. Cada número indica cuántas minas hay alrededor.',cuatro:'Dos personas por turnos. Pulsa una columna para dejar caer una ficha y alinea cuatro.',encaja:'Elige dos piezas para intercambiarlas y reconstruir la imagen.',desliza:'Pulsa una ficha junto al hueco para ordenar los números del 1 al 8.',doble:'Encuentra la figura que aparece dos veces.',unica:'Encuentra la única figura sin pareja.',visual:'Encuentra en el tablero la figura del modelo.'};
export function ClassicBoard({id}:{id:Classic}){
 const {finishRound,resetHistory}=useRoundHistory(id,classics[id]); const key='pliego.clasicos.1.'+id;
 const [board,setBoard]=useState<Board>(()=>{try{const data=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(data?.cells)&&Array.isArray(data.revealed))return data}catch{}const fresh=createBoard(id); if(id==="cuatro" && localStorage.getItem("pliego.cuatro.rival")!=="dos") fresh.turn=Math.random()<0.5?1:2; return fresh});
 const [solo,setSolo]=useState(()=>localStorage.getItem('pliego.cuatro.rival')!=='dos');
 useEffect(()=>{
   if(id!=='cuatro'||!solo||board.turn!==2||board.result)return;
   const reply=window.setTimeout(()=>setBoard(computerMove(board)),350);
   return ()=>window.clearTimeout(reply);
 },[id,solo,board]);
 const [message,setMessage]=useState('');
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(board))}catch{setMessage('No se ha podido guardar en este navegador.')}},[board,key]);
 const cols=id==='minas'?8:id==='cuatro'?7:id==='desliza'||id==='encaja'?3:5;
 const printable=['visual','unica','doble'].includes(id);
 function grid(print:boolean){
   return <div className="cuadro" style={{gridTemplateColumns:'repeat('+cols+',1fr)',maxWidth:'28rem'}}>{board.cells.map((v,i)=>{
     let content:string=icons[v];let style:React.CSSProperties={aspectRatio:'1',fontSize:'clamp(1rem,4vw,2rem)'};
     if(id==='cuatro')content=['·','●','○'][v];
     if(id==='minas')content=board.revealed.includes(i)?String(v||'·'):board.result&&v===-1?'✹':'□';
     if(id==='desliza')content=v===8?'':String(v+1);
     if(id==='encaja'){content='';style={...style,backgroundImage:'url("data:image/svg+xml,'+encodeURIComponent(landscape(board.goal))+'")',backgroundSize:'300% 300%',backgroundPosition:(v%3*50)+'% '+(Math.floor(v/3)*50)+'%'};}
     return print?<span key={i}>{content}</span>:<button key={i} style={style} disabled={!!board.result||(id==='cuatro'&&solo&&board.turn===2)} aria-label={'Casilla '+(i+1)+' '+content} className={board.selected===i?'marked':''} onClick={()=>{
       const n=play(id,board,i);setBoard(n);setMessage('');
       if(n.result&&!board.result&&!['Empate','Has encontrado una mina'].includes(n.result))finishRound();
       if(printable&&!n.result)setMessage('Prueba con otra figura.');
     }}>{content}</button>;
   })}</div>
 }
 const model=id==='visual'?' Modelo: '+icons[board.goal]:'';
 return <section className="paper-sheet col-gap"><h1>{classics[id]}</h1><p>{id==='cuatro'&&solo?'Coloca tu ficha. El ordenador responderá en su turno.':instructions[id]}{model}</p>
 {id==='encaja'&&<img width="120" alt="Modelo del paisaje" src={'data:image/svg+xml,'+encodeURIComponent(landscape(board.goal))}/>}
 {id==='cuatro'&&<label>Rival <select value={solo?'solo':'dos'} onChange={e=>{setSolo(e.target.value==='solo');localStorage.setItem('pliego.cuatro.rival',e.target.value)}}><option value="solo">Ordenador</option><option value="dos">Otra persona</option></select></label>}
 {id==='minas'&&board.result==='Has encontrado una mina'&&createPortal(<div className="game-result-backdrop"><section className="game-result-card" role="dialog" aria-modal="true" aria-label="Has tocado una mina"><h2>¡Has tocado una mina!</h2><button autoFocus className="btn btn--primary" onClick={()=>{resetHistory();setBoard(createBoard(id));setMessage('')}}>Empezar otra partida</button></section></div>,document.body)}
 {grid(false)}<p role="status">{board.result||message||(id==='cuatro'?'Turno del jugador '+board.turn:'')}</p>
 <div className="row-gap"><button className="btn" onClick={()=>{resetHistory();setBoard({...createBoard(id),turn:id==="cuatro" && solo && Math.random()<0.5?2:1});setMessage('')}}>Nuevo reto</button>{printable&&<button className="btn" onClick={()=>window.print()}>Imprimir A4</button>}</div>
 {printable&&createPortal(<div className="print-portal"><h1>{classics[id]}</h1><p>{id==='cuatro'&&solo?'Coloca tu ficha. El ordenador responderá en su turno.':instructions[id]}{model}</p>{grid(true)}</div>,document.body)}</section>
}
function landscape(seed:number){
 const sky=['#c7e7ec','#efc7af','#c5c4ea'][seed%3];
 return '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="'+sky+'"/><circle cx="'+(50+seed*15)+'" cy="57" r="29" fill="#ffce62"/><path d="M0 178L72 74l95 103 67-90 66 67v146H0Z" fill="#577968"/><path d="M0 216Q90 150 162 205T300 183v117H0Z" fill="#a5bd72"/><path d="M110 300q160-55 45-94 85 28 26 45l65 49Z" fill="#65aabe"/><path d="M25 220l20-58 19 58zm190-40 15-42 15 42z" fill="#275c46"/></svg>'
}









