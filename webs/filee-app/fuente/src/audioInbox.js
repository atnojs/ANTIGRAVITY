// Buzón entre Inicio y la sección Audio: si sueltas un audio en Inicio, la app
// cambia a «Audio» y lo abre allí. Vive solo en memoria (los File no se guardan).
let queue = [];

export function putAudioFiles(files) {
  queue = [...queue, ...files];
}

export function takeAudioFiles() {
  const pending = queue;
  queue = [];
  return pending;
}
