export const classics={minas:'Buscaminas',cuatro:'Cuatro en raya',desliza:'Puzle deslizante',encaja:'Puzle de encajar',unica:'Busca la figura única',doble:'Busca la figura repetida',visual:'Reconocimiento visual'} as const;
export type Classic=keyof typeof classics;
export interface Board {cells:number[]; revealed:number[]; selected:number; turn:number; result:string; goal:number; started:boolean}
function shuffled(a:number[]){
 const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out
}
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
function neighbors(i:number,w:number,n:number,diag=false){
 return range(n).filter(j=>{const x=Math.abs(i%w-j%w),y=Math.abs(Math.floor(i/w)-Math.floor(j/w));return diag?Math.max(x,y)===1:x+y===1})
}
export function createBoard(id:Classic):Board{
 const board:Board={cells:[],revealed:[],selected:-1,turn:1,result:'',goal:0,started:false};
 if(id==='minas')board.cells=Array(64).fill(0);
 else if(id==='cuatro')board.cells=Array(42).fill(0);
 else if(id==='desliza'||id==='encaja'){
   board.cells=range(9);let blank=8;
   for(let k=0;k<101;k++){const j=shuffled(neighbors(blank,3,9))[0];[board.cells[j],board.cells[blank]]=[board.cells[blank],board.cells[j]];blank=j}
   board.goal=Math.floor(Math.random()*12);
 }else{
   const deck=shuffled(range(30));board.goal=deck[0];
   board.cells=shuffled(id==='unica'?[deck[0],...deck.slice(1,13),...deck.slice(1,13)]:id==='doble'?[deck[0],...deck.slice(0,24)]:deck.slice(0,25));
 }
 return board;
}
export function play(id:Classic,b:Board,i:number):Board{
 if(b.result||i<0||i>=b.cells.length)return b;
 const cells=[...b.cells],next={...b,cells,started:true};
 if(id==='cuatro'){
   let j=35+i%7;while(j>=0&&cells[j])j-=7;if(j<0)return b;
   cells[j]=b.turn;const r=Math.floor(j/7),c=j%7;
   for(const [dy,dx] of [[0,1],[1,0],[1,1],[1,-1]]){
     let length=1;
     for(const sign of [-1,1])for(let k=1;k<4;k++){
       const x=c+dx*k*sign,y=r+dy*k*sign;if(x<0||x>=7||y<0||y>=6||cells[y*7+x]!==b.turn)break;length++;
     }
     if(length>=4)next.result='Gana el jugador '+b.turn;
   }
   if(!next.result&&cells.every(Boolean))next.result='Empate';next.turn=3-b.turn;
 }else if(id==='minas'){
   if(!b.started)for(const j of shuffled(range(64).filter(j=>j!==i&&!neighbors(i,8,64,true).includes(j))).slice(0,10))cells[j]=-1;
   if(cells[i]===-1){next.result='Has encontrado una mina';return next}
   const open=new Set(b.revealed),queue=[i];
   for(const j of queue){if(open.has(j))continue;open.add(j);const near=neighbors(j,8,64,true);
     cells[j]=near.filter(k=>cells[k]===-1).length;if(!cells[j])queue.push(...near.filter(k=>!open.has(k)));
   }
   next.revealed=[...open];if(open.size===54)next.result='¡Campo despejado!';
 }else if(id==='encaja'||id==='desliza'){
   const j=id==='encaja'?b.selected:cells.indexOf(8);
   if(j<0)return {...next,selected:i};
   if(id==='desliza'&&!neighbors(j,3,9).includes(i))return b;
   [cells[i],cells[j]]=[cells[j],cells[i]];next.selected=-1;if(cells.every((x,k)=>x===k))next.result='¡Puzle completo!';
 }else if(cells[i]===b.goal)next.result='¡Correcto!';else next.selected=i;
 return next;
}

const columns = [3, 2, 4, 1, 5, 0, 6];
const windows: number[][] = [];
for (let row = 0; row < 6; row++) for (let col = 0; col < 7; col++) {
  for (const [dy, dx] of [[1,0],[0,1],[1,1],[1,-1]]) {
    if (row + 3*dy >= 6 || col + 3*dx < 0 || col + 3*dx >= 7) continue;
    windows.push([0,1,2,3].map(step => (row + step*dy)*7 + col + step*dx));
  }
}
function score(board: Board, depth: number, alpha: number, beta: number): number {
  if (board.result) return board.result === 'Empate' ? 0 : -10000-depth;
  if (!depth) {
    let value = 0;
    for (const line of windows) {
      let mine = 0, theirs = 0;
      for (const i of line) {
        if (board.cells[i] === board.turn) mine++;
        else if (board.cells[i]) theirs++;
      }
      if (!theirs) value += [0,1,5,30][mine];
      if (!mine) value -= [0,1,5,30][theirs];
    }
    return value;
  }
  let best = -Infinity;
  for (const column of columns) {
    if (board.cells[column]) continue;
    best = Math.max(best, -score(play('cuatro', board, column), depth-1, -beta, -alpha));
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}
export function computerMove(board: Board): Board {
  if (board.result || board.turn !== 2) return board;
  let best = -Infinity, choice = board;
  for (const column of shuffled(columns)) {
    if (board.cells[column]) continue;
    const move = play('cuatro', board, column);
    const value = -score(move, 4, -Infinity, Infinity) + Math.random()*4;
    if (value > best) { best = value; choice = move; }
  }
  return choice;
}
