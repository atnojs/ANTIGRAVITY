import {vi} from 'vitest';
vi.mock('../lib/useRoundHistory',()=>({useRoundHistory:vi.fn()}));
import {it,expect} from 'vitest';
import {buildCrossword} from './Crossword';
it('genera cruces numerados dentro de todos los tamaños',()=>{
 for(const size of [7,9,11])for(const level of [0,1,2])for(let i=0;i<100;i++){
  const {grid,entries,numbers}=buildCrossword(size,level);
  expect(entries).toHaveLength([3,Math.floor(size/2)+1,Math.floor(size/2)+2][level]);
  expect(grid.flat()).toHaveLength(size*size);
  expect(entries.length).toBeGreaterThan(1);
  for(const entry of entries){
    expect(numbers.has(entry.cell)).toBe(true);
    expect(grid.flat()[entry.cell]).toMatch(/^[A-Z]$/);
  }
 }
});

