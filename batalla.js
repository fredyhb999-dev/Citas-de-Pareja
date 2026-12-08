// ============================================================================
//  Batalla naval de la pareja — motor de reglas (dic-2026)
// ----------------------------------------------------------------------------
//  Aqui viven SOLO las reglas del juego: nada de Firebase y nada de pantalla.
//  El chat de Acompanante/ guarda el estado en la base y llama a estas
//  funciones. Asi el chat no se llena de cuentas y esto se puede revisar solo.
//
//  Tablero de 10 x 10. Cada casilla es un numero de 0 a 99:
//    0 = A1, 9 = J1, 90 = A10, 99 = J10.
//  Barcos: 1 de 4, 2 de 3 y 2 de 2 (14 casillas de 100).
//
//  REGLA DE ORO (decidida con Fredy, dic-2026): el barco nuevo SI puede ir
//  encima de una casilla ya disparada. Eso crea la "casilla fantasma": el
//  atacante la vio como agua y no volvera a tirar ahi, asi que ese barco puede
//  quedar sin hundirse del todo. Se acepto a proposito: no hay ganadores y el
//  juego es un bucle.
// ============================================================================

export const LADO = 10;
export const CASILLAS = LADO * LADO;
export const TAMANOS = [4, 3, 3, 2, 2];

const LETRAS = "ABCDEFGHIJ";

/** "B7" para mostrar; "" si la casilla no existe. */
export function nombreCelda(i){
  if(!Number.isInteger(i) || i < 0 || i >= CASILLAS) return "";
  return LETRAS[i % LADO] + (Math.floor(i / LADO) + 1);
}

/** La casilla de un texto ("B7", "b 7", "J10") o -1 si no se entiende. */
export function celdaDe(texto){
  const m = /^\s*([a-j])\s*(10|[1-9])\s*$/i.exec(String(texto || ""));
  if(!m) return -1;
  return (parseInt(m[2], 10) - 1) * LADO + (m[1].toUpperCase().charCodeAt(0) - 65);
}

/**
 * Las casillas de un barco que empieza en `inicio`.
 * Devuelve null si se sale del tablero.
 */
export function celdasDeBarco(inicio, tamano, horizontal){
  if(!Number.isInteger(inicio) || inicio < 0 || inicio >= CASILLAS) return null;
  if(!Number.isInteger(tamano) || tamano < 1 || tamano > LADO) return null;
  const fila = Math.floor(inicio / LADO), col = inicio % LADO;
  const out = [];
  for(let k = 0; k < tamano; k++){
    const f = fila + (horizontal ? 0 : k);
    const c = col + (horizontal ? k : 0);
    if(f >= LADO || c >= LADO) return null;
    out.push(f * LADO + c);
  }
  return out;
}

/** Los 5 barcos vacios, en el orden en que se acomodan. */
export function barcosVacios(){
  return TAMANOS.map(t => ({ tamano:t, celdas:[], hundido:false }));
}

/** true si ese barco ya tiene lugar en el tablero. */
export function estaAcomodado(barco){
  return !!(barco && Array.isArray(barco.celdas) && barco.celdas.length);
}

/** Las casillas que ya ocupan los barcos (los acomodados). */
function ocupadas(barcos){
  const s = new Set();
  (barcos || []).forEach(b => {
    (b && b.celdas ? b.celdas : []).forEach(c => s.add(c));
  });
  return s;
}

/** true si alguna de esas casillas ya la usa otro barco. */
export function seEncima(barcos, celdas){
  const ya = ocupadas(barcos);
  return (celdas || []).some(c => ya.has(c));
}

/** Un barco se puede poner: cabe y no se encima con otro. */
export function barcoValido(barcos, celdas){
  return !!(celdas && celdas.length && !seEncima(barcos, celdas));
}

/**
 * Resuelve un disparo sobre el tablero del otro. MODIFICA `recibidos` y el
 * barco tocado, y devuelve que paso:
 *   "repetido" (esa casilla ya se disparo; no gasta tiro)
 *   "agua"     (no habia barco)
 *   "tocado"   (le dio a un barco)
 *   "hundido"  (era la ultima casilla de ese barco)
 */
