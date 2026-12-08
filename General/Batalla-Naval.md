# La batalla naval del chat de Acompañante

**Qué es:** un juego por días entre los dos perfiles de la pareja, **dentro del
chat de `Acompañante/`**. No hay ganador ni perdedor: el bucle se alimenta solo.
El premio por hundir un barco es un **Reto picarón**, que antes se podía pedir con
el botón 🎲 sin merecerlo y ahora se gana jugando.

**La regla de oro:** el chat es la puerta; **la app ejecuta y sabe la verdad**; la
IA solo pone la voz. La IA nunca decide si un tiro da en el blanco y nunca recibe
el tablero del otro. Si se le pregunta por los barcos del otro, contesta que no lo
sabe.

## Las reglas

- Tablero de **10 × 10** por persona (columnas A–J, filas 1–10).
- Cada uno tiene **5 barcos**: 1 de 4 casillas, 2 de 3 y 2 de 2 (14 casillas).
- Se acomodan al empezar y no se mueven. El barco nuevo, cuando te hunden uno,
  **se pone donde quieras con una sola condición: que no se encime con otro**.
  Sí puede ir sobre una casilla ya disparada: eso crea la **casilla fantasma** (el
  atacante la vio como agua y no vuelve a tirar ahí), así que ese barco puede no
  hundirse nunca. **Es a propósito**: no hay ganadores.
- **5 tiros al día** por persona. Se usan cuando quieran y **no se acumulan**.
- Al hundir un barco, **el que lo hundió gana el derecho a un Reto picarón**. Al
  que se lo hundieron **se le da un barco nuevo del mismo tamaño** para acomodar.
- **Los derechos no caducan y son máximo 3.** Si hunde otro barco teniendo 3, el
  nuevo **se queda en cola** y **se obliga a mandar el más antiguo en ese
  momento**: no se puede volver a disparar hasta mandarlo.
- Cada derecho da **5 intentos** (cada intento es un reto generado por la IA). Si
  al quinto no le gustó ninguno, **ese quinto se manda obligado**.
- Mandar el reto **gasta el derecho y su cupo**.

## Cómo se juega (todo escribiendo)

| Escribes | Qué pasa |
|---|---|
| «Mi tablero» | La app dibuja tus barcos y dónde te han dado |
| «Mis tiros» | La app dibuja el tablero del otro como tú lo conoces |
| «Acomodar» | Abre el mini-tablero táctil |
| «Disparo en B7», «tiro B7», «voy a tirar en b7» o solo «B7» | La app **pregunta** «¿Disparo en B7?»; si confirmas, gasta un tiro |
| «¿Dónde están sus barcos?» | La IA dice que no lo sabe |

El botón **🎲 Reto picarón** sigue en la barra, **se ve siempre** y se apaga
cuando no hay derecho o cuando ya se gastaron los 5 intentos. **No hay botón de
Batalla**: los tiros y los tableros son por texto.

## Cómo está armado

| Pieza | Qué hace |
|---|---|
| `batalla.js` (raíz) | Las reglas puras: casillas, barcos, disparo, hundido, azar y dibujo del tablero. Sin Firebase. |
| `Acompañante/index.html` | Guarda el estado, atiende las órdenes del chat, dibuja los tableros y abre el acomodo. |
| `batallaEstado/actual` | **Un solo documento** con las dos tablas, los tiros del día y los derechos. Un solo documento para que cada tiro se resuelva en una transacción. |
| `invitosBatalla/{id}` | El aviso de la campana (lo escribe quien hundió). |
| `retos` | El reto se guarda igual que los de la IA: `ia: true`, `asignadoPor` = quien lo mandó, 48 horas. |

**El documento `batallaEstado/actual` guarda, por cada perfil:** `barcos` (casillas
y si está hundido), `tirosHoy`, `barcoPendiente` (el tamaño del que falta
acomodar), `recibidos` (casilla → «agua» o «tocado»), `novedades` (lo que la IA
cuenta al abrir) y `derechos` (`{n, intentos, reto}`).

## El día

- El día es la fecha local del teléfono (`AAAA-MM-DD`).
- Al abrir el juego, si cambió el día: **5 tiros otra vez** y los barcos
  pendientes **se acomodan al azar**. Si alguien nunca acomodó ninguno, se le
  acomodan todos: el juego no se queda trabado por un tablero vacío.

## Los avisos

| Cuándo | Qué llega |
|---|---|
| Te dan una casilla | **Nada al momento**. Se ve en «Mi tablero» o en el resumen al abrir. |
| Te hunden un barco | **Telegram** y la **campana** con el bip y el cartelito, como los retos. |
| Abres Acompañante | La IA cuenta lo que pasó (te dieron en C4, te hundieron el de 3, te acomodaron solo). Una sola llamada, y solo si hay novedades. |

Los tiros fallidos en tu contra **no** entran en el resumen.

## Los retos y el chat

- El reto del juego se pide con el **🎲** y se manda con la ficha, como siempre.
- Los retos que la IA proponga **en la conversación** se pueden leer, pero si no
  hay derecho **no se mandan**: la ficha muestra «Los retos se mandan con un
  derecho ganado en la batalla». Es el hueco que se cerró.

## Límites que hay que saber

- **La base de la pareja está abierta a propósito.** Técnicamente, quien tenga la
  configuración puede leer el tablero del otro desde la consola. La app nunca lo
  enseña y las reglas no se tocan.
- **El juego vive dentro de Acompañante**, y ese chat necesita la llave de Gemini.
  Sin llave no hay juego.
- **El historial del chat se recorta a 30 mensajes.** Por eso el estado y los
  derechos van a la base y no al chat. Si se vacía el chat y quedó un reto del
  quinto intento sin mandar, al abrir se vuelve a mostrar la ficha.
- **Cada reto generado es una llamada a la IA.** Los 5 intentos y el resumen al
  abrir gastan cuota gratuita.
- **El día depende del reloj del teléfono.**
- **La IA redacta, pero no decide:** el resultado lo pone la app.

## Lo que falta probar en vivo (clase B)

1. En un teléfono: entra a Acompañante, acomoda los barcos, dispara y mira que el
   resultado salga y que baje el contador de tiros.
2. En el otro: dispara hasta hundir un barco. En el primero debe salir el barco
   por acomodar, el derecho y, al abrir, el resumen de lo que pasó.

Los 5 intentos, el tope de 3 y el autoacomodo del día siguiente se prueban en la
misma sesión, no en sesiones aparte.
