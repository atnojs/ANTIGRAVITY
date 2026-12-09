export const mentalGames = [
  {id:'ahorcado',title:'Ahorcado',description:'Descubre una palabra letra a letra con ayuda de una pista.'},
  {id:'crucigrama',title:'Crucigrama',description:'Resuelve las pistas para completar las palabras que se cruzan.'},
  {id:'cadena', title:'Palabras encadenadas', description:'Ordena las palabras enlazando su última y su primera sílaba.'},
  {id:'serie', title:'El número que falta', description:'Encuentra la regla y completa la serie numérica.'},
  {id:'deduccion', title:'Quién es quién', description:'Usa las pistas para descubrir qué mascota tiene cada persona.'},
  {id:'espejo', title:'Copia en espejo', description:'Completa el dibujo reflejando sus casillas al otro lado del eje.'},
  {id:'letras', title:'Letras revueltas', description:'Descifra la palabra escondida con ayuda de una pista.'},
] as const;
export type MentalId = typeof mentalGames[number]['id'];
export const isMental = (id: string | null): id is MentalId => mentalGames.some(game => game.id === id);
const integer = (limit:number) => Math.floor(Math.random()*limit);
function shuffle<T>(values:readonly T[]) {
  const result = [...values];
  for(let i=result.length-1;i>0;i--) {
    const j=integer(i+1);
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
const syllables = 'co-pa pa-to to-ma-te te-la la-go go-ma ma-pa pa-la la-ta ta-za za-pa-to to-ro ro-ca ca-sa sa-po po-zo zo-rro ma-no no-ta ta-co co-do do-ce ce-ra ra-ma ma-sa sa-la la-na na-ta ta-pa pa-so so-pa pa-vo vo-to'.split(' ');
function chain(path:string[],size:number):string[] | undefined {
  if(path.length===size) return path;
  const last = path[path.length-1]?.split('-').pop();
  for(const word of shuffle(syllables)) {
    if(path.includes(word) || (last && !word.startsWith(last+'-'))) continue;
    const complete=chain([...path,word],size);
    if(complete) return complete;
  }
}
export const vocabulary = [
 ['barco','Viaja por el agua'],['ventana','Deja entrar luz en una habitación'],['brújula','Su aguja indica el norte'],
 ['camello','Animal del desierto con dos jorobas'],['guitarra','Instrumento de seis cuerdas'],['semilla','Puede germinar'],
 ['cuchara','La usas para tomar sopa'],['naranja','Cítrico del mismo nombre que un color'],['maleta','Lleva tu ropa de viaje'],
 ['espejo','En él ves tu reflejo'],['botella','Recipiente con cuello estrecho'],['campana','Suena al golpear su badajo'],
 ['ancla','Sujeta un barco al fondo'],['tenedor','Tiene púas y se usa en la mesa'],['tortuga','Reptil con caparazón'],
 ['castillo','Fortaleza con torres'],['sendero','Camino estrecho para pasear'],['cometa','Vuela sujeta a un hilo'],
 ['abanico','Da aire al moverlo con la mano'],['molino','Convierte el grano en harina'],['tijeras','Cortan con dos hojas'],
 ['tambor','Instrumento que se toca con baquetas'],['farola','Alumbra una calle'],['ardilla','Roedor de cola espesa'],
];
export interface Round { prompt:string; answer:string; options?:string[]; people?:string[]; hints?:string[]; pixels?:boolean[][] }
export function generate(id:Exclude<MentalId,'crucigrama'|'ahorcado'>,size=id==='cadena'?5:4):Round {
  switch(id) {
    case 'cadena': {
      const words=chain([],size)!;
      const clean=words.map(word=>word.replace(/-/g,''));
      return {prompt:'Empieza por «'+clean[0]+'». Pulsa las palabras en orden.',options:shuffle(clean),answer:clean.join(' ')}
    }
    case 'serie': {
      let n=1+integer(25);
      const step=2+integer(8), rule=integer(3);
      const nums=Array.from({length:6},(_,i)=>{
        const value=n;
        n+=rule===0? step : rule===1? step+i : step+(i%2)*2;
        return value;
      });
      const hole=2+integer(4);
      return {prompt:nums.map((v,i)=>i===hole?'___':v).join('   ·   '),answer:String(nums[hole])};
    }
    case 'deduccion': {
      const people=shuffle(['Ana','Luis','Pilar','Carmen','Rosa','Pablo','Inés','Andrés']).slice(0,size);
      const pets=shuffle(['gato','perro','loro','conejo','hámster','canario','tortuga','iguana']).slice(0,size);
      const hints=people.slice(0,-1).map((person,i)=>{
        if(i===0) return person+' tiene la siguiente mascota: '+pets[0]+'.';
        return person+' descarta estas mascotas: '+pets.slice(i+1).join(', ')+'.';
      });
      return {prompt:'Cada persona tiene una mascota distinta. Deduce las cuatro parejas.',people,options:shuffle(pets),hints:shuffle(hints),answer:pets.join(' ')};
    }
    case 'espejo': {
      let width=2+integer(3);
      const pixels=Array.from({length:8},()=>{
        width=Math.max(1,Math.min(5,width+integer(3)-1));
        return Array.from({length:5},(_,i)=>i>=5-width);
      });
      return {prompt:'Marca las casillas de la derecha para reflejar el dibujo de la izquierda.',pixels,answer:pixels.flatMap(row=>[...row].reverse()).map(Number).join('')};
    }
    case 'letras': {
      const [word,hint]=vocabulary[integer(vocabulary.length)];
      const shuffled=shuffle([...word]);
      if(shuffled.join('')===word) shuffled.push(shuffled.shift()!);
      return {prompt:shuffled.join(' · ').toLocaleUpperCase('es'),hints:[hint],answer:word};
    }
  }
}
export function matches(id:MentalId,round:Round,input:string) {
  if(id==='cadena'){
    const words=input.split(' ');
    const parts=words.map(w=>syllables.find(s=>s.replace(/-/g,'')===w)?.split('-'));
    return words[0]===round.answer.split(' ')[0] && words.length===round.options!.length &&
      new Set(words).size===words.length && words.every((w,i)=>round.options!.includes(w) && (!i||parts[i-1]?.slice(-1)[0]===parts[i]?.[0]));
  }
  const normalize=(s:string)=>s.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  return normalize(input)===normalize(round.answer);
}