export function resultadoDeTiro(barcos, recibidos, celda){
  if(!recibidos || recibidos[celda]) return "repetido";
  const barco = (barcos || []).find(b => b && b.celdas && b.celdas.indexOf(celda) >= 0);
  if(!barco){
    recibidos[celda] = "agua";
    return "agua";
  }
  recibidos[celda] = "tocado";
  if(barcoHundido(barco, recibidos)){
    barco.hundido = true;
    return "hundido";
  }
  return "tocado";
}

/**
 * Un barco esta hundido cuando TODAS sus casillas fueron tocadas.
 * Con la casilla fantasma (disparada antes de poner el barco) puede no
 * hundirse nunca: ese es el trato que se acepto.
 */
export function barcoHundido(barco, recibidos){
  if(!barco || !Array.isArray(barco.celdas) || !barco.celdas.length) return false;
  return barco.celdas.every(c => recibidos && recibidos[c] === "tocado");
}

/** Un hueco al azar para un barco de ese tamano, o null si no cabe. */
export function huecoAlAzar(barcos, tamano){
  const opciones = [];
  for(let i = 0; i < CASILLAS; i++){
    for(const horizontal of [true, false]){
      const celdas = celdasDeBarco(i, tamano, horizontal);
      if(celdas && !seEncima(barcos, celdas)) opciones.push({ inicio:i, horizontal });
    }
  }
  if(!opciones.length) return null;
  return opciones[Math.floor(Math.random() * opciones.length)];
}

/**
 * Acomoda al azar los barcos que esten vacios (los que falten por poner).
 * Devuelve una lista nueva de barcos, o null si no cupo alguno.
 */
export function acomodarTodoAlAzar(barcos){
  const lista = (barcos || []).map(b => ({
    tamano: b.tamano,
    celdas: (b.celdas || []).slice(),
    hundido: !!b.hundido
  }));
  for(const b of lista){
    if(estaAcomodado(b)) continue;
    const hueco = huecoAlAzar(lista, b.tamano);
    if(!hueco) return null;
    b.celdas = celdasDeBarco(hueco.inicio, b.tamano, hueco.horizontal);
  }
  return lista;
}

/** Un barco nuevo del tamano pedido, al azar, o null si no cabe. */
export function barcoAlAzar(barcos, tamano){
  const hueco = huecoAlAzar(barcos, tamano);
  if(!hueco) return null;
  return { tamano, celdas: celdasDeBarco(hueco.inicio, tamano, hueco.horizontal), hundido:false };
}

/**
 * Dibuja un tablero como texto de ancho fijo (va en un mensaje del chat).
 *  - modo "mio":   mis barcos y los tiros que me dieron.
 *  - modo "tiros": el tablero del otro como yo lo conozco.
 * Simbolos: · sin disparar, ~ agua, X tocado, ■ mi barco intacto, █ hundido.
 */
export function dibujarTablero(barcos, recibidos, modo){
  const rec = recibidos || {};
  const mio = modo === "mio";
  const hundidas = new Set();
  (barcos || []).forEach(b => {
    if(b && b.hundido) (b.celdas || []).forEach(c => hundidas.add(c));
  });
  const propias = new Set();
  if(mio){
    (barcos || []).forEach(b => (b.celdas || []).forEach(c => propias.add(c)));
  }

  const lineas = ["   " + LETRAS.split("").join(" ")];
  for(let f = 0; f < LADO; f++){
    let fila = String(f + 1).padStart(2, " ") + " ";
    for(let c = 0; c < LADO; c++){
      const i = f * LADO + c;
      let s = "·";
      if(rec[i] === "tocado") s = hundidas.has(i) ? "█" : "X";
      else if(rec[i] === "agua") s = "~";
      else if(mio && propias.has(i)) s = "■";
      fila += s + (c < LADO - 1 ? " " : "");
    }
    lineas.push(fila);
  }
  return lineas.join("\n");
}

/** La fecha de hoy como "AAAA-MM-DD", con el reloj del telefono. */
export function diaDeHoy(fecha){
  const d = fecha ? new Date(fecha) : new Date();
  const dos = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate());
}
