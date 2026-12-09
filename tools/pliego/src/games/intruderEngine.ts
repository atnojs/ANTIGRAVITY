type IntruderLevel = 'tranquilo' | 'reto';
export type IntruderCard = {
  prompt: string;
  options: string[];
  answer: string;
  hint: string;
  explanation: string;
};

type Category = { family: string; label: string; words: string[] };
function category(family: string, label: string, entries: string): Category {
  return { family, label, words: entries.split('|') };
}

// Categories in a family are deliberately disjoint. Keep visible names distinct,
// and avoid ambiguous names such as "sierra", which can be a tool or a mountain range.
const categories: Category[] = [
  category('animales', 'las aves', 'Águila|Gaviota|Avestruz|Golondrina|Paloma|Canario|Flamenco|Búho|Pelícano'),
  category('animales', 'los peces', 'Merluza|Sardina|Atún|Bacalao|Dorada|Caballa|Lubina|Lenguado|Salmón'),
  category('animales', 'los insectos', 'Mariquita|Hormiga|Abeja|Libélula|Grillo|Mosquito|Saltamontes|Luciérnaga|Escarabajo'),
  category('alimentos', 'los cítricos', 'Naranja|Limón|Mandarina|Pomelo|Lima|Kumquat|Cidra|Yuzu'),
  category('alimentos', 'las legumbres secas', 'Lenteja|Garbanzo|Alubia|Haba seca|Guisante seco|Soja|Altramuz|Frijol negro'),
  category('alimentos', 'los productos lácteos', 'Leche entera|Yogur|Cuajada|Requesón|Nata|Mantequilla|Queso fresco|Kéfir de leche'),
  category('música', 'los instrumentos de cuerda', 'Violín|Viola|Violoncelo|Contrabajo|Guitarra|Arpa|Laúd|Bandurria|Ukelele'),
  category('música', 'los instrumentos de viento', 'Flauta|Oboe|Clarinete|Fagot|Trompeta|Trombón|Tuba|Gaita|Saxofón'),
  category('música', 'los instrumentos de percusión', 'Tambor|Timbal|Triángulo musical|Maracas|Pandereta|Xilófono|Bombo|Castañuelas|Gong'),
  category('transporte', 'los transportes aéreos', 'Avión|Helicóptero|Globo aerostático|Planeador|Hidroavión|Ultraligero|Dirigible'),
  category('transporte', 'los transportes acuáticos', 'Barca|Kayak|Canoa|Velero|Góndola|Catamarán|Transbordador marítimo|Submarino'),
  category('transporte', 'los transportes ferroviarios', 'Tren de cercanías|Tranvía|Metro|Tren de mercancías|Tren de alta velocidad|Tren nocturno|Tren cremallera'),
  category('vestuario', 'el calzado', 'Bota de agua|Sandalia|Zapatilla|Mocasín|Alpargata|Zueco|Zapato de tacón|Babucha'),
  category('vestuario', 'las prendas que cubren la cabeza', 'Sombrero|Boina|Gorra|Pañuelo de cabeza|Cofia|Turbante|Gorro de lana|Bombín'),
  category('vestuario', 'las prendas que cubren las piernas', 'Pantalón vaquero|Pantalón de pana|Bermudas|Leotardos|Falda larga|Pantalón corto|Pantalón de chándal'),
  category('geografía', 'las islas Canarias', 'Fuerteventura|Lanzarote|Tenerife|Gran Canaria|La Gomera|El Hierro|La Palma|La Graciosa'),
  category('geografía', 'las provincias de Andalucía', 'Huelva|Sevilla|Cádiz|Málaga|Granada|Córdoba|Jaén|Almería'),
  category('geografía', 'los países de América del Sur', 'Argentina|Bolivia|Chile|Colombia|Ecuador|Paraguay|Perú|Uruguay|Venezuela|Brasil'),
  category('tiempo', 'los días de la semana', 'Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo'),
  category('tiempo', 'los meses del año', 'Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre'),
  category('tiempo', 'las estaciones del año', 'Primavera|Verano|Otoño|Invierno'),
  category('medidas', 'las unidades de longitud', 'Milímetro|Centímetro|Decímetro|Kilómetro|Pulgada|Yarda|Milla terrestre'),
  category('medidas', 'las unidades de masa', 'Miligramo|Gramo|Kilogramo|Tonelada|Libra de peso|Quintal métrico'),
  category('medidas', 'las unidades de volumen', 'Mililitro|Centilitro|Decilitro|Litro|Metro cúbico|Galón|Centímetro cúbico'),
  category('naturaleza', 'los árboles', 'Olivo|Pino|Almendro|Castaño|Roble|Abedul|Nogal|Higuera|Cedro'),
  category('naturaleza', 'los hongos', 'Champiñón|Níscalo|Colmenilla|Trufa negra|Seta de cardo|Oronja|Levadura de pan|Rebozuelo'),
  category('naturaleza', 'los minerales', 'Cuarzo|Pirita|Yeso|Calcita|Mica|Galena|Magnetita|Fluorita'),
  category('actividades', 'los deportes de raqueta', 'Tenis|Pádel|Bádminton|Squash|Tenis de mesa|Ráquetbol'),
  category('actividades', 'los deportes de combate', 'Boxeo|Judo|Taekwondo|Karate|Esgrima|Lucha canaria|Kickboxing'),
  category('actividades', 'los juegos de mesa', 'Ajedrez|Damas|Parchís|Dominó|Oca|Tres en raya|Backgammon'),
  category('cálculo', 'los números pares', 'Dos|Cuatro|Seis|Ocho|Diez|Doce|Catorce|Dieciséis|Dieciocho|Veinte'),
  category('cálculo', 'los números impares', 'Uno|Tres|Cinco|Siete|Nueve|Once|Trece|Quince|Diecisiete|Diecinueve'),
];

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

