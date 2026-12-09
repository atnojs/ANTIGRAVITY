import type { DotDrawing, DotPoint } from '../../types/game';

export const GENERATED_DOT_COUNTS = [16, 24, 32, 40] as const;
export type GeneratedDotCount = typeof GENERATED_DOT_COUNTS[number];

// Each landmark is a bend in the silhouette and survives at every point count.
const profiles = [
  { title: 'Ballena', outline: [[4,48],[11,34],[28,27],[47,29],[63,38],[76,49],[84,35],[97,30],[94,45],[87,55],[97,66],[83,68],[72,60],[49,72],[22,69],[8,60]] },
  { title: 'Murciélago', outline: [[3,18],[20,29],[37,38],[41,20],[50,29],[59,20],[63,38],[80,29],[97,18],[89,51],[75,48],[66,67],[56,61],[50,83],[35,65],[21,48]] },
  { title: 'Caballito de mar', outline: [[15,26],[33,12],[48,7],[63,18],[59,31],[75,49],[73,68],[60,86],[39,92],[25,80],[30,67],[42,77],[55,67],[49,53],[38,34],[17,41]] },
  { title: 'Guante de boxeo', outline: [[22,63],[13,49],[10,32],[19,18],[36,10],[55,11],[69,20],[72,38],[83,32],[93,39],[91,54],[76,68],[68,76],[66,92],[29,90],[31,74]] },
  { title: 'Pez tropical', outline: [[4,47],[20,32],[33,28],[39,11],[57,19],[66,32],[73,41],[94,25],[89,48],[96,70],[72,58],[60,67],[53,83],[43,71],[23,66],[12,57]] },
  { title: 'Bota de patinaje', outline: [[19,12],[48,16],[45,31],[51,43],[65,55],[82,56],[93,64],[92,75],[74,80],[76,88],[91,84],[84,95],[14,94],[11,85],[22,78],[14,60]] },
];

// Insert extra points on curved spans while retaining ears, fins and other tips.
function sampleOutline(vertices: number[][], count: number): DotPoint[] {
  const n = vertices.length;
  const resolution = 24;
  const candidates = vertices.flatMap((start, i) => {
    const before = vertices[(i+n-1)%n], end = vertices[(i+1)%n], after = vertices[(i+2)%n];
    return Array.from({ length: resolution }, (_, j) => {
      const t = j / resolution, u = 1-t;
      const axis = (k: number) => u*u*(1+2*t)*start[k] + t*t*(3-2*t)*end[k]
        + .50*t*u*(u*(end[k]-before[k]) - t*(after[k]-start[k]));
      return { x: axis(0), y: axis(1) };
    });
  });
  const selected = vertices.map((_, index) => index * resolution);
  while (selected.length < count) {
    let best = 0;
    let bestGap = -1;
    candidates.forEach((point, index) => {
      const gap = Math.min(...selected.map(j => Math.hypot(point.x-candidates[j].x, point.y-candidates[j].y)));
      if (gap > bestGap) { best = index; bestGap = gap; }
    });
    selected.push(best);
  }
  return selected.sort((a,b) => a-b).map(index => candidates[index]);
}

export function generateDotsDrawing(
  count: GeneratedDotCount,
  previousId?: string,
  random: () => number = Math.random,
): DotDrawing {
  const prior = /^generado-(\d+)-/.exec(previousId ?? '')?.[1];
  const choices = profiles.map((_, index) => index).filter((index) => String(index) !== prior);
  const index = choices[Math.floor(random() * choices.length)];
  const profile = profiles[index];
  const tilt = (random() - .5) * .12;
  const width = .94 + random() * .12;
  const mirror = random() < .5 ? -1 : 1;
  const outline = sampleOutline(profile.outline, count).map(point => {
    const x = point.x * width * mirror;
    return { x: x*Math.cos(tilt) - point.y*Math.sin(tilt), y: x*Math.sin(tilt) + point.y*Math.cos(tilt) };
  });
  const minX = Math.min(...outline.map((p) => p.x));
  const minY = Math.min(...outline.map((p) => p.y));
  const maxX = Math.max(...outline.map((p) => p.x));
  const maxY = Math.max(...outline.map((p) => p.y));
  const scale = 492 / Math.max(maxX - minX, maxY - minY);
  const fit = outline.map((p) => ({
    x: 300 + (p.x - (maxX + minX) / 2) * scale,
    y: 300 + (p.y - (maxY + minY) / 2) * scale,
  }));
  const points = fit.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }));
  const difficulty = count <= 16 ? 'facil' : count <= 24 ? 'medio' : 'dificil';
  return {
    id: 'generado-' + index + '-' + Date.now().toString(36) + '-' + Math.floor(random() * 1e9).toString(36),
    title: profile.title,
    difficulty,
    closed: true,
    points,
  };
}
