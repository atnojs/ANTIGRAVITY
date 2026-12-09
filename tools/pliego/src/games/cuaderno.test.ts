import {describe,it,expect} from 'vitest';
import {generate,modes,type Mode} from './cuaderno';
import {generateWordSearch} from './wordsearch/wordSearchEngine';
import {pictureClues} from './wordsearch/wordBank';
describe('Pasatiempos del cuaderno',()=>{
 for(const mode of Object.keys(modes) as Mode[])it('genera y conserva '+mode,()=>{
   for(let i=0;i<12;i++){
     const sheet=generate(mode);
     expect(sheet.clues.length%sheet.cols).toBe(0);
     expect(JSON.parse(JSON.stringify(sheet))).toEqual(sheet);
     if(sheet.blockWidth){
       const values=sheet.clues.map((v,k)=>{if(!v)return sheet.answers[k];const [a,b]=v.split('−');return b?String(+a- +b):a});
       for(let r=0;r<sheet.cols;r++){
         expect(new Set(values.slice(r*sheet.cols,(r+1)*sheet.cols)).size).toBe(sheet.cols);
         expect(new Set(values.filter((_,k)=>k%sheet.cols===r)).size).toBe(sheet.cols);
       }
     }
     if(mode==='lab'){
       const queue=[sheet.clues.indexOf('A')], seen=new Set(queue);
       for(const j of queue)for(const k of [j-1,j+1,j-sheet.cols,j+sheet.cols]){
         if(sheet.clues[k]&&sheet.clues[k]!=='■'&&!seen.has(k)){queue.push(k);seen.add(k)}
       }
       expect(seen.has(sheet.clues.indexOf('B'))).toBe(true);
     }
     if(mode==='diferencias')expect(sheet.answers.filter(Boolean)).toHaveLength(5);
   }
 });
 for(const categoryId of ['mezcla','dibujos','cifras'])it('coloca los objetivos de '+categoryId,()=>{
   const g=generateWordSearch({size:'mediana',wordCount:10,source:'category',categoryId,customWordsText:'',allowDiagonals:true,allowReverse:true});
   expect(g.words).toHaveLength(10);
   for(const p of g.placements){
     expect([...p.word].map((_,i)=>g.grid[p.row+i*p.dr][p.col+i*p.dc]).join('')).toBe(p.word);
     if(categoryId==='dibujos')expect(pictureClues[p.word]).toBeTruthy();
   }
   if(categoryId==='cifras')expect(g.grid.flat().every(v=>/^\d$/.test(v))).toBe(true);
 });
});