/** One fingerprint per exercise. Option order doesn't count as new content. */
export function intruderSignature(card: { options: readonly string[] }): string {
  return JSON.stringify([...card.options].sort());
}

function createRound(level: IntruderLevel, random: () => number, excluded: Set<string>): IntruderCard[] {
  const result: IntruderCard[] = [];
  const usedWords = new Set<string>();
  const usedFamilies = new Set<string>();
  for (const main of shuffled(categories, random)) {
    if (usedFamilies.has(main.family)) continue;
    const matches = shuffled(main.words.filter(word => !usedWords.has(word)), random);
    const distractors = shuffled(categories.filter(other => other !== main &&
      (level === 'reto' ? other.family === main.family : other.family !== main.family)), random)
      .flatMap(other => shuffled(other.words.filter(word => !usedWords.has(word)), random)
        .map(word => ({ word, category: other })));
    findExercise:
    for (let a = 0; a < matches.length - 2; a++) {
      for (let b = a + 1; b < matches.length - 1; b++) {
        for (let c = b + 1; c < matches.length; c++) {
          const members = [matches[a], matches[b], matches[c]];
          for (const intruder of distractors) {
            const words = [...members, intruder.word];
            if (excluded.has(intruderSignature({ options: words }))) continue;
            const options = shuffled(words, random);
            result.push({
              prompt: '¿Cuál no encaja?',
              options,
              answer: intruder.word,
              hint: 'Busca tres ejemplos del grupo de ' + main.label + '.',
              explanation: members.slice(0, 2).join(', ') + ' y ' + members[2] +
                ' pertenecen al grupo de ' + main.label + '. «' + intruder.word +
                '» pertenece al de ' + intruder.category.label + '.',
            });
            for (const word of words) usedWords.add(word);
            usedFamilies.add(main.family);
            break findExercise;
          }
        }
      }
    }
    if (result.length === 6) break;
  }
  return result;
}

export function buildIntruderQuiz(
  level: IntruderLevel,
  random: () => number = Math.random,
  previous: readonly string[] = [],
): IntruderCard[] {
  const results = createRound(level, random, new Set(previous));
  // An imported exclusion list might contain every usable set.
  return results.length === 6 ? results : createRound(level, random, new Set());
}