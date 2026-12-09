import type { DotDrawing, DotPoint } from '../../types/game';

/**
 * Calcula la posición óptima (offset) de cada número para que no tape ni el punto
 * ni las líneas que entran/salen de él, empujándolo hacia la bisectriz exterior.
 */
export function computeLabelPositions(points: DotPoint[], closed: boolean): DotPoint[] {
  const n = points.length;
  if (n === 0) return [];
  if (n === 1) return [{ x: points[0].x + 14, y: points[0].y - 12 }];

  const offsetDist = 17;

  return points.map((pt, i) => {
    const prev = i > 0 ? points[i - 1] : closed ? points[n - 1] : null;
    const next = i < n - 1 ? points[i + 1] : closed ? points[0] : null;

    let vx = 0;
    let vy = 0;

    if (prev) {
      const dx = prev.x - pt.x;
      const dy = prev.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      vx += dx / len;
      vy += dy / len;
    }

    if (next) {
      const dx = next.x - pt.x;
      const dy = next.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      vx += dx / len;
      vy += dy / len;
    }

    // Queremos apuntar en dirección opuesta al promedio de los segmentos vecinos
    let ox = -vx;
    let oy = -vy;
    let mag = Math.hypot(ox, oy);

    if (mag < 0.2 && next) {
      // Punto casi colineal: usar normal perpendicular al segmento
      const dx = next.x - pt.x;
      const dy = next.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      ox = -dy / len;
      oy = dx / len;
      mag = 1;
    } else if (mag < 0.01) {
      ox = 0.7;
      oy = -0.7;
      mag = 1;
    }

    const ux = ox / mag;
    const uy = oy / mag;

    const lx = Math.max(18, Math.min(582, pt.x + ux * offsetDist));
    const ly = Math.max(20, Math.min(586, pt.y + uy * offsetDist));
    return { x: lx, y: ly };
  });
}

