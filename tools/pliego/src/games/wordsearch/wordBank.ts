export interface WordCategory {
  id: string;
  label: string;
  words: string[];
}

const ENYE_SENTINEL = '__ENYE__';

/**
 * Normaliza palabras en español a mayúsculas sin tildes, conservando la letra Ñ.
 */
export function normalizeSpanishWord(raw: string): string {
  return raw
    .trim()
    .replace(/ñ/g, ENYE_SENTINEL)
    .replace(/Ñ/g, ENYE_SENTINEL)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(new RegExp(ENYE_SENTINEL, 'g'), 'Ñ')
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, '');
}

export function parseCustomWords(rawText: string): string[] {
  const parts = rawText.split(/[\n,;.\s]+/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of parts) {
    const clean = normalizeSpanishWord(part);
    if (clean.length >= 3 && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
  }
  return result;
}

export const WORD_CATEGORIES: WordCategory[] = [
  {
    id: 'animales',
    label: 'Animales',
    words: [
      'ELEFANTE', 'JIRAFA', 'DELFÍN', 'PINGÜINO', 'MARIPOSA', 'TORTUGA',
      'CANGURO', 'ARDILLA', 'CABALLO', 'MURCIÉLAGO', 'CAMALEÓN', 'FLAMENCO',
      'GORRIÓN', 'PANTERA', 'COCODRILO', 'NUTRIA', 'HALCÓN', 'AVESTRUZ',
      'CIGÜEÑA', 'ERIZO', 'PULPO', 'MEDUSA', 'ZORRO', 'LINCE', 'LOBO',
      'CEBRA',
    ],
  },
  {
    id: 'paises',
    label: 'Países y ciudades',
    words: [
      'ESPAÑA', 'PORTUGAL', 'FRANCIA', 'ITALIA', 'GRECIA', 'JAPÓN',
      'MÉXICO', 'ARGENTINA', 'COLOMBIA', 'PERÚ', 'CHILE', 'NORUEGA',
      'ISLANDIA', 'MADRID', 'SEVILLA', 'LISBOA', 'ROMA', 'ATENAS',
      'KIOTO', 'PRAGA', 'VIENA', 'BERLÍN', 'CUZCO', 'BOGOTÁ', 'VALENCIA',
    ],
  },
  {
    id: 'comida',
    label: 'Comida y cocina',
    words: [
      'TORTILLA', 'GAZPACHO', 'PAELLA', 'CROQUETA', 'LENTEJAS', 'ENSALADA',
      'MANZANA', 'NARANJA', 'PLÁTANO', 'FRESA', 'ACEITUNA', 'QUESO',
      'CHOCOLATE', 'CANELA', 'AZAFRÁN', 'ALBAHACA', 'TOMATE', 'CEBOLLA',
      'PIMIENTA', 'CALABAZA', 'BERENJENA', 'GARBANZO', 'AVELLANA', 'ALMENDRA',
      'ROSQUILLA',
    ],
  },
  {
    id: 'naturaleza',
    label: 'Naturaleza',
    words: [
      'MONTAÑA', 'BOSQUE', 'CASCADA', 'PRADERA', 'GLACIAR', 'VOLCÁN',
      'OCÉANO', 'ARROYO', 'ACANTILADO', 'SENDERO', 'CUMBRE', 'VALLE',
      'NIEBLA', 'TORMENTA', 'ARCOÍRIS', 'RELÁMPAGO', 'BRISA', 'ROCÍO',
      'ENCINA', 'CIPRÉS', 'LAVANDA', 'HELECHO', 'MUSGO', 'ARRECIFE',
      'ESTRELLA',
    ],
  },
  {
    id: 'ciencia',
    label: 'Ciencia y espacio',
    words: [
      'PLANETA', 'GALAXIA', 'COMETA', 'NEBULOSA', 'TELESCOPIO', 'ÁTOMO',
      'MOLÉCULA', 'GRAVEDAD', 'ÓRBITA', 'ECLIPSE', 'SATÉLITE', 'COHETE',
      'ENERGÍA', 'MAGNETISMO', 'PRISMA', 'FOTÓN', 'QUÍMICA', 'BIOLOGÍA',
      'BOTÁNICA', 'FÓSILES', 'VOLTAJE', 'CIRCUITO', 'LÁSER', 'BRÚJULA',
      'CRISTAL',
    ],
  },
  {
    id: 'deportes',
    label: 'Deportes',
    words: [
      'FÚTBOL', 'BALONCESTO', 'TENIS', 'NATACIÓN', 'CICLISMO', 'ATLETISMO',
      'REMO', 'ESGRIMA', 'AJEDREZ', 'ESCALADA', 'VOLEIBOL', 'RUGBY',
      'BÁDMINTON', 'GIMNASIA', 'MARATÓN', 'VELA', 'PIRAGÜISMO', 'JUDO',
      'PATINAJE', 'GOLF', 'PÁDEL', 'SURF', 'BOXEO', 'ARQUERÍA', 'TRIPLE',
    ],
  },
  {
    id: 'hogar',
    label: 'Hogar y objetos',
    words: [
      'LÁMPARA', 'ESTANTERÍA', 'ALMOHADA', 'MANTEL', 'CUCHARA', 'TENEDOR',
      'SARTÉN', 'CAFETERA', 'ESPEJO', 'VENTANA', 'CORTINA', 'ALFOMBRA',
      'ARMARIO', 'ESCRITORIO', 'SILLÓN', 'PERCHERO', 'RELOJ', 'TIJERAS',
      'CUADERNO', 'LIBRETA', 'LÁPIZ', 'SOBRE', 'MALETA', 'LLAVERO',
      'MACETA',
    ],
  },
  {
    id: 'arte',
    label: 'Arte y música',
    words: [
      'GUITARRA', 'PIANO', 'VIOLÍN', 'FLAUTA', 'TAMBOR', 'TROMPETA',
      'PARTITURA', 'MELODÍA', 'ACUARELA', 'LIENZO', 'PINCEL', 'ESCULTURA',
      'CERÁMICA', 'GRABADO', 'RETRATO', 'PAISAJE', 'BOCETO', 'PALETA',
      'TEATRO', 'ESCENA', 'POESÍA', 'NOVELA', 'ÓPERA', 'CORO', 'RITMO',
    ],
  },
];

export const pictureClues: Record<string, string> = {
  GATO:'🐈', PERRO:'🐕', VACA:'🐄', CERDO:'🐖', CONEJO:'🐇', TORTUGA:'🐢',
  CARACOL:'🐌', MARIPOSA:'🦋', PULPO:'🐙', BALLENA:'🐋', DELFIN:'🐬', ELEFANTE:'🐘',
  JIRAFA:'🦒', CEBRA:'🦓', TIGRE:'🐅', LEON:'🦁', CABALLO:'🐎', CAMELLO:'🐪',
  MANZANA:'🍎', PERA:'🍐', PLATANO:'🍌', FRESA:'🍓', CEREZAS:'🍒', SANDIA:'🍉',
  ZANAHORIA:'🥕', TOMATE:'🍅', LIMON:'🍋', PIÑA:'🍍', UVAS:'🍇', AGUACATE:'🥑'
};
WORD_CATEGORIES.push(
  { id: 'mezcla', label: 'Palabras al azar', words: [...new Set(WORD_CATEGORIES.flatMap(category => category.words))] },
  { id: 'dibujos', label: 'Pistas con imágenes', words: Object.keys(pictureClues) },
  { id: 'cifras', label: 'Sopa de números', words: [] }
);
