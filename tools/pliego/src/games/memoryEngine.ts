export type MemoryPicture = { name: string; icon: string };
export type MemoryCard = MemoryPicture & { id: number };

const illustrations = {
  animales: [
    ['Perro','🐕'], ['Gato','🐈'], ['Conejo','🐇'], ['Caballo','🐎'], ['Vaca','🐄'],
    ['Cabra','🐐'], ['Pato','🦆'], ['Gallina','🐔'], ['Elefante','🐘'], ['Jirafa','🦒'],
    ['Tortuga','🐢'], ['Pulpo','🐙'], ['León','🦁'], ['Cebra','🦓'], ['Pingüino','🐧'],
    ['Mariposa','🦋'], ['Abeja','🐝'], ['Erizo','🦔'],
  ],
  huerta: [
    ['Manzana','🍎'], ['Pera','🍐'], ['Plátano','🍌'], ['Limón','🍋'], ['Naranja','🍊'],
    ['Fresa','🍓'], ['Uvas','🍇'], ['Sandía','🍉'], ['Piña','🍍'], ['Cerezas','🍒'],
    ['Melocotón','🍑'], ['Kiwi','🥝'], ['Zanahoria','🥕'], ['Pimiento','🫑'],
    ['Brócoli','🥦'], ['Maíz','🌽'], ['Tomate','🍅'], ['Aguacate','🥑'],
  ],
  objetos: [
    ['Llave','🔑'], ['Paraguas','☂️'], ['Guitarra','🎸'], ['Teléfono','☎️'],
    ['Lámpara','💡'], ['Tijeras','✂️'], ['Libro','📕'], ['Reloj','⏰'],
    ['Cámara','📷'], ['Linterna','🔦'], ['Taza','☕'], ['Gafas','👓'],
    ['Mochila','🎒'], ['Regalo','🎁'], ['Martillo','🔨'], ['Bicicleta','🚲'],
    ['Maleta','🧳'], ['Guante','🧤'],
  ],
  naturaleza: [
    ['Girasol','🌻'], ['Rosa','🌹'], ['Tulipán','🌷'], ['Palmera','🌴'],
    ['Cactus','🌵'], ['Trébol','🍀'], ['Seta','🍄'], ['Hoja','🍁'],
    ['Volcán','🌋'], ['Montaña','⛰️'], ['Ola','🌊'], ['Arcoíris','🌈'],
    ['Luna','🌙'], ['Sol','☀️'], ['Nube','☁️'], ['Rayo','⚡'],
    ['Estrella','⭐'], ['Copo de nieve','❄️'],
  ],
} as const;

export const memoryThemes = [
  { id: 'mezcla', label: 'Mezcla de temas' },
  { id: 'animales', label: 'Animales' },
  { id: 'huerta', label: 'Frutas y huerta' },
  { id: 'objetos', label: 'Objetos cotidianos' },
  { id: 'naturaleza', label: 'Naturaleza' },
] as const;
export type MemoryTheme = typeof memoryThemes[number]['id'];
export const pairCounts = [4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type PairCount = typeof pairCounts[number];

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildMemoryDeck({theme, count, previous = [], random = Math.random}: {
  theme: MemoryTheme; count: PairCount; previous?: readonly MemoryCard[]; random?: () => number;
}): MemoryCard[] {
  const pool = theme === 'mezcla' ? Object.values(illustrations).flat() : illustrations[theme];
  const candidates = shuffled(pool.map(([name, icon]) => ({ name, icon })), random);
  const pictures = candidates.slice(0, count);
  const previousNames = new Set(previous.map(card => card.name));
  if (previousNames.size === count && pictures.every(picture => previousNames.has(picture.name))) {
    const alternate = candidates.find(picture => !previousNames.has(picture.name));
    if (alternate) pictures[pictures.length - 1] = alternate;
  }
  return shuffled([...pictures, ...pictures], random).map((picture, id) => ({ ...picture, id }));
}