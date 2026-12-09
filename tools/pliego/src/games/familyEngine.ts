
export type Level = 'tranquilo' | 'reto';
export type QuizKind = 'refranes' | 'intruso';
export type QuizCard = { prompt: string; options: string[]; answer: string; hint: string; explanation?: string; source?: { id: number; url: string } };
export type MemoryPicture = { name: string; icon: string };
export const games = [
  { id: 'refranes', title: 'Refranes a medias', description: 'Completa dichos de toda la vida, a solas o en compañía.' },
  { id: 'intruso', title: 'El intruso', description: 'Descubre qué palabra no encaja en el grupo.' },
  { id: 'memoria', title: 'Memoria de parejas', description: 'Da la vuelta a las cartas y encuentra las ilustraciones iguales.' },
] as const;
export type FamilyGameId = typeof games[number]['id'];
export const isFamilyGame = (value: string | null): value is FamilyGameId => games.some(game => game.id === value);

const sayings: [string, string, string, string, string][] = [
  ['A quien madruga…','Dios le ayuda','Dios le saluda','la suerte le espera','Habla de la ventaja de empezar temprano.'],
  ['Más vale pájaro en mano…','que ciento volando','que mil en el tejado','que otro cantando','Valora lo que ya tienes por encima de lo incierto.'],
  ['En casa de herrero…','cuchillo de palo','sartén de hierro','cuchara de plata','A veces en casa falta justo lo que uno hace para los demás.'],
  ['Al mal tiempo…','buena cara','capa nueva','paciencia y calma','Anima a mantener el buen ánimo.'],
  ['No por mucho madrugar…','amanece más temprano','se acaba antes','calienta más el sol','Hay cosas que necesitan su tiempo.'],
  ['A caballo regalado…','no le mires el diente','no le pongas montura','no le mires la crin','No busques defectos en un regalo.'],
  ['Quien siembra vientos…','recoge tempestades','pierde la cosecha','cosecha nubarrones','Los problemas que uno provoca pueden volver agravados.'],
  ['Dime con quién andas…','y te diré quién eres','y sabré adónde vas','y te diré de dónde vienes','Las compañías dicen algo de cada persona.'],
  ['A falta de pan…','buenas son tortas','bueno es el trigo','sirve cualquier miga','Sirve para aceptar una alternativa.'],
  ['Ojos que no ven…','corazón que no siente','corazón que no olvida','oídos que no oyen','Lo que ignoras puede afectarte menos.'],
  ['Más vale tarde…','que nunca','que con prisa','que a deshora','Lo importante es llegar a hacerlo.'],
  ['No hay mal…','que por bien no venga','que dure toda la vida','que no enseñe algo','A veces sale algo bueno de un contratiempo.'],
  ['Perro ladrador…','poco mordedor','buen guardador','mal corredor','Quien amenaza mucho no siempre actúa.'],
  ['Cuando el río suena…','agua lleva','piedras mueve','la lluvia llega','Un rumor puede tener algún fundamento.'],
  ['El que mucho abarca…','poco aprieta','pronto se cansa','menos alcanza','Es mejor no intentar hacer demasiadas cosas a la vez.'],
  ['Del dicho al hecho…','hay mucho trecho','queda medio camino','sobra el consejo','Decir algo es más fácil que hacerlo.'],
  ['Cría cuervos…','y te sacarán los ojos','y no dormirás tranquilo','y se comerán el trigo','Habla de la ingratitud.'],
  ['Agua que no has de beber…','déjala correr','no la guardes para ayer','déjala enfriar','Aconseja no meterse en lo que no te incumbe.'],
  ['Zapatero…','a tus zapatos','cuida tus pasos','no pierdas el hilo','Aconseja dedicarse a lo que uno conoce.'],
  ['Una golondrina…','no hace verano','anuncia el verano','no vuela en vano','Una sola señal no basta para sacar una conclusión.'],
  ['No dejes para mañana…','lo que puedas hacer hoy','el pan de cada día','el trabajo de esta semana','Es mejor no aplazar lo que puedes hacer ahora.'],
  ['Quien mucho habla…','mucho yerra','poco descansa','mucho recuerda','Cuanto más se dice, más fácil es equivocarse.'],
  ['Nadie da duros…','a cuatro pesetas','sin contar la vuelta','por un puñado de céntimos','Desconfía de una oferta demasiado buena.'],
  ['De tal palo…','tal astilla','sale buena leña','tal semilla','Se dice de familiares que se parecen.'],
['Quien a buen árbol se arrima…','buena sombra le cobija','la buena tierra cultiva','bien la rama sostiene','Una buena compañía puede ayudar.'],
  ['Barriga llena…','corazón contento','cocina vacía','sueño tranquilo','Se dice cuando uno está satisfecho después de comer.'],
  ['A palabras necias…','oídos sordos','respuestas breves','silencios largos','Aconseja no hacer caso de lo que no vale la pena.'],
  ['Donde hubo fuego…','cenizas quedan','la leña escasea','no crece la hierba','Algo queda de lo que antes se sintió.'],
  ['Quien no arriesga…','no gana','no descansa','no pierde el rumbo','Hay logros que exigen atreverse.'],
  ['Rectificar…','es de sabios','es de pacientes','es de grandes','Reconocer y corregir un error es una virtud.'],
  ['Lo prometido…','es deuda','es recuerdo','queda escrito','Hay que cumplir lo que se promete.'],
  ['Cada maestrillo…','tiene su librillo','guarda su cuaderno','prefiere su oficio','Cada persona tiene su manera de hacer las cosas.'],
  ['Quien ríe el último…','ríe mejor','recuerda primero','se alegra el doble','Conviene esperar al final antes de celebrar.'],
  ['Entre col y col…','lechuga','tomate','acelga','Conviene variar en vez de repetir siempre lo mismo.'],
  ['Más vale maña…','que fuerza','que prisa','que fortuna','La habilidad puede ser más útil que la fuerza.'],
  ['El hábito…','no hace al monje','enseña al novicio','acompaña al viajero','Las apariencias no definen a una persona.'],
  ['Donde manda capitán…','no manda marinero','espera el compañero','descansa el timonel','El mando tiene una jerarquía.'],
  ['Lo cortés…','no quita lo valiente','no evita lo difícil','no cambia lo sincero','Ser amable es compatible con ser firme.'],
  ['El que calla…','otorga','descansa','siembra','El silencio puede interpretarse como aceptación.'],
  ['No es oro…','todo lo que reluce','todo lo que pesa','lo que el sol alumbra','No todo lo que parece valioso lo es.'],
  ['Cada oveja…','con su pareja','busca su prado','sigue su camino','La gente suele juntarse con quien comparte afinidades.'],
  ['A buen entendedor…','pocas palabras bastan','no le sobran detalles','buenas historias llegan','Quien entiende el contexto no necesita explicaciones largas.'],
  ['Las cuentas claras…','y el chocolate espeso','y las tardes tranquilas','y el dinero a salvo','Recomienda hablar de dinero con claridad.'],
  ['Por la boca…','muere el pez','entra la alegría','pasa el aire','Hablar de más puede meternos en problemas.'],
  ['La unión…','hace la fuerza','trae la paz','pide un acuerdo','Juntos se pueden hacer cosas más difíciles.'],
  ['El que tiene boca…','se equivoca','nunca se queda solo','ha de hablar primero','Todos podemos cometer errores al hablar.'],
];

export function shuffle<T>(values: readonly T[], random = Math.random): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}


export function buildLocalSayings(
  level: Level, previous: readonly string[] = [], random = Math.random,
): QuizCard[] {
  const pool = level === 'tranquilo' ? sayings.filter((_,index) => index % 4 !== 2) : sayings;
  const fresh = shuffle(pool.filter(([prompt]) => !previous.includes(prompt)), random);
  const repeated = shuffle(pool.filter(([prompt]) => previous.includes(prompt)), random);
  return [...fresh, ...repeated].slice(0, 6).map(([prompt, answer, wrong1, wrong2, hint]) => ({
    prompt, answer, hint, options: shuffle([answer,wrong1,wrong2,...shuffle([...new Set(sayings.map(row=>row[1]))].filter(end=>![answer,wrong1,wrong2].includes(end)),random).slice(0,level==='tranquilo'?1:2)],random),
  }));
}