export const DOT_TEMPLATES: DotDrawing[] = [
  // --- FÁCIL ---
  {
    id: 'estrella-fugaz',
    title: 'Estrella de cinco puntas',
    difficulty: 'facil',
    closed: true,
    points: [
      { x: 300, y: 75 },
      { x: 342, y: 175 },
      { x: 382, y: 230 },
      { x: 495, y: 236 },
      { x: 440, y: 288 },
      { x: 392, y: 342 },
      { x: 418, y: 455 },
      { x: 360, y: 418 },
      { x: 300, y: 388 },
      { x: 240, y: 418 },
      { x: 182, y: 455 },
      { x: 208, y: 342 },
      { x: 160, y: 288 },
      { x: 105, y: 236 },
      { x: 218, y: 230 },
      { x: 258, y: 175 },
    ],
    revealPaths: [
      'M 258 275 Q 300 315 342 275',
      'M 272 246 A 5 5 0 1 1 271.9 246',
      'M 328 246 A 5 5 0 1 1 327.9 246',
    ],
  },
  {
    id: 'barco-velero',
    title: 'Barco velero',
    difficulty: 'facil',
    closed: true,
    points: [
      { x: 110, y: 390 },
      { x: 155, y: 470 },
      { x: 300, y: 470 },
      { x: 445, y: 470 },
      { x: 495, y: 390 },
      { x: 325, y: 390 },
      { x: 325, y: 360 },
      { x: 455, y: 350 },
      { x: 395, y: 230 },
      { x: 325, y: 110 },
      { x: 325, y: 90 },
      { x: 295, y: 90 },
      { x: 245, y: 185 },
      { x: 175, y: 290 },
      { x: 145, y: 350 },
      { x: 295, y: 360 },
      { x: 295, y: 390 },
    ],
    revealPaths: [
      'M 90 505 Q 160 485 230 505 T 370 505 T 510 505',
      'M 325 130 L 325 350',
      'M 295 130 L 295 350',
    ],
  },
  {
    id: 'casa-chimenea',
    title: 'Casa con chimenea',
    difficulty: 'facil',
    closed: true,
    points: [
      { x: 135, y: 485 },
      { x: 135, y: 270 },
      { x: 95, y: 270 },
      { x: 195, y: 175 },
      { x: 300, y: 95 },
      { x: 375, y: 152 },
      { x: 375, y: 110 },
      { x: 420, y: 110 },
      { x: 420, y: 186 },
      { x: 505, y: 270 },
      { x: 465, y: 270 },
      { x: 465, y: 485 },
      { x: 345, y: 485 },
      { x: 345, y: 365 },
      { x: 255, y: 365 },
      { x: 255, y: 485 },
    ],
    revealPaths: [
      'M 180 315 H 235 V 370 H 180 Z',
      'M 365 315 H 420 V 370 H 365 Z',
      'M 398 92 Q 415 70 398 52',
    ],
  },

  // --- MEDIO ---
  {
    id: 'gato-sentado',
    title: 'Gato sentado',
    difficulty: 'medio',
    closed: true,
    points: [
      { x: 220, y: 495 },
      { x: 195, y: 425 },
      { x: 190, y: 345 },
      { x: 205, y: 275 },
      { x: 180, y: 230 },
      { x: 175, y: 145 },
      { x: 185, y: 95 },
      { x: 240, y: 135 },
      { x: 300, y: 130 },
      { x: 360, y: 135 },
      { x: 415, y: 95 },
      { x: 425, y: 145 },
      { x: 420, y: 230 },
      { x: 395, y: 275 },
      { x: 410, y: 350 },
      { x: 405, y: 430 },
      { x: 455, y: 410 },
      { x: 495, y: 365 },
      { x: 515, y: 390 },
      { x: 485, y: 455 },
      { x: 420, y: 495 },
      { x: 345, y: 495 },
      { x: 300, y: 495 },
      { x: 255, y: 495 },
    ],
    revealPaths: [
      'M 255 190 A 7 7 0 1 1 254.9 190',
      'M 345 190 A 7 7 0 1 1 344.9 190',
      'M 290 218 L 310 218 L 300 228 Z',
      'M 230 222 L 155 215 M 230 232 L 155 236',
      'M 370 222 L 445 215 M 370 232 L 445 236',
    ],
  },
  {
    id: 'cohete-espacial',
    title: 'Cohete espacial',
    difficulty: 'medio',
    closed: true,
    points: [
      { x: 300, y: 65 },
      { x: 352, y: 130 },
      { x: 378, y: 215 },
      { x: 382, y: 315 },
      { x: 448, y: 380 },
      { x: 452, y: 455 },
      { x: 382, y: 415 },
      { x: 358, y: 445 },
      { x: 335, y: 445 },
      { x: 342, y: 495 },
      { x: 318, y: 472 },
      { x: 300, y: 525 },
      { x: 282, y: 472 },
      { x: 258, y: 495 },
      { x: 265, y: 445 },
      { x: 242, y: 445 },
      { x: 218, y: 415 },
      { x: 148, y: 455 },
      { x: 152, y: 380 },
      { x: 218, y: 315 },
      { x: 222, y: 215 },
      { x: 248, y: 130 },
    ],
    revealPaths: [
      'M 225 180 H 375',
      'M 300 225 A 36 36 0 1 1 299.9 225',
      'M 300 355 V 430',
    ],
  },
  {
    id: 'mariposa',
    title: 'Mariposa',
    difficulty: 'medio',
    closed: true,
    points: [
      { x: 300, y: 195 },
      { x: 325, y: 140 },
      { x: 355, y: 105 },
      { x: 322, y: 185 },
      { x: 415, y: 135 },
      { x: 505, y: 165 },
      { x: 525, y: 240 },
      { x: 485, y: 305 },
      { x: 405, y: 318 },
      { x: 465, y: 365 },
      { x: 470, y: 440 },
      { x: 415, y: 485 },
      { x: 345, y: 455 },
      { x: 315, y: 385 },
      { x: 300, y: 430 },
      { x: 285, y: 385 },
      { x: 255, y: 455 },
      { x: 185, y: 485 },
      { x: 130, y: 440 },
      { x: 135, y: 365 },
      { x: 195, y: 318 },
      { x: 115, y: 305 },
      { x: 75, y: 240 },
      { x: 95, y: 165 },
      { x: 185, y: 135 },
      { x: 278, y: 185 },
      { x: 245, y: 105 },
      { x: 275, y: 140 },
    ],
    revealPaths: [
      'M 300 210 V 395',
      'M 410 215 A 22 22 0 1 1 409.9 215',
      'M 190 215 A 22 22 0 1 1 189.9 215',
    ],
  },

  // --- DIFÍCIL ---
  {
    id: 'dinosaurio',
    title: 'Dinosaurio cuello largo',
    difficulty: 'dificil',
    closed: true,
    points: [
      { x: 105, y: 145 },
      { x: 135, y: 110 },
      { x: 185, y: 105 },
      { x: 215, y: 135 },
      { x: 205, y: 175 },
      { x: 225, y: 235 },
      { x: 265, y: 295 },
      { x: 335, y: 280 },
      { x: 410, y: 295 },
      { x: 465, y: 335 },
      { x: 525, y: 345 },
      { x: 545, y: 370 },
      { x: 495, y: 392 },
      { x: 435, y: 405 },
      { x: 425, y: 490 },
      { x: 380, y: 490 },
      { x: 380, y: 425 },
      { x: 335, y: 435 },
      { x: 295, y: 430 },
      { x: 285, y: 490 },
      { x: 240, y: 490 },
      { x: 238, y: 415 },
      { x: 205, y: 365 },
      { x: 180, y: 280 },
      { x: 165, y: 205 },
      { x: 140, y: 175 },
      { x: 112, y: 172 },
    ],
    revealPaths: [
      'M 162 130 A 5 5 0 1 1 161.9 130',
      'M 118 158 Q 138 164 152 154',
      'M 300 335 A 16 16 0 1 1 299.9 335',
      'M 360 350 A 11 11 0 1 1 359.9 350',
    ],
  },
  {
    id: 'faro-costero',
    title: 'Faro costero',
    difficulty: 'dificil',
    closed: true,
    points: [
      { x: 120, y: 500 },
      { x: 145, y: 455 },
      { x: 215, y: 445 },
      { x: 235, y: 350 },
      { x: 250, y: 250 },
      { x: 240, y: 205 },
      { x: 215, y: 205 },
      { x: 215, y: 185 },
      { x: 245, y: 185 },
      { x: 245, y: 125 },
      { x: 270, y: 95 },
      { x: 300, y: 70 },
      { x: 330, y: 95 },
      { x: 355, y: 125 },
      { x: 355, y: 185 },
      { x: 385, y: 185 },
      { x: 385, y: 205 },
      { x: 360, y: 205 },
      { x: 350, y: 250 },
      { x: 365, y: 350 },
      { x: 385, y: 445 },
      { x: 455, y: 455 },
      { x: 485, y: 500 },
      { x: 385, y: 500 },
      { x: 300, y: 500 },
      { x: 215, y: 500 },
    ],
    revealPaths: [
      'M 245 125 H 355 M 245 185 H 355',
      'M 242 290 H 358 M 230 375 H 370',
      'M 285 500 V 455 A 15 15 0 0 1 315 455 V 500',
      'M 185 140 L 115 115 M 185 160 L 110 175 M 415 140 L 485 115 M 415 160 L 490 175',
    ],
  },
  {
    id: 'buho',
    title: 'Búho en rama',
    difficulty: 'dificil',
    closed: true,
    points: [
      { x: 180, y: 130 },
      { x: 225, y: 150 },
      { x: 300, y: 142 },
      { x: 375, y: 150 },
      { x: 420, y: 130 },
      { x: 410, y: 185 },
      { x: 428, y: 245 },
      { x: 442, y: 325 },
      { x: 425, y: 395 },
      { x: 385, y: 440 },
      { x: 360, y: 465 },
      { x: 495, y: 465 },
      { x: 495, y: 488 },
      { x: 345, y: 488 },
      { x: 335, y: 455 },
      { x: 300, y: 455 },
      { x: 265, y: 455 },
      { x: 255, y: 488 },
      { x: 105, y: 488 },
      { x: 105, y: 465 },
      { x: 240, y: 465 },
      { x: 215, y: 440 },
      { x: 175, y: 395 },
      { x: 158, y: 325 },
      { x: 172, y: 245 },
      { x: 190, y: 185 },
    ],
    revealPaths: [
      'M 255 215 A 28 28 0 1 1 254.9 215',
      'M 345 215 A 28 28 0 1 1 344.9 215',
      'M 255 215 A 8 8 0 1 1 254.9 215',
      'M 345 215 A 8 8 0 1 1 344.9 215',
      'M 290 238 L 310 238 L 300 262 Z',
      'M 235 305 Q 300 330 365 305',
      'M 245 350 Q 300 375 355 350',
    ],
  },
];
