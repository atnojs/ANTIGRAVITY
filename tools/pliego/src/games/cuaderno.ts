export const modes = {
  seis:'Sudoku 6 × 6', seisletras:'Sudoku de letras 6 × 6', nueve:'Sudoku de letras 9 × 9',
  grande:'Sudoku 16 × 16', mini:'Mini sudoku matemático', cuentas:'Crucigrama matemático',
  sumas:'Tablero matemático', auto:'Autodefinido', claves:'Jeroglíficos', lab:'Laberinto',
  diferencias:'Encuentra las diferencias'
} as const;
export type Mode = keyof typeof modes;
export interface Sheet { cols:number; clues:string[]; answers:string[]; instructions:string; blockWidth?:number; blockHeight?:number }
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
function shuffle<T>(values:T[]):T[]{
  const a=[...values];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
const pick=<T,>(a:T[])=>shuffle(a)[0];
function sudoku(mode:Mode):Sheet {
  const n=mode==='grande'?16:mode==='nueve'?9:mode==='mini'?4:6;
  const h=n===6||n===4?2:Math.sqrt(n), w=n/h;
  const grouped=(count:number,size:number)=>shuffle(range(count/size)).flatMap(g=>shuffle(range(size)).map(i=>g*size+i));
  const rows=grouped(n,h), columns=grouped(n,w);
  const letters=mode==='nueve'||mode==='seisletras';
  const symbols=shuffle(range(n).map(i=>letters?String.fromCharCode(65+i):String(i+1)));
  const solution=rows.flatMap(r=>columns.map(c=>symbols[(r*w+Math.floor(r/h)+c)%n]));
  const clues=[...solution];
  // A removed cell must be deducible when removed. Reversing removal order solves the puzzle.
  for(const i of shuffle(range(n*n))){
    const r=Math.floor(i/n), c=i%n;
    const seen=new Set(clues.filter((v,j)=>v&&j!==i&&(Math.floor(j/n)===r||j%n===c||
      (Math.floor(j/n/h)===Math.floor(r/h)&&Math.floor((j%n)/w)===Math.floor(c/w)))));
    if(symbols.filter(v=>!seen.has(v)).length===1)clues[i]='';
  }
  if(mode==='mini')clues.forEach((v,i)=>{if(v){const k=pick([2,3,4,5]);clues[i]=(Number(v)+k)+'−'+k}});
  return {cols:n, clues, answers:solution.map((v,i)=>clues[i]?'':v),blockWidth:w,blockHeight:h,
    instructions:(mode==='mini'?'Resuelve las operaciones de las pistas. ':'')+'Completa cada fila, columna y bloque con '+(letters?'las letras de A a '+String.fromCharCode(64+n):'los números del 1 al '+n)+', una vez cada uno.'};
}
function arithmetic(cross:boolean):Sheet {
  const a=shuffle(range(9).map(i=>i+1)).slice(0,4), [p,q,r,s]=a;
  const clues=cross?[String(p),'+','','=',String(p+q),'+','■','+','■','+','','+',String(s),'=',String(r+s),'=','■','=','■','=',String(p+r),'+',String(q+s),'=',String(p+q+r+s)]:
    ['',String(q),String(p+q),String(r),'',String(r+s),String(p+r),String(q+s),''];
  const answers=clues.map(()=> '');
  if(cross){answers[2]=String(q);answers[10]=String(r)}else{answers[0]=String(p);answers[4]=String(s);answers[8]=String(p+q+r+s)}
  return {cols:cross?5:3,clues,answers,instructions:cross?'Completa las operaciones horizontales y verticales.':'Completa las casillas. La última cifra de cada fila y columna es la suma de las dos anteriores.'}
}
const rebus=[
  ['☀️ + DADO','SOLDADO'],['CARA + 🐌 sin CARA','CARACOL'],['PAN + TALÓN','PANTALÓN'],
  ['SACA + 🌞 (cambia SOL por CORCHOS)','SACACORCHOS'],['GIRA + ☀️','GIRASOL'],
  ['PARA + 💧 (en plural)','PARAGUAS'],['MEDIA + 🌙','MEDIALUNA'],['PASA + ⏱️ (TIEMPO)','PASATIEMPO'],
  ['BOCA + CALLE','BOCACALLE'],['TELA + 🕷️','TELARAÑA'],['CIEN + 🦶 (en plural)','CIEMPIÉS']
];
function maze():Sheet {
  const n=15,clues=range(n*n).map(()=>'■'),stack=[n+1];clues[n+1]='·';
  while(stack.length){
    const i=stack[stack.length-1], r=Math.floor(i/n),c=i%n;
    const next=shuffle([[2,0],[-2,0],[0,2],[0,-2]]).find(([dr,dc])=>r+dr>0&&r+dr<n-1&&c+dc>0&&c+dc<n-1&&clues[i+dr*n+dc]==='■');
    if(!next){stack.pop();continue}
    const delta=next[0]*n+next[1];clues[i+delta/2]=clues[i+delta]='·';stack.push(i+delta)
  }
  clues[n+1]='A';clues[n*n-n-2]='B';
  return {cols:n,clues,answers:[],instructions:'Traza el camino desde A hasta B pulsando casillas vecinas. Pulsa la casilla anterior para retroceder.'}
}
export function generate(mode:Mode):Sheet {
  if(mode==='lab')return maze();
  if(mode==='cuentas'||mode==='sumas')return arithmetic(mode==='cuentas');
  if(mode==='claves'){const rows=shuffle(rebus).slice(0,4);return {cols:2,clues:rows.flatMap(([a])=>[a,'']),answers:rows.flatMap(([,b])=>['',b]),instructions:'Descifra cada palabra combinando sus pistas.'}}
  if(mode==='auto'){
    const words=shuffle([['Ave nocturna','BUHO'],['Da leche','VACA'],['Animal rayado','CEBRA'],['Fruta de la vid','UVA'],['Satélite terrestre','LUNA'],['Bate en el pecho','CORAZON'],['Tiene teclas y cuerdas','PIANO'],['Estación de las flores','PRIMAVERA'],['Agua congelada','HIELO']]).slice(0,5);
    const cols=Math.max(...words.map(x=>x[1].length))+1;
    return {cols,clues:words.flatMap(([hint,w])=>[hint+' →',...range(cols-1).map(i=>i<w.length?'':'■')]),answers:words.flatMap(([,w])=>['',...range(cols-1).map(i=>w[i]||'')]),instructions:'Lee la definición dentro de cada fila y escribe la respuesta hacia la derecha.'}
  }
  if(mode==='diferencias'){
    const icons=['🌲','🌵','🌻','🍄','🌳','🌷','🌴','🌼'], original=range(25).map(()=>pick(icons)), changed=new Set(shuffle(range(25)).slice(0,5));
    const clues=range(5).flatMap(r=>[...original.slice(r*5,r*5+5),'│',...range(5).map(c=>{const i=r*5+c;return changed.has(i)?pick(icons.filter(x=>x!==original[i])):original[i]})]);
    return {cols:11,clues,answers:clues.map((_,i)=>i%11>=6&&changed.has(Math.floor(i/11)*5+i%11-6)?'✓':''),instructions:'Compara ambos jardines y marca las cinco diferencias en el de la derecha.'}
  }
  return sudoku(mode);
}


export const sudokuOptions:Record<string,string>={sudoku:'Clásico 9 × 9',seis:modes.seis,seisletras:modes.seisletras,nueve:modes.nueve,grande:modes.grande,mini:modes.mini};
export const crosswordOptions:Record<string,string>={crucigrama:'Crucigrama clásico',cuentas:modes.cuentas,auto:modes.auto};
export function familyOf(id:string){return id in sudokuOptions?'sudoku':id in crosswordOptions?'crucigrama':id}
