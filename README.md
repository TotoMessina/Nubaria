# Nubaria

Juego de bloques en islas flotantes. TypeScript + Vite + Three.js.

| Comando | Para qué |
|---|---|
| `npm install` | Instalar dependencias (una sola vez) |
| `npm run dev` | Jugar mientras desarrollás; se recarga al guardar un archivo |
| `npm test` | Pruebas |
| `npm run build` | Genera `dist/index.html`, un solo archivo que se abre con doble clic |

## Cómo está armado

```
src/
  motor/      Reglas generales: mundo, física, inventario, guardado, eventos
  render/     Dibujo: mallas, shaders, cielo, partículas
  ui/         Menú, barra, mochila y buscador de recetas (HTML)
  paquetes/   El contenido. Cada carpeta es una pieza que se enchufa sola
```

El motor no conoce ningún paquete. Regla práctica: si nombra algo del juego (musgo, faro, mariposa), va en un paquete.

Los `id` no cambian nunca, porque están en las partidas guardadas. Lo que se lee en pantalla es `nombre`, y tiene que ser una cosa real que se reconozca (`base:esquirla` se llama Diamante, `base:nubita` es Lana). `detalle` explica en una línea para qué sirve; la mochila agrega sola lo que se puede hacer con cada objeto.

El movimiento se ajusta con las constantes del principio de `motor/jugador.ts` (peso, velocidades, inercia) y de `render/cuerpo.ts` (balanceo de la cámara).

## Crear un paquete

Creá `src/paquetes/jardin/index.ts` y guardá. No hay que registrarlo en ningún lado.

```ts
import type { Paquete } from '../../motor/tipos';

export default {
  id: 'jardin',
  requiere: ['base'],
  instalar(r) {
    r.bloque({
      id: 'jardin:campana', nombre: 'Campana', arriba: '#ffd36b', textura: 'cristal',
      alUsar(juego) { juego.avisar('¡Tolón!'); return true; },
    });
    r.receta({ da: 'jardin:campana', cantidad: 1, pide: { 'base:ladrillo': 2 } });
  },
} satisfies Paquete;
```

| Pieza | Agrega | Ejemplo |
|---|---|---|
| `r.bloque` | Un bloque: color, patrón, luz, rebote, agarre, pisada, cuánto amortigua, forma propia (`modelo`), qué deja caer al romperlo (`suelta`), acción al usarlo o al llevarlo en la mano (`enMano`) | `paquetes/base` |
| `r.receta` | Una receta. Entre todo pide hasta 9 cosas, y vale en cualquier orden | `paquetes/base` |
| `r.patron` | El dibujo de una receta en la tabla | `paquetes/mesa` |
| `r.proceso` | Lo que hace una máquina o el fuego, para mostrarlo en el buscador | `paquetes/molienda` |
| `r.bioma` | Un tipo de isla: suelo, aire y decoración | `paquetes/bioma-hongos` |
| `r.etapa` | Un paso al crear el mundo | `paquetes/archipielago` |
| `r.sistema` | Lógica en cada cuadro: criaturas, clima, misiones | `paquetes/lumis` |
| `r.contador` | Un número arriba a la izquierda | `paquetes/faros` |
| `r.darAlInicio` | Cosas para empezar | `paquetes/base` |

Para reaccionar a algo que pasa, usá `juego.eventos.on('bloque:romper', …)`. La lista de eventos está en `motor/tipos.ts`. Suscribite una sola vez: `iniciar` se repite con cada mundo nuevo.

## Primeros pasos y guía

`paquetes/comienzo` acompaña la primera hora de una partida nueva. Las empezadas antes de que existiera no cambian.

- Un cartel muestra un objetivo por vez (`PASOS`, en `reglas.ts`): troncos, mesa, pico, Tila, puerta y cama, casa, primer vecino y primer viaje. Lo que ya se hizo por cuenta propia se saltea.
- Mientras tanto, `juego.velado(que)` dice qué espera: los deseos y las barras llegan con la casa, y los contadores, cuando tienen algo que contar. Un paquete que quiera esperar lo consulta; lo que avisa de un peligro no se tapa nunca.
- Tila regala el primer estandarte, para que la casa no dependa del horno y el cobre. Sin casa, las dos primeras noches son tranquilas (`juego.tregua`).
- La guía se abre con G y tiene todo lo que se puede hacer. Está en `guia.ts`: sumá un renglón cuando agregues algo. Las teclas y las recetas las toma del juego. `GUIA.md` es la misma lista y se rehace con `npx vitest run tests/comienzo.test.ts -u`.

## Clima

Cada clima es una entrada de la tabla en `paquetes/clima/climas.ts`: cuánto llueve, sopla o nubla, cuánto dura y qué puede venir después. Sumar uno es agregar una entrada y nombrarlo en el `sigue` de otro. Qué cae en cada isla lo decide su bioma, con `precipitacion`.

### Frío y calor

- Arriba, junto al clima, se ven los grados. Entre 8° y 31° se está bien; afuera de eso el frío o el calor suben hasta el 100 %. Pasada la mitad se camina y se pica más lento, y al 100 % se pierde medio corazón cada 5 segundos, aunque nunca el último.
- **Qué los cambia**: la isla (`grados`, en su bioma), la época, la hora, el clima, la altura, la lluvia, el viento, el sol o la sombra, un techo, la lava, correr y estar mojado. Bajo tierra siempre hay cerca de 15°.
- La **ola de calor** y la **helada** son climas de la tabla, con sus `grados`; `estaciones/calendario.ts` dice en qué época vienen.
- **Contra el frío**: fuego a 4 bloques, techo, ropa de lana, mate y comidas de olla. **Contra el calor**: sombra, agua, hielo al lado, sombrero de paja, camisa liviana, sandalias y cantimplora (4 tragos; se llena mirando el agua). La lana y la armadura dan más calor.
- Las reglas están en `paquetes/temperatura/cuerpo.ts`: `grados` dice cuántos hay, `cambia` lo que siente el cuerpo, y `ABRIGA` y `REFRESCA` lo que hace cada prenda. Una dimensión pone los suyos con `grados`. Otros paquetes leen `juego.datos.temperatura`.

## Herramientas

Una herramienta es un `r.bloque` con el campo `herramienta`: su modelo en la mano, qué materiales pica más rápido, cómo golpea y qué hace al romper. Las básicas están en `paquetes/herramientas` y la de cada bioma vive en la carpeta de su bioma, en `herramienta.ts`.

Con `usos` la herramienta se gasta: cada golpe y cada bloque duro descuentan uno, y al llegar a cero se rompe. De ésas se pueden llevar varias; sin `usos` dura para siempre y se fabrica una sola vez. Con el campo `equipo` (`lugar`, `defensa`, `usos`) una cosa se puede poner: cabeza, torso, piernas, pies o escudo.

## Equipo, minerales y monstruos

Todo vive en `paquetes/supervivencia`; si borrás la carpeta, el resto sigue andando.

- **Minerales** (`minerales.ts`): carbón, cobre, hierro, oro y diamante, dentro de la piedra enterrada. Cada uno aparece desde cierta profundidad, y los mejores están más abajo. La etapa sólo cambia piedra que nadie ve de entrada y va última, para no mover nada de los mundos ya empezados.
- **Equipo** (`equipo.ts`): hacha, pico, arco, flechas, escudo y armadura de cobre, hierro o diamante. Cada punto de defensa ataja un 4 % del golpe, hasta un 80 %. Las caídas no se atajan. Ahí también está cuánto dura cada herramienta de los demás paquetes.
- **Monstruos** (`monstruo.ts`, `aparicion.ts`): errante, esqueleto y gólem. Salen de noche o bajo tierra, siempre lejos de la luz y nunca sobre lo construido. El gólem sólo sale en lo hondo. Todos avisan antes de pegar, así da tiempo a cubrirse o correrse.

### Monedas de oro y diamantes

- Hay un solo dinero: `base:moneda`. Se lleva en la mochila, hasta 999 por casilla (`monton`). Un mineral de oro da 6 en la mesa de trabajo, lo mismo que vendido.
- `reino.soles` se llama así por las partidas viejas, pero lee y cambia las monedas de la mochila (`monedero`, en `pueblo/reino.ts`). No se guarda. Lo que una partida vieja tenía anotado pasa a la mochila una sola vez.
- Al caer se pierde la mitad de las monedas, hasta `PIERDE`.
- El diamante es raro: unos 80 en todo el mundo, en lo más hondo, y algunos en los grandes tesoros. Se usa para el mejor equipo, la mesa de encantos y el anillo. Los enemigos dejan monedas; sólo el gólem suelta un diamante, muy de vez en cuando.
- `RARO` y `DORADO`, en `minerales.ts`, dicen cuántas de las vetas de diamante lo son y cuántas salen de oro. `archipielago/vetas.ts` va al final de todo y saca los diamantes sueltos que pone el terreno. No los saques del terreno mismo: cambiaría la altura del suelo y se moverían las cosas de las partidas empezadas.

### Árbol de habilidades

La experiencia total (`juego.experiencia.total`, que no baja al encantar) da puntos, que se reparten en `paquetes/habilidades`. Las ramas, los costos y lo que hace cada una están en `ramas.ts`: para sumar una habilidad alcanza con un renglón. Los efectos viven en `juego.dotes` (`motor/dotes.ts`), que el motor y los demás paquetes leen sin saber de dónde salen; sin el paquete, todo vale lo de siempre. Los `id` no se cambian. Si una habilidad se borra, sus puntos vuelven solos.

### El cartel de lo que se mira

`juego.mirado` dice qué hay en la mira y `ui/interfaz.ts` lo muestra arriba. Los bloques y lo tirado usan su `nombre`; para una criatura o alguien, poné `nombre` en su `Golpeable` o `Interactuable`. Sin nombre, el cartel dice lo que hay detrás.

`juego.avisar(texto, ms)` hace fila (`ui/avisos.ts`). Hasta 3500 ms es la respuesta a algo que se acaba de hacer y sale en el momento; los más largos esperan su turno, y también a que se cierre la ventana que haya delante. Una tarjeta de la derecha se agrega a `#lado`, no a `#hud`: la columna las acomoda, y `order` dice cuál va más arriba.

### Qué pico pide cada bloque

- `pide`, en un bloque, es el pico que hace falta para sacarlo, y `nivel`, en una herramienta, el que tiene: 1 madera, 2 piedra, 3 hierro o cuarzo, 4 diamante u obsidiana. Con el de madera se saca piedra; con el de piedra, hierro; y recién con el de hierro, diamantes, también los que asoman en la superficie.
- Los de nivel 1 (piedra, ladrillo, carbón) se rompen igual a mano, despacio y sin dejar nada: así nadie queda encerrado. Los de nivel 2 o más no se rompen sin su pico, para no perder algo valioso.
- `motor/picado.ts` tiene los tiempos: `CALMA` alarga todo el picado a la vez, y `MINIMO_PICADO` es lo menos que lleva un bloque firme con todas las mejoras juntas.
- El cartel de la mira dice qué falta (`juego.falta`). En modo creativo no se pide nada.
- El evento `bloque:romper` lleva `perdido` cuando el bloque no dejó nada.

## Hojas que caen

`paquetes/hojarasca`: al romper un tronco, las hojas a más de `ALCANCE` pasos de cualquier otro tronco se caen de a poco, y una de cada tres deja algo. Las colocadas a mano no se caen. Un bloque cuenta como hoja por su `follaje`, y como tronco por su textura `corteza`. Si borrás la carpeta, las copas quedan flotando como antes.

Algunas hojas dejan un **brote** (`BROTA`), que se planta en suelo de bioma o tierra y en unos minutos se hace árbol, o al instante con abono. `arbol.ts` (sin dibujo del juego) arma el tronco y la copa y decide si entra. Para sumar una especie alcanza con un renglón en `ESPECIES`. Los brotes sólo crecen mientras estás en ese archipiélago.

## Experiencia y encantamientos

- `motor/experiencia.ts` lleva los niveles y los puntos, y guarda las herramientas mejoradas: `juego.herramienta` ya las devuelve con sus mejoras. Para dar puntos desde cualquier paquete: `juego.eventos.emitir('experiencia', { puntos: 5 })`. En modo creativo no se gana, y la mesa es gratis.
- `paquetes/experiencia/encantos.ts` (sin dibujo) tiene la lista de encantamientos, lo que cuestan y los estantes que piden: sumar uno es agregar un renglón a `ENCANTOS`. Los `id` quedan en las partidas guardadas.
- Los encantamientos son de cada herramienta, no de cada unidad: si la tirás y hacés otra igual, los sigue teniendo. Al caer no se pierden niveles.
- Los minerales colocados a mano no dan puntos ni se multiplican con Fortuna (`puestos`).
- Las espadas están en `paquetes/herramientas` y la de hierro en `paquetes/maquinas`. Los nudos del Hondo tienen un tope por golpe (`TOPE`, en `hondo/combate.ts`).

## Objetos en el piso

Lo que se rompe o se tira (Q; Shift + Q tira todo) queda flotando sobre el piso hasta que alguien se acerca. La física y la distancia para recogerlos están en `motor/caidos.ts`; el dibujo, en `render/caidos.ts`. Se guardan con la partida. Sobre el vacío no caen: quedan suspendidos, para no perderlos en la bruma.

Para dejar algo desde un paquete: `juego.soltar('base:esquirla', 2, pos)`. Para darlo directo a la mochila: `juego.inventario.sumar(…)`.

## Tamaño del mundo

En `motor/mundo.ts`: `NUCLEO` es el archipiélago de siempre, con los faros y los personajes, `BORDE` son los bloques que se suman a cada lado y `ANILLO`, los que rodean a todo eso. `CONFIN` es la última vuelta, la de más afuera: en total son 800 bloques de lado. El centro queda en `CENTRO`, así que en el borde hay coordenadas negativas: para recorrer el mundo usá `DESDE` y `HASTA`, y para leer `techo`, `mundo.columna(x, z)`.

- El mundo se hace en cuatro vueltas (`motor/generador.ts`): centro, borde, anillo y confines. Una etapa sin `borde` sólo corre en el centro; con `borde: 'tambien'` se repite para las islas de afuera, y con `'solo'` corre nada más que ahí. Cuántas islas hay y de qué tamaño está en `islasLejanas`, en `paquetes/archipielago/terreno.ts`.
- En el anillo corren sólo las etapas que llevan `anillo`, en casa y en los demás archipiélagos. Una etapa que busca lugar o recorre el mundo usa `ctx.zona`, nunca `DESDE` y `HASTA`: si no, se mete en otra vuelta. `ctx.previos` tiene los `datos` de las vueltas anteriores. Las tierras grandes con montañas salen de `tierras`, en `paquetes/horizonte/continentes.ts`.
- En los confines corren sólo las etapas que llevan `confin`, con los biomas que tienen `confin: true`. Mientras se hacen las vueltas de adentro, `mundo.limitar` deja que `dentro()` termine donde terminaba antes de que existieran.
- Lo de adentro no puede cambiar por algo que se haga más afuera: las partidas guardan sólo las diferencias con el mundo generado. Por lo mismo, cambiar `BORDE`, `ANILLO` o las islas de afuera descoloca lo que ya se construyó ahí.
- Para guardar una celda usá `codigo` y `celda` (`motor/guardado.ts`), nunca el índice, que depende del tamaño del mundo.

## El Mundo Cosido

Las partidas nuevas empiezan acá: 1152 × 64 × 1152, con trece dominios de universos distintos (`forma: 'tapiz'`). Las que empezaron con nueve siguen en su mundo de 1024 (`'cosido'`), y las de antes, en las islas (`'archipielago'`). Cuál es está en `Partida.forma` y no cambia nunca. Para saber si hay dominios, sean nueve o trece, está `esCosido(forma)`.

- `medir(forma)` (`motor/mundo.ts`) cambia `ANCHO`, `DESDE`, `HASTA` y `TROZOS` antes de generar. Leelos cada vez: una cuenta hecha con ellos al cargar el módulo queda vieja.
- `hacer` (`motor/generador.ts`) genera de a una etapa por vez, para mostrar el avance; `generar` lo hace de corrido. El Mundo Cosido se hace en una sola vuelta: corren todas las etapas menos las que dicen `cosido: 'no'`, y las de `cosido: 'solo'` corren nada más que ahí. `ctx.cosido` avisa en cuál se está.
- `paquetes/cosido/dominios.ts` tiene un renglón por dominio: lugar, biomas, relieve y si tiene faro. `tela.ts` dice de quién es cada punto y cuánto falta hasta la costura. `tejido.ts` levanta el suelo y da las puntadas.
- Cada dominio es una isla `vasta` dividida en `comarcas`; las dos llevan `hecha`, porque su tierra no la hace la etapa `terreno`. Un bioma con `cosido: true` sale sólo en este mundo.
- Los dominios que hay en un mundo son `tela.dominios`, no `DOMINIOS`: los que no tienen `antes` faltan en los de nueve. Las listas por dominio (voces, trajes, hebras) los tienen a todos, y quien está de verdad se pregunta con `sitio(d)`. En la tela de trece, La Costura ocupa los cuatro paños del medio.
- **Un mundo de nueve no puede cambiar**: el guardado sólo anota las diferencias. Lo que mueva bloques al generar tiene que mirar `tela.trece`. `tests/cosido.test.ts` compara uno con su huella.
- Los rasgones, donde se juntan las telas, son aire a propósito: ahí entran la mina, el templo, la mazmorra y el Gran Faro.
- Un dominio con `ciudad` guarda su medio (`Cosido.solares`): suelo parejo, sin comarcas ni ríos. La cultura vive en `paquetes/ciudades/` y se ata a su dominio con `enSuDominio` (`ciudades/dominio.ts`), así que en las islas no aparece.
- Un dominio con `suelta` no guarda lugar: `enTierra` busca los tres sitios más parejos en el terreno ya hecho, lejos de faros y pueblos. Esas ciudades van últimas en `CULTURAS`, para que las partidas empezadas no cambien en otro lado. También es el respaldo de `enSuDominio` si algo tapa el lugar guardado.
- Quien gobierna un dominio con ciudad es su `custodia`, con `nombre` fijo. La sede sólo se levanta si la ciudad no entró.
- El `cielo` de cada dominio es un `Tinte` (`render/ambiente.ts`): multiplica los colores del día y puede sumar brillo, gris y estrellas. Lo que no se dice queda como siempre.
- `paquetes/senores/` tiene a quien gobierna cada dominio. `reglas.ts` lleva la confianza, las alianzas, las treguas y los dones; `textos.ts`, lo que dice y pide cada cual; `encargos.ts` arma los pedidos. Los dominios con ciudad usan a quien tiene la custodia; los demás, una sede que levanta `trazado.ts`.
- `paquetes/fronteras/` son las batallas entre dominios rivales. `reglas.ts` lleva los días, los pendones y los puntos; `campo.ts` busca una orilla pareja sin cambiar ningún bloque; `pelea.ts` mueve a los dos lados. Quien perdió la última vez va a buscar el desquite a la orilla del otro.
- `paquetes/costurera/` es el final: descoser, dejar o gobernar. `reglas.ts` lleva las hebras, la elección y los dones; `claro.ts` busca dónde entra la ronda sin cambiar ningún bloque. `arcos.ts` saca o dora los arcos de `datos.arcos`: no lo anota en `cambios`, lo rehace al abrir la partida, y saltea lo que tocó quien juega. Los demás paquetes preguntan con `eleccionDe(j)`.
- `paquetes/relatos/` son las historias cortas de los dominios: la hebra se gana con ellas (`relatosDe(j).traba(d)`), y donde no hay historia o la ciudad no está en pie, con confianza. `historia.ts` dice lo que tiene que cumplir cada una; `corona.ts`, `canon.ts`, `tinta.ts`, `voltaje.ts`, `selva.ts`, `noche.ts`, `palmares.ts`, `escarcha.ts`, `brasa.ts`, `umbria.ts`, `prisma.ts` y `cerezo.ts` la llevan, y `reglas.ts` tiene lo que se puede probar sin juego. Para sumar un dominio: su nombre en `CON_HISTORIA`, sus textos en `RELATOS` y su clase en `index.ts`. Todo se dibuja encima del mundo, nada se genera: lo que cada historia pone va en una `Escena`, que se saca entera, y los recorridos salen de `camino` (a pie desde la plaza, siempre el mismo en la misma partida). Retal ofrece de a tres. Donde no hay ciudad (Escarcha, Tierra Brasa, Umbría, Prisma y Valle Cerezo), todo pasa alrededor de la sede: `mesa.centro` da el punto de partida en los dos casos. La hoja de Tinta (`hoja.ts`) pone bloques en el cielo sin anotarlos y los saca al salir; si la partida se cerró adentro, `volverDe` limpia y devuelve a la ciudad. Lo que alguien de una ciudad ofrece de más se suma con `suman` (`ciudades/index.ts`). Retal y las notas ofrecen las tres más cercanas a la última terminada (`porCerca`).
- `paquetes/nadie/` es el tramo final de los hilos negros, cuando `relatosDe(j).quedan()` da cero. `reglas.ts` tiene la persecución (`Carrera`), el duelo (`Volea`), las puntadas y la búsqueda del claro, sin cambiar ningún bloque. Los demás paquetes preguntan con `nadieDe(j)`: la Costurera lo invita a la asamblea. No tiene que ver con el Nadie de `paquetes/villanos/`, que es un traje.
- Un don de alianza se suma con `ademas` (`habilidades/ramas.ts`), así no se pierde al recalcular las habilidades. Los precios del dominio pasan por `precioDe` (`fama/reglas.ts`).
- Un paso une la isla del comienzo con un faro. Es un atajo: no cierra ningún camino. Los faros se apoyan en `I.y`, no en `cima`, que en la selva da la copa de un árbol.
- A todo se tiene que llegar caminando desde la casa. Lo revisan `tests/cosido.test.ts` y, para las ciudades, `tests/dominios.test.ts`.

**Varios mundos.** El que se juega está en localStorage. Los demás, en la base del navegador, bajo `mundos/`, y cada uno se reconoce por su semilla. Al cambiar, primero se aparta el de ahora y recién después se pisa; si algo falla, se sigue en el que estaba.

## Otros archipiélagos

Al llevar el barco hasta el final del mundo se cruza a otro archipiélago, sin límite. Están en una grilla: casa es `[0, 0]`, y cada lugar tiene siempre las mismas islas porque su semilla sale de la de la partida (`motor/viaje.ts`).

- Hay uno solo en memoria, `juego.archipielago`. `juego.viajar` guarda el que se deja en la base de datos del navegador (`motor/deposito.ts`) y carga el otro; el de ahora sigue en localStorage. El archivo que se descarga los lleva todos.
- `viaja`, en un sistema, dice qué pasa con lo que guarda: sin eso, cada archipiélago tiene lo suyo; `true`, va con quien juega; o una función que mezcla las dos cosas. Mientras no se está, allá no pasa el tiempo.
- El centro y el borde se generan de una sola vuelta, con las etapas que llevan `borde` y las que dicen `lejos: 'solo'`. `ctx.lejos` y `juego.distancia` son los archipiélagos hasta casa.
- `paquetes/horizonte/continentes.ts` reparte y levanta las islas enormes (`vasta`), con montañas y ríos. Se dividen en `comarcas`: cada una tiene su bioma, y para las demás etapas es una isla más.
- Un bioma con `desde` sale sólo lejos y va a `r.lejanos`; `r.tierras` son todos. No cuentan para el contador de biomas ni cambian las islas de casa.
- Los bloques distintos pueden ser hasta 1023 (`BLOQUES`, en `motor/registro.ts`).

## Las Brasas y otras dimensiones

Un pozo de brasas lleva a unas cavernas de lava que hay debajo de cada archipiélago. Está en `paquetes/brasas`; `pozo.ts` tiene cómo se arma y se reconoce.

- **Bajar:** un brocal de 12 piedras refractarias en el piso (3 por lado, sin esquinas), un balde de lava en el hueco de 3 × 3 y el fuelle. Hay que tirarse adentro.
- **Volver:** encima de cada pozo de allá hay una columna de aire caliente que sube sola. Al llegar se baja flotando por ahí, y hay que salir antes de usarla.
- La primera entrada fue un arco de obsidiana: `mudar` cambia por un pozo los que hayan quedado encendidos.

- Una dimensión se suma con `r.dimension`: cómo se genera, qué luz tiene y qué paquetes siguen `despiertos`. Los demás paquetes con sistemas duermen: no se actualizan ni escuchan eventos, sus contadores, notas y lugares quedan vacíos, y lo que tenían guardado vuelve igual. Un paquete nuevo duerme si no se lo agrega a la lista.
- Va en la misma grilla que los archipiélagos, corrida por su `capa` (`motor/viaje.ts`), así que se guarda y se exporta como un lugar más. La `capa` no se cambia nunca. `juego.dimension` dice en cuál se está, o `null`.
- `mundo.techado` avisa que hay techo de punta a punta: la luz es pareja y el mapa muestra el piso.
- Un paso allá son `ESCALA` arriba. Al cruzar se usa el pozo con el que ya está unido, uno que haya cerca, o se levanta otro donde haya lugar, sin romper nada.
- Cambiar `brasas/terreno.ts` descoloca lo que ya se construyó ahí.

### La fortaleza

`brasas/fortaleza.ts` levanta una por cada Las Brasas, sobre la lava y con una calzada hasta la orilla más cercana. Usa el mismo `Plano` que las minas y los templos, girado para que el frente mire hacia el medio; los cofres, las puertas, los generadores y el jefe los mueve `paquetes/estructuras`.

- Girando las tres válvulas de las torres (`estructuras:valvula`) se abre la fragua. El Maestro de la fragua hace salir fuego del piso (`llamas.ts` lo dibuja); tiempos y daño son las constantes `PRIMERA`, `LLAMEA`, `CHISPEA`, `QUEMA` y `DANO_FUEGO` de `estructuras/index.ts`.
- El `forjado` es una clase más de `supervivencia/monstruo.ts`: sólo sale de los generadores de la fortaleza.
- Se genera después de la caverna y recuerda qué había antes. En una partida que ya visitó Las Brasas aparece igual, salvo que se haya construido en ese lugar.
- Cada lugar guarda lo suyo de `estructuras`, pero los días corren para todos: los jefes también vuelven mientras se anda por otro lado.

## Corrientes, ruinas y cofres

- `paquetes/corrientes`: `trazado.ts` une todas las islas con el recorrido más corto y pone columnas de aire en los huecos; la fuerza, el radio y el alto son las constantes del principio. El ventilador (`corrientes:respiradero`) es un bloque que hace su propia corriente. El motor sólo conoce `jugador.ascenso`.
- `paquetes/cofres`: `ruinas.ts` tiene las tres formas de ruina y `botin.ts`, la tabla de lo que sale. En una partida empezada antes de que existieran, las ruinas que caerían cerca de algo que cambiaste no aparecen.
- `paquetes/ala`: el planeo se gana. El ala de tela se pone una vez (`enMano`) y queda guardada en el sistema `ala`; el manto de Pipa también la da. El motor sólo conoce `jugador.alas`, que es verdadero si nadie lo cambia: sin el paquete se planea desde el principio. Una partida sin el dato guardado es de antes y ya planea.
- `paquetes/gancho`: `tiro.ts` tiene el alcance, la velocidad y cuándo se suelta, sin dibujo. Se arma con engranajes de los cofres.
- `gancho` necesita `cofres`, y `cofres` necesita `corrientes`: se pueden borrar en ese orden.

## Criaturas

`paquetes/criaturas` tiene tres, cada una con su lógica sin dibujo en un archivo (el jabalí en `topon.ts`, la urraca en `pizpa.ts` y el ciervo en `albor.ts`) y sus modelos en `dibujo.ts`. `andante.ts` es el cuerpo que camina, sube escalones y cuida los bordes: sirve para cualquier bicho de suelo. Cada cuánto aparecen y qué dejan está en `index.ts`.

Las mariposas están en `paquetes/lumis` y los murciélagos en `paquetes/jirones`. Los nombres de carpetas e ids son los originales porque quedan escritos en las partidas guardadas.

Para modelar animales y personas, `render/animales.ts` tiene cuerpos por cortes (`lomo`, `torso`), patas y brazos (`miembro`), alas y aletas (`paño`) y pintura punto por punto (`piel`).

### Domesticar

`mansos.ts` junta lo que ya es de quien juega: `ciervo.ts` (sigue, espera y se monta) y `urraca.ts` (trae lo que queda lejos y hace regalos), sin dibujo. A la urraca se le dejan arándanos en el piso; al ciervo se le convidan agachado, con los arándanos en la mano. Cuántas veces y qué comen está en las constantes de `mansos.ts`.

## Cuevas

`paquetes/cuevas`: `trazado.ts` cava una espiral que baja desde la superficie hasta una sala debajo del centro, y descarta las que no se pueden recorrer a pie de ida y vuelta. Van en las islas de radio 8,5 o más, a las que les suma roca por debajo (`RAIZ`). `arana.ts` y `triton.ts` son las criaturas sin dibujo; el botín está en `index.ts`.

- La etapa va última (orden 95) y cada cueva recuerda qué había antes: en las partidas empezadas sin cuevas, `tapar` deja el mundo como estaba. Una etapa nueva que cambie bloques tiene que ir antes.
- `motor/encierro.ts` mide qué tan bajo tierra está quien juega; con eso `render.encierro` apaga la luz del cielo y la niebla. Vale para cualquier pozo hondo, no sólo para las cuevas.
- Un bloque con `luz` también alumbra en la mano. Para una luz que se mueve, agregala a `render.luces`.
- `cuevas` necesita `cofres` y `criaturas`: borrala antes que a ellas.

## Minas, templos y mazmorras

`paquetes/estructuras`: cuatro lugares por archipiélago (mina, mina abandonada, templo y mazmorra), cada uno en una isla propia de unos 42 bloques de ancho y 26 de hondo, unida por un puente a la isla vecina.

- `trazado.ts` busca los huecos de aire más grandes y sólo escribe donde no había nada. Va última (orden 120): una etapa nueva que ponga islas tiene que ir antes. En una partida empezada, el lugar donde ya había algo construido queda como estaba (`pisada`, `quitar`).
- `plano.ts` tiene las ayudas para dibujar; `mina.ts`, `abandonada.ts`, `templo.ts` y `mazmorra.ts` son los planos. Las pruebas recorren a pie cada uno, de la isla vecina a todos los cofres: si un cambio corta el paso, fallan.
- `jefes.ts` y `botin.ts` son los números para ajustar la dificultad y los premios. Las paredes reforzadas no se rompen, para que no se pueda llegar a la bóveda cavando.
- Los monstruos salen de `supervivencia/criadero.ts`, que sirve para cualquier paquete. Las arañas usan los nidos de `cuevas` (`datos.nidos`).
- `vias.ts` son las reglas de los rieles y las vagonetas, sin dibujo. Un riel se une con todos los que tenga al lado, también un bloque más arriba o más abajo: dos vías paralelas pegadas se cruzan, así que conviene dejar un lugar libre. En las partidas, cada mina entrega una sola vagoneta.
- `regreso.ts` dice cuándo vuelve un jefe y cuánto más fuerte. Vuelve si se abrió su tesoro, con quien juega lejos, y no pisa nada construido. Los días sólo pasan en el archipiélago donde se está.
- `mapas.ts` elige qué marca un mapa del tesoro. Los mapas salen de uno de cada cuatro cofres de ruinas y los venden los pueblos vecinos desde el primer corazón.
- `estructuras` necesita `supervivencia`: borrala antes que a ella.

## Teletransportadores

`paquetes/teletransporte`: se ponen dos o más y, al quedarse parado en uno, se llega a otro. Con más de dos se elige en una lista. `red.ts` tiene las reglas sin dibujo: la numeración, la espera y cuándo un destino está tapado o sin piso. Se encuentran por su luz, así que si se la sacás dejan de funcionar. Sólo unen puntos del mismo archipiélago.

## Barco y monturas

- Algo que lleva a quien juega implementa `Montura` (`motor/jugador.ts`): se pone en `jugador.montura` y reemplaza a caminar hasta que vuelve a `null`. Lo usan el ciervo y el barco.
- `paquetes/barco`: `nave.ts` tiene velocidad, giro, límites y choques, sin dibujo. Necesita `cofres` por los engranajes.
- `paquetes/botes`: `bote.ts` tiene las reglas, sin dibujo. `superficie` dice dónde hay agua para flotar; en un canal el bote va por el medio (`porCanal`), y cargado lo lleva la corriente (`DERIVA`).
- El casco no puede pasar de 0,36 a cada lado por debajo del borde de un canal: si no, lo atraviesa. Entran `CUPO` cosas en el cajón.
- `paquetes/muelles`: `grua.ts` tiene las reglas de la grúa. Cada cuadro pone `amarrado` en el bote que atiende; al vaciarlo le pone `vuelve`, y el bote sube solo hasta donde empieza el canal. Los botes del mundo están en `flota` (`botes/bote.ts`).
- `paquetes/puerto`: el mercado del puerto. `trato.ts` tiene las reglas: qué se encarga (`LISTAS`), a cuánto (`precio`) y cómo vacía un bote. Los encargos y la bolsa del día son los mismos para todos los puestos, y las monedas van a la mochila. Un encargo empezado no vence. Los precios están todos en `PRECIOS` (`pueblo/economia.ts`).
- `puerto/oficios.ts` es lo que hacen los vecinos para el puerto: quien cocina prepara los platos encargados y quien lleva los botes carga lo que falta, sin tocar `RESERVA` días de comida. Para darle a un vecino un trabajo desde otro paquete, sumá una función a `faena`, en `juego.datos.pueblo` (`pueblo/puente.ts`).
- `paquetes/feria`: cada `CADA` mañanas bajan barcos junto al mercado del puerto, hasta que anochece. `reglas.ts` tiene qué compran (`BUSCAN`), qué venden (`RAREZAS`, en monedas) y dónde se para la gente; `visita.ts`, los barcos y los feriantes, que no cambian ningún bloque; `musica.ts`, las tonadas. Para sumar una rareza alcanza con un renglón: una prueba avisa si revenderla daría ganancia. El puerto comparte sus mercados y el arca en `juego.datos.puerto`.
- `paquetes/estaciones`: primavera, verano, otoño e invierno, de `DURA` días cada una. `calendario.ts` tiene qué cambia en cada época: clima, huerta, crías y flores. `hielo.ts` congela las lagunas que ya venían en el mundo y nunca lo que hizo quien juega. El paisaje se pinta en los shaders con `comunes.uEpoca` (ver `EPOCA` en `render/materiales.ts`), sin cambiar bloques. Otros paquetes leen la época en `juego.datos.estacion`.
- La grúa que carga suelta el bote lleno o tras `PACIENCIA` segundos sin nada nuevo. Con las máquinas se une por `enchufes`, si ese paquete está; si no, se usa a mano.

## Pesca

`paquetes/pesca`: `linea.ts` es la línea sin dibujo (vuelo, espera, pique y el tira y afloja), con los tiempos y las fuerzas en las constantes del principio. `captura.ts` es la tabla de lo que sale: para sumar algo alcanza con un renglón. Si es un pez nuevo, su modelo va en `modelos.ts` y se anota en `dibujo.ts`. El corcho flota a la altura en la que `cieloF` dibuja la bruma: si cambia una, hay que cambiar la otra. Necesita `jardin`; lo que es de otros paquetes sale sólo si están.

## Noches especiales

`paquetes/noches`: `calendario.ts` decide qué noche toca y cada cuánto, y hasta dónde sube la marea; `estrellas.ts` es la lluvia sin dibujo; `dibujo.ts`, todo lo que se ve. La primera noche es común, la segunda especial, y después hay una cada dos o tres. Con las noches en calma no hay marea.

- Para cambiar la pesca por un rato, escribí en `aguas` (`paquetes/pesca/aguas.ts`): altura de la bruma, prisa y evento. Una captura con `evento` sólo sale mientras dura.
- `TOPE` tiene que quedar por debajo de la isla inicial: hay una prueba que lo mira.
- Si vas a borrar `pesca`, borrá antes `noches`, que usa `aguas.ts`.

## Fauna

`paquetes/fauna` son los animales de todos los días: gallinas, conejos, gaviotas y abejas. `suelo.ts` (los que caminan) y `aire.ts` (los que vuelan) no dibujan nada; `lugares.ts` elige dónde vive cada grupo. Cuántos hay y cada cuánto ponen huevos está en las constantes de `index.ts`; velocidades y sustos, en las de `suelo.ts`. Sólo existen los que están cerca de quien juega. Las abejas van a las plantas del jardín que ya crecieron, y no salen de noche ni con lluvia.

## Muebles

`paquetes/muebles`: ventanas, faroles, mesa, silla, estante, hogar a leña y adornos. `modelos.ts` son las formas, siempre mirando hacia +z; `rumbos.ts` decide hacia dónde queda cada una según las paredes y lo que tenga al lado; `asiento.ts` es sentarse a descansar.

- `choca`, en un bloque con `modelo`, hace que frene el paso y cuente como pared. `mundo.solido` pregunta si algo frena; `mundo.cubo`, si además tapa la vista.
- `vidrio` es la parte transparente de un modelo y se pinta con `vidriar` (`render/vidrio.ts`). Si el bloque da luz, esa parte brilla sola: así se hacen las llamas.
- Los faroles y el hogar tienen radio suficiente para proteger, curar y contar como la luz de una casa del pueblo.

## Escaleras, medios bloques y techos

`paquetes/formas` los hace en madera, piedra y ladrillo; un material nuevo es un renglón en `MATERIALES` y usa 10 números de bloque. Cada rumbo es un bloque aparte, porque en el mundo entra un solo número por celda: `alColocar` elige cuál queda según hacia dónde se mira, y al romperlo `suelta` siempre el mismo.

- `forma`, en un bloque, reemplaza al cubo entero. `motor/formas.ts` dice qué altura tiene en cada punto y con qué cajas se choca, y dobla las esquinas según los de al lado; `render/formas.ts` lo dibuja con la misma textura que los cubos.
- Para lo demás son bloques sólidos: cierran una casa como cualquier pared. `choca` y `rayo` cuentan sólo la parte llena.
- Quien juega sube solo hasta `ESCALON` (`motor/jugador.ts`), algo más de medio bloque. Para apoyar algo en el piso, usá `tope` (`motor/fisica.ts`) en vez de redondear la altura.

## Necesidades y ánimo

`paquetes/necesidades` lleva cinco barras de quien juega: comida, energía, diversión, compañía e higiene. Los tiempos, los avisos y lo que ayuda o molesta el ánimo están en `reglas.ts`. **Nunca saca vida**: sólo cambia `jugador.animo`, que multiplica lo que se camina y se pica. En modo creativo no hace nada.

- Para que algo de tu paquete llene una barra: `juego.eventos.emitir('necesidad', { cual: 'diversion', puntos: 10, fuente: 'mi-juego' })`. Con `fuente`, repetirlo muy seguido rinde menos.
- Las comidas pasan por `comer` (`paquetes/jardin/plantas.ts`), que ya avisa con `jugador:come`. Con `jugador.conHambre` se come aunque la vida esté completa.
- Los muebles que se usan (tina, lavamanos, sillón, guitarra, mesa de juegos) son una tabla en `actividad.ts`: lo que llenan por segundo y lo que dicen.
- `necesidadesDe(juego)` (`siesta.ts`) dice cuánto ánimo y cuánto olor tiene, y deja dormir la siesta.

## Trato con la gente

Al hacer clic en alguien ya conocido se abre una rueda (`paquetes/trato`): charlar, chiste, elogio, preguntar cómo está, jugar, abrazar, coquetear o besar, discutir y regalar. Cómo sale depende del carácter, del humor del día, de los corazones, de haberlo repetido y de cómo está quien juega. Todo eso está en `reglas.ts`, y las respuestas en `frases.ts`.

- Para que a tu personaje se lo pueda tratar, poné `persona: { id, semilla }` en su `Interactuable`. De `semilla` sale el carácter. `reaccionar` recibe el gesto que tiene que hacer; `Persona` (`habitantes/persona.ts`) ya sabe hacerlos todos.
- Si tu paquete lleva la amistad, sumá `amistad` y `querer`; si no, la lleva `trato`.
- El romance es sólo con quien tenga `disponible`: adultos y sin otra pareja. Con `nino` no aparece nunca.
- Un diálogo con `rueda: true` pone sus opciones en ronda. Cada una puede llevar `signo` (el dibujo) y `apagada` (por qué no se puede todavía).

## Deseos y sueños

`paquetes/deseos` inventa tres ganas por día y guarda el sueño que persigue quien juega. Las dos tablas (`DESEOS` y `SUENOS`) están en `reglas.ts`, y la ventana se abre con J.

- Los deseos escuchan hechos: `juego.eventos.emitir('logro', { que: 'cocinar', cosa: 'cocina:pan' })`. Si tu paquete hace algo de todos los días, emitilo y sumá un renglón a `DESEOS`. `pide` es un bloque que tiene que existir y `desde`, el día en que aparece.
- Salen más seguido los que ayudan a la barra más baja. Cumplirlos da estrellas, que sirven para cambiar un deseo o llenar las barras.
- Un sueño tiene cuatro etapas, y cada una mide lo hecho en toda la partida. El premio queda para siempre: una barra que baja más lento (`necesidadesDe(juego).alivio`) o un corazón.
- En modo creativo no se cuentan.

## Tu casa

`paquetes/casa` le pone nota a la casa de quien juega: la de su cama, o una comprada en una ciudad. Se ve arriba a la izquierda al estar adentro y, completa, en el libro de visitas.

- `reglas.ts` cuenta lo que hay adentro y en las paredes, y da de 0 a 25 por tamaño, luz, muebles y adornos. Cuenta la variedad: repetir suma casi nada. Si tu paquete trae un mueble o un adorno, sumalo a `MUEBLES` o a `ADORNOS`.
- Cada nivel (`NIVELES`) hace que comer y dormir ahí rinda más (`RINDE`) y que haya más visitas por día (`VISITAS`).
- De día, si quien juega está en casa, viene alguien del pueblo: `visitas.ts` lleva la visita y `Poblador.cita` lo hace caminar hasta ahí y sentarse. Se corta de noche, en una fiesta o si quien juega se va. Lo que dicen está en `frases.ts`.

## La vida entre la gente

El paquete `social` une a los vecinos con lo que hacés (las cuentas, en `social/reglas.ts`).

- **Chismes.** Lo que hacés con alguien lo sabe quien lo vio: a menos de 11 m y sin paredes en el medio. Cada mañana pasa de amigo a amigo, y después de dos bocas ya se exagera. Lo escuchás en "¿Qué se cuenta?" o cuando dos vecinos charlan cerca. Los buenos suben la amistad; las peleas la bajan.
- **Celos.** Tu pareja, o quien tenga ilusiones con vos, se enoja si ve o se entera de un coqueteo, un beso o una cita con otra persona. Se pasa en tres días, o antes con escuchar, un abrazo, un regalo o pidiendo perdón. Las parejas del pueblo también se ponen celosas entre ellas.
- **Invitar (💌 en la rueda).** *A comer*: hace falta un corazón y dos porciones de la misma comida; se repite cada 2 días. *Una cita*: hacen falta dos corazones y chispa, o ser pareja; te sigue casi dos minutos y suma lo que hagan juntos.
- **Fiesta en casa.** Desde el libro de visitas, de día, con una casa linda, dos vecinos o más y una porción por invitado. Cada 3 días. Quienes se pelearon a veces hacen las paces.

## Talentos

El paquete `talentos` hace que lo que practicás te salga mejor (las cuentas, en `talentos/reglas.ts`). Son cuatro, de 0 a 10, y se ven con la H, en la pestaña Talentos. El árbol de habilidades sigue igual: ese se paga con puntos; esto se aprende haciendo. Cada talento rinde entero los primeros 60 puntos del día, y después la cuarta parte.

- **Guitarra.** Se practica con la guitarra o el piano, más rápido con público. Al principio se pifian notas; con los niveles llegan canciones, propinas (4) y más amistad (7).
- **Cocina.** Se cocina más rápido y tarda más en quemarse. A veces salen dos platos (3), lo que da la comida dura más (6) y ya no se quema nada (9).
- **Humor.** Chistes y juegos salen mejor. Anécdota para todos los que estén cerca, una vez por día (3); chistes que funcionan con quien está mal (6).
- **Simpatía.** Escuchar, elogiar, abrazar y coquetear salen mejor. Animar a alguien (3), que dos vecinos hagan las paces (6) y caer bien de entrada (9).

## Tu personaje

Al empezar un mundo nuevo se elige quién sos; después, con la **C** (o en el ropero). Las partidas de antes reciben un aviso.

- **La cara** (`ropa/prendas.ts` y `ropa/figura.ts`): piel, ojos, pelo, corte, cejas, barba, marcas y contextura. Es gratis y se cambia cuando uno quiera. El **nombre** lo usan los vecinos y la gente de las ciudades.
- **La forma de ser** (`personaje/rasgos.ts`): dos rasgos de doce. Cada uno ayuda en algo y pide algo a cambio; los opuestos no van juntos. Cambiarlos después cuesta 40 monedas. Para sumar uno alcanza con agregarlo a `RASGOS`: lo que multiplica se multiplica y lo que suma se suma.

## Tu negocio

`paquetes/negocio`: un local levantado con bloques. Hace falta una pieza cerrada, con techo, `pueblo:puerta`, una lámpara, y un mostrador adentro (`negocio:mostrador`). Al usarlo se elige el rubro: comedor, almacén o taller. Hasta tres locales por archipiélago.

- **La nota** (`reglas.ts`): de 0 a 25 por tamaño, luz y adornos, igual que en una casa, y por equipo, que cambia con el rubro (`RUBROS`). Cada nivel trae más gente, hace pagar un poco más y, desde el primero, deja contratar.
- **Lo que se vende**: `vale` sale de los `PRECIOS` del mercado y, si es un plato que el mercado no compra, de lo que llena. Nadie paga más de 9 monedas por una sola cosa: los peces raros y el diamante no entran.
- **La gente** (`salon.ts` y `cliente.ts`): casi la mitad son vecinos, si hay un pueblo cerca; los demás bajan con su sombrilla. Miran, piden en la caja, comen si hay sillas, opinan y se van. Se los atiende con el mostrador o hablándoles, y dejan propina. Si nadie atiende, se sirven solos y opinan peor. No hay castigo más grande que ése.
- **Las opiniones** mueven de a poco la fama del local, de 1 a 5, y con ella cuánta gente viene. Pesan la nota, la atención, los precios, el surtido, si hubo silla y el carácter de cada quien.
- **Empleados**: atención (vende también cuando quien juega está lejos) y compras (repone cada mañana lo que se vendió). Usan los rasgos y la experiencia de `propiedades/empleados.ts`.
- Al sacar el mostrador no se pierde nada: el local entero espera al próximo que se ponga.
- `lugar.ts` mira el local y busca la calle, `deposito.ts` son las casillas y `frases.ts`, lo que dicen. En modo creativo la gente entra y opina, pero no se cuenta.
- Para que a la gente de tu paquete se le abran las puertas de los pueblos, sumá sus posiciones a `puente.pasan`.

## Líquidos

`paquetes/liquidos`: agua, lava, balde, lagunas, cascadas y nado. Para sumar otro líquido alcanza con un renglón en `LIQUIDOS`; usa `alcance` + 2 números de bloque, uno por cada nivel, y así se guarda solo con la partida.

- `motor/liquidos.ts` son las reglas, sin dibujo: `Corriente` hace correr, `inmerso` dice cuánto moja a algo, `empuje` hacia dónde lo lleva y `regado` si una planta tiene agua a menos de 4 bloques.
- Lo que puede caer, cae; si no, va hacia el desnivel más cercano (hasta `OLFATO` bloques) o se desparrama perdiendo alto. Sólo se revisan las celdas con algo cambiado cerca, así que lo quieto no gasta.
- Un líquido no es `solido` ni `cubo`, y `rayo` lo pasa de largo salvo que se lo pidan. No arrastra plantas ni muebles: los rodea.
- `render/liquidos.ts` lo dibuja aparte del terreno, para no rehacer los cubos cada vez que corre.
- **Canales** (`motor/canales.ts`): el agua que llevan no es un bloque ni se guarda. `Canales` la calcula en `mundo.cauces` según a qué está unido cada uno, hasta `LARGO` bloques desde donde entra. Entra por el costado desde una fuente o una cascada, o cae de arriba; la que corre por el piso no entra.
- **Pozos y bombas** (`paquetes/liquidos/bombas.ts`, sin dibujo): un pozo tiene agua con `HONDO` bloques de suelo debajo. Una bomba baja por sus caños (`pie`) y busca de dónde sacar (`toma`): un pozo o agua quieta, nunca un canal, para que no se alimente a sí misma.
- Para que otro bloque llene canales, sumalo a `mundo.surtidores` y avisá en `mundo.alterados`. No se guarda: se calcula al abrir la partida, antes de que se llenen los canales.
- **Máquinas de agua** (`paquetes/molienda`): la lavadora y el molino harinero andan pegados a un canal que corra, a su altura o a ras del suelo (`corriente`, en `obra.ts`). Para sumar un trabajo alcanza con un renglón en `FAENAS`. Lo lavado se funde en el horno de las máquinas, si ese paquete está.
- La harina tiene platos propios en `cocina/platos.ts` y, donde no hay uno, cuenta como trigo. `muelles/cinta.ts` tiene `enchufar` y `aLaCinta`, para unir cualquier bloque a tolvas y cintas.
- Para que otro bloque lleve agua, dale `canal: { abre: true }`. Con `compuerta` va sólo derecho, y con `abre: false` corta el paso. `regado` y las ruedas ya cuentan los canales.
- Un canal con una sola unión se vuelca por la punta. Al ponerlo baja a ras del suelo si toca una laguna, si sigue a otro enterrado o si quien juega está agachado (`enterrar`, en `paquetes/liquidos/canales.ts`).
- `lagunas.ts` los reparte al generar. En partidas de antes, `respetar` saca los que quedan cerca de algo que cambió quien juega.
- Para un cultivo que necesite agua, usá `regado(mundo, pos)`. La huerta ya crece el doble con riego (`CON_RIEGO`, en `jardin/cultivo.ts`).

## Cocina

`paquetes/cocina`: cada hogar a leña tiene una sartén. Clic derecho con un ingrediente lo agrega, y el cartel dice qué plato saldría. `platos.ts` es la tabla de ingredientes, platos y efectos; `fogon.ts`, la cocción, sin dibujo. Para sumar un plato, agregá un renglón en `PLATOS` y su forma en `COMIDAS` (`modelos.ts`). A cada plato se llega agregando de a una cosa, así que los pasos del medio también tienen que ser platos.

- Los efectos multiplican `brio`, `planeo` y `aguante` del jugador, y se ven como contadores mientras duran: un contador con el valor vacío no se muestra.
- La tortilla, la compota y el guiso también se arman en la tabla, pero al fuego llevan menos cosas.

## Corral

`paquetes/corral`: cercas, animales propios y colmenas. `cria.ts` son las reglas y los tiempos, sin dibujo; `cercas.ts`, cómo se unen. Un animal silvestre que come de la mano pasa de `fauna` a `corral` (por `fauna/adopcion.ts`) y desde ahí se guarda con la partida. Hay un tope por tipo porque cada uno se dibuja aparte.

- `cerca`, en un bloque con `choca`, hace que los que caminan no lo trepen. Quien juega sí puede saltarlo.
- `variante` elige una de varias formas del mismo bloque según lo que tenga al lado, sin gastar números de bloque.
- Las colmenas aceleran las plantas cercanas por medio de `polen` (`jardin/cultivo.ts`).

## Los confines

`paquetes/confines`: la vuelta de más afuera de cada archipiélago, con ocho tierras enormes, unas cincuenta islas y cuatro biomas que no salen en otro lado: sabana, selva, cañón y palmares.

- `islas.ts` reparte las tierras y sus biomas y pinta las franjas del cañón; `plantas.ts` pone árboles y plantas; `maravillas.ts` levanta las ocho maravillas, una por tierra.
- Una maravilla es una entrada de `MARAVILLAS` con su función, que dibuja con un `Pincel` en coordenadas propias. `buscar` elige el lugar más parejo de la tierra y `despejar` lo prepara. Si guarda un cofre, tiene que poder salirse caminando: lo controla `tests/confines.test.ts`.
- Llegar a cada una da 25 monedas y experiencia; verlas todas en un archipiélago, 150 monedas más, y un corazón la primera vez.
- Las partidas de antes los encuentran sin perder nada: a los pocos segundos de entrar, un aviso cuenta que aparecieron.
- Sin esta carpeta, el mundo termina en el anillo.

## Mapa, brújula y cuaderno

`paquetes/mapa`. `bitacora.ts` es lo que ya se conoce (zonas, lugares, marcas y páginas), sin dibujo; `terreno.ts` pinta el mundo desde arriba, `pantalla.ts` es la ventana y `brujula.ts`, la tira de arriba. Sin esta carpeta el juego anda igual, sin mapa.

- Para mostrar algo en el mapa, el paquete dueño registra `r.lugar({ id, lista: (juego) => [...] })`. Con `cerca` hay que acercarse a esos metros para encontrarlo; con `propio` se ve siempre; sin ninguno, alcanza con explorar la zona. El `id` de cada lugar tiene que ser siempre el mismo.
- El mapa separa lo importante de lo menor. Lo importante sale en la vista principal y en el buscador; lo menor (cuevas, ruinas, animales, gente, comercios y refugios), en la vista de detalles, por grupos. Lo decide `importancia.ts` según el `signo` y si es `propio`; un paquete lo puede fijar con `importante`. Quien juega puede fijar uno menor en la vista principal.
- Las marcas de quien juega se ponen con doble clic o clic derecho, y llevan nombre, color y uno de los `DIBUJOS` de `bitacora.ts`.
- Los dibujos que se pueden usar en `signo` están en `signos.ts`.
- Para sumar una página al cuaderno, `r.ficha({ … })`. Con `objeto` se anota al tenerlo. Con `figura`, al verla de cerca: el `id` tiene que ser el `name` del objeto que se agrega a `render.objetos`. Los biomas se anotan solos.

## Gráficos

- `render/texturas.ts` genera al arrancar todas las texturas con su relieve; no hay imágenes. Un bloque elige la suya con `textura: 'roca'` o `textura: ['anillos', 'corteza']` (arriba y costados), y su color la tiñe.
- `follaje: 'hierba'` hace crecer pasto encima del bloque; `follaje: 'hojas'` le pone ramas alrededor.
- Para criaturas y objetos usá `materialModelo({ … })` de `render/materiales.ts`: reciben sombras, lámparas y grano como todo lo demás.
- `render/ambiente.ts` tiene la luz de cada hora y `CALIDADES`, en `render/render.ts`, los tres niveles del menú: el medio tiene la misma resolución y el mismo pasto que el alto, con sombras más simples y sin suavizar los bordes. La resolución interna baja sola si el juego va lento.
- **Rendimiento.** Más allá de 26 metros, `render/lejos.ts` dibuja cada figura agregada a `render.objetos` (gente, animales, carros) como una sola pieza que se sigue moviendo, y saltea lo que no ocupa ni un punto de la pantalla; un paquete no tiene que hacer nada para aprovecharlo. `render/ritmo.ts` baja la resolución interna sólo si con eso se gana velocidad, y tiene el tope de 30 cuadros por segundo y el ritmo lento de los menús.
- **El terreno lejano.** `render/regiones.ts` dibuja lo cercano por trozos y lo que está a más de 72 metros por regiones de 4×4 trozos: une las caras iguales y saca lo enterrado. Sólo se arman los trozos que se llegan a ver. `render/sueltos.ts` usa una versión con menos caras de los objetos lejanos y no dibuja los de las cuevas lejanas.
- **La carga.** Las celdas de una columna van seguidas en memoria (`m.indice(x, y, z)` + 1 es la de arriba). `motor/copia.ts` guarda en el navegador el mundo recién hecho, y al reabrir la partida se levanta esa copia; si falta o es de otra versión del juego, se hace de nuevo desde la semilla y sale igual. Un dato con funciones no se puede guardar: la etapa que lo hace tiene que llevar `viva: true` y ser instantánea. `motor/taller.ts` prepara de fondo, en otro hilo, el próximo mundo nuevo.

## Habitantes y misiones

Los personajes y sus misiones son una tabla en `paquetes/habitantes/personajes.ts`. Cómo se ve cada persona está en `persona.ts`: colores en la tabla, y la ropa en `PINTAS`. Una misión pide traer cosas, vencer murciélagos, encender faros o lograr una hazaña (lo que un sistema avisa con `juego.eventos.emitir('hazana', { id })`), y da objetos, un corazón o el manto. Si falta el paquete del que depende (un bioma, el jardín), esa misión o ese personaje no aparece.

Para tu propio personaje u objeto que responda al clic derecho, agregalo a `juego.interactuables` y abrí la charla con `juego.hablar({ … })`.

## Pueblo

`paquetes/pueblo`: se planta un estandarte y las casas que haya cerca (`ALCANCE` y `ALTURA`, en `registro.ts`) pasan a ser del pueblo. La primera es de quien juega; cada cama libre en las demás trae a alguien.

- `casas.ts` recorre el aire desde una cama y dice qué falta: paredes o techo, puerta, piso o luz. La puerta es lo que separa adentro de afuera, así que un hueco sin puerta deja la casa abierta.
- `poblador.ts` es la rutina sin dibujo (pasear de día, dormir de noche) y `caminos.ts` busca por dónde ir. Si no hay camino a la cama, aparece en ella cuando nadie lo ve.
- `gente.ts` tiene nombres, oficios, lo que trae cada quien y lo que dice. El aspecto sale de una semilla y usa la figura de `paquetes/habitantes/persona.ts`.
- `registro.ts` tiene las categorías (campamento, caserío, aldea, pueblo, villa) con sus premios, que se dan una sola vez, y `PACIENCIA`: cuánto espera alguien sin casa antes de irse.
- No cambia las islas: funciona en partidas empezadas.
- `pueblo.ts` es un pueblo en marcha (gente, casas, trabajo) e `index.ts` sólo registra los bloques y une todo. Lo compartido, como tu cama y las rutas, está en `DatosReino`, en `reino.ts`, con las reglas para fundar (`SEPARACION`, `PARA_FUNDAR`), los rangos y la lectura de partidas viejas. Cada lugar es del estandarte más cercano.
- `rutas.ts` son los barcos de carga sin dibujo: cuánto llevan, cuándo salen y por dónde vuelan. `flota.ts` los dibuja con el modelo del barco, lleva a quien viaja y arma las charlas del muelle.
- `PROPIOS`, en `economia.ts`, es lo que da de más cada bioma. Es la razón para fundar en islas distintas, y los pedidos piden a veces cosas que sólo hace otro pueblo.
- `vida.ts` son las reglas de lo personal, sin dibujo: puntos de amistad, qué le gusta a cada quien, cuánto tarda en crecer una cría y los títulos (`TITULOS`; para sumar uno alcanza con agregarlo ahí). `familia.ts` arma las charlas, la propuesta, la fiesta y el diario. La familia usa las camas de tu casa: `juntar` la trae y `reserva` evita que un vecino nuevo ocupe la cama que espera.
- `economia.ts` son las reglas del trabajo, sin dibujo ni diálogos: qué hace cada oficio y qué gasta (`LABORES`), cuánto alimenta cada comida (`COMIDA`), cuánto paga el mercado (`PRECIOS`), los pedidos y lo que trae el mercader (`SURTIDO`). Para sumar un producto alcanza con un renglón. Hay pruebas que cuidan que comprar para revender no dé ganancia.
- `tratos.ts` son las charlas del almacén, el mercado y las mejoras. Todos los almacenes comparten el contenido: cada uno suma lugar, y romperlo no pierde nada.
- Se trabaja entre `ENTRA` y `SALE`, sólo si hay almacén y un puesto por persona. Cada mañana comen del almacén; si no alcanza, ese día rinden la mitad y nada más.
- `giro`, en un bloque con `modelo`, decide hacia dónde mira. Sin eso, cada uno sale girado al azar.

### Vida entre vecinos

Se hacen amigos, se pelean, se amigan y se casan entre ellos; se acuerdan de lo que hiciste, y piden cosas por lo que les pasa.

- `lazos.ts` son las reglas sin dibujo: cuánto se quiere cada par, qué pasa cada mañana, qué recuerda cada quien y los pedidos que nacen de eso.
- `convivencia.ts` lo lleva al juego: avisos, charlas, entregas y bodas. Se guarda en `lazos`, dentro de `DatosReino`; una partida vieja empieza sin historia previa.

## El reino

`paquetes/herreria` y `paquetes/reino`: armas forjadas, rangos, torneos y un castillo propio.

- `herreria/reglas.ts` tiene las piezas, las tres calidades y los martillazos. El peso de un arma es `cadencia` en su `Herramienta` (segundos entre golpes); `galope` es el daño de más a caballo.
- `reino/reglas.ts` son los números sin dibujo: lo que pide cada rango (`pruebas`), los rivales, los premios y la nota del castillo (`puntuar`).
- `castillo.ts` mira lo construido alrededor del trono. Usa `mundo.cambios`, así que lo que ya estaba en la isla no suma.
- `torneo.ts` son las tres disciplinas, sin dibujo. Ninguna usa `j.herir`: nadie pierde vida. La justa es una `Montura` que lleva a quien juega por una pasarela dibujada, sin bloques; `vuelta` guarda de dónde salió, por si se cierra el juego en el medio.
- `escena.ts` dibuja los torneos y `caballo.ts`, el caballo, que se maneja como el ciervo (`Ciervo` con otro `Porte`).

## El feudo

`paquetes/feudo`: la gente que vive alrededor del castillo propio. Empieza con el rango de señor y se maneja desde el trono.

- `reglas.ts` son los números sin dibujo: `amanecer` pasa un día (se come, se cobra, cambia el ánimo, alguien puede irse). Nadie se va sin una mañana de aviso, y se va de a uno.
- `pleitos.ts` son los casos. Lo que dice cada parte es fijo; lo que vio el testigo cambia según `razon`. Para sumar uno alcanza con otro renglón.
- `lugares.ts` busca jergones y lugares de trabajo entre `mundo.sueltos`. Las casas se reconocen igual que las del pueblo, pero con `feudo:jergon`: un vecino del pueblo no ocupa un jergón, ni al revés.
- `escena.ts` mueve a la gente mientras se la ve. El trabajo se cuenta aunque no se la vea; las cosechas salen de las plantas de verdad.
- Con el trono habla por `juego.datos`: `reinoDe(j)` da el trono y el nivel del castillo, y `feudoDe(j)` suma sus opciones y su caja.

## Los asedios

`paquetes/asedio`: la hueste del Barón Cardo contra el castillo propio. Hace falta ser señor y tener por lo menos un fortín.

- `reglas.ts` tiene el calendario, las oleadas, los premios y lo que se llevan. No toca el mundo.
- `terreno.ts` mira el castillo desde afuera: dónde baja la hueste, dónde entra una escalera, dónde pega el ariete y qué bloques se pueden romper. Sólo se rompen bloques puestos por quien juega, macizos y lejos del salón; nunca algo que guarda cosas.
- `batalla.ts` lleva la pelea; `tropa.ts` mueve a la gente y `maquinas.ts` a las escaleras, el ariete y la catapulta. Cada bloque roto queda en `roturas`, que se guarda con la partida, y después `index.ts` los repone de a uno.
- `puente.ts` es el puente levadizo. El eje es el único bloque que se pone: los tablones y la hoja levantada salen de él y no dejan nada al romperse.
- `asedioDe(j)` avisa cuándo hay pelea. Mientras tanto el feudo guarda a la gente y el reino no vuelve a medir el castillo.

## La corte

`paquetes/corte`: banquetes en el salón del trono. Se piden desde el trono y pasan al otro día, a la tarde.

- `gente.ts` son los diez invitados: gustos, tema, humor, rival y señas. Para sumar uno alcanza con otro renglón; las pruebas revisan que las intrigas sigan teniendo una sola solución con cualquier mesa.
- `intrigas.ts` arma la deducción: cada persona dice una seña verdadera de quien lo hizo, y sólo miente quien lo hizo.
- `reglas.ts` tiene los puntos (comida 40, música y risas 20, charla 15, intriga 15, salón 10), el trato con cada quien y el prestigio, que abre invitados nuevos.
- `cena.ts` lleva la noche; `escena.ts` mueve y sienta a la gente; `trajes.ts` es la ropa y los dos bloques.
- `corteDe(j)` avisa cuándo hay cena y quiénes son amistades. Lo usan el trono y los asedios.
- La cena no se guarda por la mitad: si se cierra el juego, vuelve a empezar al abrirlo, y lo servido vuelve al inventario.

## Las caravanas

`paquetes/caravanas`: carros con dos ciervos que van de pueblo en pueblo por arriba de la bruma. Hay hasta dos a la vez.

- `reglas.ts` tiene los tiempos, los precios de la escolta, lo que se pone en la carga y el botín. No toca el mundo.
- `camino.ts` busca dónde entra una caravana (3 por 7, parejo y a cielo abierto), arma el viaje por arriba de lo que haya y elige dónde descansar.
- Dónde está cada una sale de la fase y los segundos que lleva: de lejos no se dibuja nada, y al acercarse aparece en su lugar. `carreta.ts` es lo que se ve.
- `pelea.ts` son quienes atacan en el viaje y la custodia en un asalto. Nadie sale lastimado.
- Si se cierra el juego en plena escolta, la caravana sigue sola y no se pierde ni se cobra nada.

## Los bandos

`paquetes/bandos`: la Corona, los Candiles (los magos) y la Bandada (la gente de Pía Urraca) se acuerdan de lo que hace quien juega. Cruza cosas que ya estaban: tiendas, trabajos, guardia, magia, reino y gran golpe.

- `reglas.ts` son los números sin dibujo. Cada bando tiene de −100 a 100 puntos y seis niveles, de −2 a 3. `HECHOS` dice qué le importa a cada uno, y `memoria` guarda hasta seis recuerdos por bando. El enojo se pasa un punto por día; lo bueno no se olvida.
- Para sumar algo que les importe: un renglón en `HECHOS` y `bandosDe(j)?.hecho('...')`. Lo que ya emite `fama`, `hazana`, `logro` o `jefe:vencido` se escucha en `index.ts`.
- Qué cambia: `precioDe(j, n, bando)` cobra según de quién es la tienda (ropa y muebles, la Corona; vehículos y ofertas del mercado, la Bandada). Los trabajos pagan más o menos, la guardia perdona o reconoce, los hechizos gastan distinto y la caja de Grajo se cuida menos.
- `favores.ts`: uno por bando y por día. En un recado, lo que se lleva se le puede dar a otro bando: quien lo pidió pierde 25 puntos de confianza.
- `persigue.ts`: con un bando muy enojado, en las ciudades sale a buscarte un ratero o un candil con un hechizo de hipo, y la guardia si es la Corona. Nadie saca vida. El ratero se lleva el 10 % de las monedas, 15 como mucho, y las devuelve si lo alcanzan.
- Las charlas se suman a las del heraldo y de Pía con `bandosDe(j)?.charla(...)`. Celsa Candil habla por los magos, en la plaza. En modo creativo los bandos no cuentan.

## Compañeros

`paquetes/companeros`: quien te tiene dos corazones (`CONFIA`) puede viajar con vos, hasta tres a la vez. Explora, construye o pelea, y se le puede pedir que siga, que espere o que vuelva.

- `rol.ts` son las reglas sin dibujo: los tres roles, el cansancio de quien pelea (`GOLPES`, `DESCANSO`) y quién cambia de archipiélago con vos.
- `caminante.ts` es cómo te siguen. Si no hay camino, reaparecen cerca: no se pierden ni caen a la bruma. En el barco van sentados.
- `obras.ts` calcula puentes y refugios. Se hacen con tus materiales.
- Quien pelea sólo ataca lo que tenga `hostil` en su `Golpeable`. Para que cuente una criatura nueva, alcanza con ponérselo.

## Islas con historia

`paquetes/leyendas`: tres lugares únicos en las islas de afuera, cada uno con un personaje y una historia por capítulos: Villa Candil (un pueblo vacío para restaurar), el Mercado del Aire (balsas colgadas de globos, con cosas raras que cambian cada día) y el Jardín de las Gigantes. Cada capítulo se ve construido en el lugar.

- `historias.ts` es la tabla: quién habla, qué dice, qué pide y qué da cada capítulo, y lo que vende el mercado (`RAREZAS`, en monedas). Una prueba cuida que comprar ahí para revender no dé ganancia.
- `historia.ts` son las reglas sin dibujo: el capítulo que sigue, cuándo se puede entregar y la mercadería de cada día.
- `trazado.ts` elige el lugar y calcula cada obra. Usa una isla grande libre; si las cuevas y lagunas no dejan sitio, arma un islote propio. Es la última etapa del mundo y no toca agua, ruinas, cuevas ni pueblos.
- Un capítulo nuevo necesita su renglón en `historias.ts` y su `l.capitulo(…)` en `trazado.ts`, siempre al final.
- En una partida empezada, el lugar no aparece si ahí ya hay algo construido (`pisado`, `quitar`).

## Pueblos vecinos

`paquetes/vecindad`: hasta cuatro pueblos de otra gente en las islas grandes del borde y otros cuatro en el anillo, con amistad, trueques, encargos y rutas de barco.

- `gentes.ts` es la tabla de cada tierra: nombres, lo que ofrecen (`da`), lo que buscan (`quiere`; el primero es su regalo preferido), lo que sólo se hace ahí (`arte`) y lo que dicen. Todo lo que se nombre necesita precio en `pueblo/economia.ts`, y nada puede estar en las dos listas.
- `trato.ts` son las reglas sin dibujo: puntos de amistad, cuánto rinde un trueque y qué se abre con cada corazón (`VENDE_ARTE`, `ABRE_RUTA`, `MANDA_DOBLE`). `RINDE` queda siempre debajo de lo que recarga el mercader, para que comprar y cambiar no dé ganancia; una prueba lo cuida.
- `trazado.ts` empareja el terreno y construye. Es la última etapa del mundo y esquiva ruinas, cuevas y corrientes, así las partidas empezadas no notan otro cambio. Donde alguien ya construyó, el pueblo no aparece (`pisado`, `quitar`).
- Sus camas, puertas y puestos son bloques propios, para que un estandarte cercano no los cuente como tuyos.
- `vecino.ts` es un pueblo en marcha. Para los barcos es una escala más (`Escala`, en `pueblo/puente.ts`), y usa otra `Flota` con las mismas reglas. `Puente` es lo que el pueblo comparte: el arca, los muelles y dónde no se puede fundar.

## Ciudades

Hay seis culturas hechas: todas las tierras con pueblos o con ciudad propia tienen la suya.

### Estilos para los pueblos propios

`paquetes/estilos`: un pueblo de quien juega puede vivir como una de las seis ciudades. Se aprende con dos corazones de amistad o al terminar la historia de esa ciudad, y se elige en el estandarte. Cambia la ropa y los dichos de la gente (`estilo`, en `pueblo/puente.ts`) y deja encargar edificios. El plano muestra la silueta antes de pagar; `obra.ts` la prueba contra el terreno y no deja pisar nada que haya puesto quien juega. Después el edificio se levanta de a poco, y sigue donde estaba al volver a cargar. Los precios, los edificios y las frases están en `estilos/catalogo.ts`.

Los pueblos de **Escarcha** son ciudades amuralladas: un gran salón, taberna, herrería, Casa de la Memoria, torre con campana, telar y casas de techo empinado alrededor de un fuego que no se apaga. Viven ahí hasta 15 personas, cada una con nombre, oficio y ropa propia: de día trabajan, al caer el sol van a la taberna y de noche duermen, menos la guardia. En la más grande hay una historia para resolver, que empieza hablando con quien cuida el fuego.

Los del **bosque** viven en las copas: casas redondas con techo en punta, a dos alturas, unidas por puentes de soga alrededor del Abuelo, un árbol hueco y gigante que se seca. Se sube por la escalera de adentro del tronco. En la ciudad más grande hay otra historia, que termina de dos maneras y cambia el árbol; empieza con quien lo cuida.

Los de los **hongos** viven adentro de setas de colores, alrededor de una gigante y hueca. Por ahí se baja a la otra mitad de la ciudad: una sala con galerías y cuartos cavados, donde se escucha algo que late. La historia empieza con quien escucha, en la plaza, y termina de dos maneras.

Los de **prisma** viven en una ciudad blanca y escalonada, con una cascada en el frente, casas de cúpula y un observatorio en la terraza de arriba. Adentro hay talleres, una escuela y una sala de espejos. Ahí todos dicen que avisaron que la bruma iba a subir y que nadie les creyó; la historia empieza preguntando a quién le avisaron, al lado del reloj de sol, y termina de dos maneras.

Los del **volcán** viven alrededor de un cono hueco con la Gran Fragua adentro y un lago de lava arriba, al que se sube por una escalera que rodea la ladera. Las casas son de ladrillo negro con techos de cobre. Ahí se hicieron las máquinas de los cinco faros, y todos repiten que ellos sólo hacen las piezas; la historia empieza preguntando quién hizo los faros, al lado del yunque de la plaza, y termina de dos maneras. Las tierras de volcanes empiezan a dos archipiélagos de casa, y no hay ciudad en todos.

Los de los **cerezos** viven alrededor de un jardín con canales y puentes rojos, en pabellones de papel con techos azules de puntas levantadas. Al fondo está la Casa de los Nombres, de tres pisos, donde anotan a todos los que se llevó la bruma. Cada noche les sobra un farol, y la historia empieza preguntando de quién es, al lado del farol grande de la plaza: hay que soltar un farol en el agua y girar los timones hasta que llegue a la casa. Termina de dos maneras. El valle de los cerezos empieza en los archipiélagos vecinos al de casa.

**La víspera** une a las seis. Cada ciudad que termina su historia da un pedazo de la misma carta, y la primera da además una mesa redonda para poner en casa. Con los seis pedazos en orden se sabe quién llegó la noche antes de la bruma. Después las seis mandan a alguien a la mesa: hay tres reclamos viejos, y según lo que se ponga sobre la mesa quedan en paz o se le da la razón a una sola. Eso decide qué ciudades mandan algo cada día. Con los cinco faros prendidos, de noche, se elige qué pasa con la bruma: si vuelve a dormir no hay más mareas, y si viene de visita ya no lastima. Los textos están en `ciudades/vispera/textos.ts`.

- La ciudad se acomoda a la isla: si no entra, queda el pueblo de siempre. En una partida empezada aparece sólo si no se construyó en ese lugar, y se conservan la amistad y los tratos.
- `paquetes/ciudades/tipos.ts` define una `Cultura`: roles, nombres, ropa y cómo se funda. `trazado.ts` funda las que son una `Amurallada` (paleta, planos, plaza, avenidas, muralla); `bosque/trazado.ts` la que va en los árboles, que primero arma todo en papel y recién después construye. `hongos/trazado.ts` hace la que tiene dos pisos, y antes de darla por buena la recorre a pie: si no se llega a algún lugar, deshace y prueba con otro plan. `asentar.ts` parte de una planta fija y busca metro a metro dónde entra: la usan `prisma/trazado.ts`, con el escalonado, y `volcan/trazado.ts`, con el cono; `prisma/rayo.ts` sigue la luz de espejo en espejo, y `volcan/tren.ts` hace encajar los engranajes. `vida.ts` mueve a la gente de cualquiera. Para sumar otra alcanza con una carpeta y un renglón en `CULTURAS`. Si en esas islas no hay pueblos, `sitios(ctx)` dice dónde fundar la ciudad, y su gente va en `GENTES` con `aparte`.
- `ajeno(ctx)` dice qué hicieron otros (ruinas, cuevas, faros...) y hasta qué altura no se puede tapar. Lo que se abre jugando va en `cierran`, en `index.ts`, para que no se arregle solo.
- La etapa `ciudades` va última y guarda en `antes` lo que había, así se puede volver atrás. Por eso `origen` es la plaza del pueblo original: con `claveDe` se lo reconoce en lo guardado.

## Propiedades

En las ciudades se compran casas y negocios con monedas, en el cartel que cuelga al lado de la puerta. Quien ya tenga amistad con esa ciudad puede comprar: 1 corazón para una casa, 2 para un negocio.

- **Casa**: se duerme y se reaparece ahí, y lo que se cambia adentro queda. También se puede alquilar. Quien vivía en ella pasa las noches en la taberna, y vuelve si se vende o se alquila.
- **Negocio**: cada mañana suma monedas a su caja, que tiene tope: hay que pasar a buscarlas. Si se le lleva lo que consume rinde el doble, y se amplía hasta el nivel 3.
- **Empleados**: entra uno por cada nivel del negocio. Ventas vende más, compras consigue lo que hace falta y gerencia resuelve los problemas de un día para el otro, duplica la caja y permite retirarla desde cualquier negocio propio. Cobran cada mañana de la caja, aprenden con los días y son gente de esa ciudad: se los ve trabajando y se les puede hablar. Si la caja no alcanza tres días seguidos, el último en entrar se va.
- **Problemas**: cada tanto hay ratones, un ladrón, un cliente enojado o algo roto, y el negocio gana la mitad hasta que se resuelve: en persona (da monedas y fama), pagando o con gerencia. Nunca más de uno nuevo por día ni dos a la vez, y con tres días tranquilos en el medio. Un pedido grande no frena nada: es una oportunidad que dura tres días. En modo creativo no aparecen.
- **Cuánto rinden**: `SE_PAGA` dice en cuántos días se paga solo un alquiler (26) y un negocio surtido (20). A pleno, con ampliaciones y sueldos, un negocio tarda unos 23. `tests/economia.test.ts` cuida ese equilibrio: si se tocan precios o pagas, correrla.
- Al vender vuelve el 70 % de lo que se puso. Una casa no se vende ni se alquila con cosas propias adentro.
- `paquetes/propiedades/catalogo.ts` dice qué edificios se venden, su precio y lo que consumen, por cultura y `id` de plano; `cuentas.ts` tiene las ganancias; `empleados.ts`, los puestos y sueldos; `problemas.ts`, lo que puede pasar y cada cuánto; `escena.ts`, lo que se ve cerca del negocio. Una ciudad nueva sólo necesita su lista en `TIPOS`. Los carteles no son bloques: funcionan en partidas empezadas sin tocar el mundo.

## Trabajos

En cada ciudad cuelga un tablero azul, al lado de la puerta de la taberna. Cada día trae trabajos nuevos, y cada oficio tiene su carrera de 5 niveles (a los 3, 8, 16 y 28 trabajos): subir trae un premio en monedas y trabajos más grandes y mejor pagos.

- **Repartos**: varios paquetes para puertas de la misma ciudad, contra reloj y en cualquier orden. Si sobra tiempo hay propina, hasta la mitad de la paga. Si se acaba, se cobra lo entregado. Cuando el reparto es de un negocio propio, la mitad de la paga entra además en su caja.
- **Pasajeros**: alguien que quiere ir a otra puerta de la ciudad o, desde el nivel 2, a otro pueblo. Se frena al lado para que suba y otra vez al llegar. Sirve cualquier vehículo con asiento (`pasajero` en `Montura`): bicicleta, moto, avioneta o barco. La paga es fija; la propina baja con los golpes y con la demora.
- **Recompensas**: un monstruo con nombre en una isla cercana. Aparece al acercarse; si uno se aleja o cae, sigue ahí. Se cobra en el tablero de cualquier ciudad.
- **Encargos de magia** (`trabajos/encargos.ts`): uno por día en cada ciudad, sólo para quien sabe alguno de los hechizos de `PEDIDOS`. Se hacen lanzándolo cerca de cada lugar marcado, sin reloj. La magia no fabrica monedas: paga la ciudad, como en cualquier trabajo.
- `paquetes/trabajos/reglas.ts` tiene pagas, tiempos, niveles y a quiénes se busca. El tiempo sale de medir el camino a pie entre las puertas. La carrera viaja entre archipiélagos; los trabajos en curso, no.

## Vehículos

En cada ciudad hay un cartel de venta de vehículos. Lo comprado va a la mochila, se apoya con clic derecho y a golpes se vuelve a guardar. También se pintan.

- **Bicicleta** (150) y **moto** (800): van por tierra, más rápido que corriendo, y suben solas escalones de un bloque.
- **Avioneta** (2600): despega en pocos metros y vuela más rápido que el barco, hacia donde se mira. Hay que posarla para bajarse.
- Ninguno se pierde: si cae de una isla o se hunde, vuelve a la mochila. Viajan con quien juega a otros archipiélagos.
- `paquetes/vehiculos/rodado.ts` tiene velocidades, precios y cómo se mueven, sin nada de dibujo; `dibujo.ts`, los modelos y colores.

## Ropa, mueblería y fama

Para gastar lo que se gana y que se note. En cada ciudad hay una tienda de ropa (cartel bordó) y una mueblería (cartel verde).

- **Ropa**: se prueba antes de pagar, en un retrato de quien juega, y se elige el color. No ocupa lugar en la mochila ni reemplaza a la armadura. Se ve en los brazos; alguna abriga o refresca. Piel, pelo y barba se cambian gratis en la pestaña "Tu cara". En casa, uno se cambia con un ropero o un espejo.
- **Mueblería**: piano, tocadiscos, ropero, espejo, reloj de pie, globo terráqueo, lámpara, araña de techo y busto. No tienen receta. Todos suman para la nota de la casa.
- **Fama**: 5 niveles (a los 30, 90, 200 y 400 puntos). Sube con trabajos, propiedades, vehículos, jefes, faros, la casa, la música y la ropa puesta; lo repetido tiene un tope por día. Cada nivel descuenta un 5 % en las tiendas (no en las propiedades), paga un 5 % más por los trabajos y ayuda a caer bien. La gente saluda al pasar, desde el nivel 2 pide autógrafos, y hay prendas y un busto que sólo se venden a gente conocida.
- `paquetes/ropa/prendas.ts` tiene la lista de prendas, precios y colores; `figura.ts` las dibuja. `paquetes/fama/reglas.ts`, los niveles. Otro paquete suma fama con el evento `fama` y pregunta con `famaDe(j)`.
- `propiedades/locales.ts` reparte las paredes entre las tiendas. Una nueva va al final de `TIENDAS`, para que las demás no se muden.

## La guardia y el gran golpe

Nadie pega ni lastima en ninguna de las dos cosas. En modo creativo la guardia no sale.

- **La guardia** (`paquetes/guardias`): de 1 a 3 estrellas. Salen a buscar a quien rompe tres cosas de una ciudad en un día (no cuentan la casa propia ni las cosechas) o asusta dos veces a la gente con un vehículo o con magia (`susto`). Son más rápidos que caminando y más lentos que corriendo. Si lo alcanzan, paga una multa (hasta 50 monedas, y nunca más del 20 % de lo que lleva) o barre la plaza; por una sola estrella puede convencerlos, y ayuda ser conocido. Cada 9 segundos sin que lo vean se va una estrella, antes si está agachado o fuera de la ciudad. Cambiarse de ropa donde no miran las borra todas.
- **El gran golpe** (`paquetes/golpe`): es optativo. Pía Urraca espera cerca de cada taberna y quiere devolver lo que Crispín Grajo no devuelve. Se mira el lugar desde sus lados, se consiguen ganzúas, se elige cómo entrar (en silencio, con uniforme o con cohetes) y se va de noche. Cada guardia tiene pintado en el piso lo que ve. La cerradura son tres trabas que se frenan a tiempo, y errar hace ruido. Paga 220 monedas, 40 más por cada golpe hecho hasta cinco, y un 40 % extra si nadie lo vio. Si la guardia lo alcanza o amanece se pierde la bolsa, pero no lo preparado. Hay que esperar tres días entre uno y otro.
- No construye nada: usa edificios que ya están, así que sirve en partidas empezadas. `golpe/reglas.ts` elige el edificio, la caja y las rondas (`armarSitio`) y tiene los pagos y la cerradura; `guardias/reglas.ts`, las multas y quién ve a quién. Otro paquete llama a la guardia con `guardiasDe(j)?.alerta(ciudad, estrellas, texto)`.

## La plaza

Cada ciudad tiene un día de mercado y una noche de fiesta por semana de siete días. Cada una va un día corrida de la anterior, así casi siempre hay algo en alguna. Lo de hoy en las ciudades conocidas sale en el cuaderno y en la brújula.

- **Mercado**: tres puestos hasta la tarde. Uno compra tres cosas que ahí faltan y las paga un 25 % más que un pueblo; otro vende comida; el tercero, cosas de la zona y un mueble con un 30 % menos. Lo que venden cuesta más de lo que paga cualquiera: revender no da ganancia.
- **Fiesta**: música, guirnaldas y, de noche, fuegos. Cada tierra le pone su nombre. En la ronda se enciende un aro por vez alrededor de la plaza; el tiempo sale del camino a pie, y ganarla da un premio por fiesta.
- **Comentarios**: la gente habla cinco días de lo que hizo quien juega (compras, trabajos, corridas de la guardia, faros, cuevas) y de lo que hay en la plaza. A veces se lo dicen, y a veces se los oye charlar. Del gran golpe hablan, pero nadie sabe quién fue. Nadie habla encima de otro aviso.
- `paquetes/plaza/reglas.ts` tiene los días, los puestos y la ronda; `charlas.ts`, todas las frases por tema; `escena.ts`, lo que se ve. No cambia ningún bloque: funciona en partidas empezadas. Para que se comente algo nuevo alcanza con sumar un tema y anotarlo en `index.ts`.

## Pareja, convivencia y familia

- **Noviazgo**: «¿Somos novios?» en la rueda, con 3 corazones y 40 de chispa o con 5 corazones. Sólo se le propone casamiento a quien ya es novio o novia, y esa persona no busca pareja en el pueblo. Las parejas de partidas anteriores siguen igual, y pueden festejar su casamiento.
- **Casamiento**: de día, en el estandarte, con los vecinos de invitados.
- **Convivencia**: la armonía va de 0 a 100. Cada gesto cuenta una vez por día y cada noche baja un poco; repartir las tareas de la casa la gasta más, a cambio de platos, cosecha, monedas o cuidado de los hijos. Con poca armonía hay roces, que se arreglan hablando. Nadie se va solo ni se pierde vida.
- **Hijos**: llegan como bebés o se adoptan. Crecen en siete días (dos de bebé), y lo que se les enseña decide su oficio y con qué nivel lo empiezan.
- `paquetes/hogar/reglas.ts` tiene los números; `encuentros.ts`, la mesa, el casamiento y el paseo; `frases.ts`, lo que dicen. Un gesto o una veta nueva se suma en `reglas.ts`.

## Misiones

`paquetes/misiones`: lo que piden los pueblos vecinos, a dónde llevan y qué se gana.

- `reglas.ts` no dibuja nada: elige el lugar (`BUSCAR`, uno por clase), lo que se paga, cuántas se llevan a la vez y los `RANGOS`. Una clase sin lugares posibles no se ofrece: `explorar` necesita `juego.datos.estructuras` y `cueva`, `juego.datos.cuevas`.
- Para sumar una clase: su nombre en `Clase` y `CLASES`, su búsqueda en `BUSCAR`, su paga en `EXTRA` y sus palabras en `textos.ts`. Si hay algo para juntar, también `COSA` y su modelo en `presentar`.
- Lo que está en curso se guarda con cada archipiélago; las hechas y el rango viajan con quien juega.
- Los puntos de unión son `vecindad/extension.ts` (opciones en la charla de un pueblo) y `mapa/diario.ts` (la solapa Misiones). Sin esta carpeta, ninguna de las dos aparece.

### Vida en las montañas

- En las tierras altas del anillo que llegan a ser montaña hay **cabras montesas**, un **nido de águila** cerca de la cumbre, **celestita** sobre la roca y, si la ladera da lugar, un **refugio** con fuego, catre y alacena, que sale en el mapa. No todas las tierras altas son montaña: algunas son sólo lomas.
- **Frío**: en lo alto refresca 2° por metro. Las reglas están en [Frío y calor](#frío-y-calor).
- **Con qué se combate**: la fogata, el farol cálido, un techo y la ropa de lana (gorro, abrigo y botas suman 85 %).
- **Vellón**: agachado, o con comida en la mano, clic derecho sobre una cabra montés. Con comida da el doble.
- **Águila**: si te acercás al nido de pie, chilla y se tira. Agachado no te ve. Las plumas vuelven a aparecer, y con una salen 16 flechas.
- **Piolet**: mantené el clic derecho contra una pared para treparla.
- **Catre**: se duerme sin fundar un pueblo, y queda como lugar donde reaparecés.
- Todo está en `src/paquetes/altura/`: `lugares.ts` (qué va dónde), `aguila.ts` (vuelo), `figuras.ts` y `modelos.ts`. La etapa corre última y sólo toca roca pelada; en una partida de antes, donde ya se construyó no aparece nada.

### El dragón

- Duerme en la **cumbre** más alta de cada archipiélago donde nadie haya construido. De pie te oye a 11 metros; agachado, casi no. El primer golpe, dormido, vale doble.
- **Sale a cazar** el cuarto día y después cada seis, siempre con luz: a la mañana avisa con humo. Bajo techo no alcanza a nadie, no se mete con las ciudades y no rompe nada de lo construido. Se va a los seis ataques, o antes si pierde un tercio de la vida; entonces deja dos escamas.
- **Pelea**: pasa tirando fuego (los círculos rojos avisan dónde), embiste y baja a descansar. En el piso muerde sólo al que tiene enfrente. El frío, de la lanza o de Helada, lo baja del aire.
- **Premio**: monedas, oro, pocos diamantes y escamas para un escudo y un peto. A los ocho días otro ocupa la cumbre, con más vida.
- **Huevo**: queda al vencerlo, o en la cumbre vacía si todavía no tenés dragón. A menos de 4 bloques de un hogar, una fogata o lava nace en 240 segundos, con vos cerca.
- **Cría**: sale verde, azul, violeta o dorada. Con tres pescados crece; entre uno y otro pasan 150 segundos. Clic derecho la deja quieta o la hace seguirte; al dragón grande, eso se le dice agachado.
- **Montarlo**: clic derecho de pie. Saltar levanta vuelo y sube, agacharse baja y desmonta, avanzar va hacia donde mirás. El clic izquierdo echa fuego, que sólo lastima a lo que ataca. Cruza a otros archipiélagos con vos.
- `mio.ts` es cómo vuela y sigue el propio, y `crianza.ts` el huevo, la comida, el fuego y lo que se guarda.
- Todo está en `src/paquetes/dragon/`: `dragon.ts` (cómo se mueve y ataca, sin dibujo), `reglas.ts` (días, vida y botín), `figura.ts` y `modelos.ts`. No toca la generación: usa las cumbres que deja `altura`, así que anda en partidas empezadas.

## Máquinas

Todo está en `paquetes/maquinas`, no toca la generación y anda en partidas empezadas. Son bloques comunes: hay uno por cada rumbo y estado, y `clases.ts` dice qué es cada uno.

- **Fuerza** (`fuerza.ts`): los molinos de viento y las ruedas de agua mueven lo que esté unido por ejes (en línea recta), engranajes (a los seis lados), cintas, elevadores y las mismas máquinas. Cada red anda a lo que da dividido lo que gasta (`GASTA`), hasta el 100 %. El molino necesita lugar libre adelante y rinde más con viento y en lo alto; la rueda cuenta el agua que corre o cae a sus costados, no la quieta.
- **Transporte y máquinas** (`taller.ts`): cintas y elevadores mueven los objetos del piso; la tolva baja cosas de a una y la caja guarda 400. Taladro, sierra, prensa y horno sacan lo hecho hacia adelante: a otra pieza o al piso. Si adelante no hay lugar, se traban sin perder nada. El horno que se carga a mano guarda lo hecho adentro hasta que lo saquen, salvo que adelante haya otra pieza que lo reciba. El taladro no gasta el suelo que tiene debajo.
- **Señales** (`senales.ts`): palanca, botón, placa de presión y sensores de luz, de paso y de caja prenden cables, lámparas y puertas, y frenan máquinas, tolvas y embragues. El inversor da señal adelante si atrás no hay, un paso después: con varios se arman relojes y condiciones.
- **Lo que hace cada máquina** está en `FAENAS` (`faenas.ts`): sumar algo es agregar un renglón. Las que nombran un bloque de un paquete que no está se ignoran.
- **Ventanas** (`ventana.ts`): la caja y las máquinas se abren arriba de la mochila con `Juego.abrirVentana`. El motor sólo conoce la interfaz `Ventana` (`motor/ventana.ts`): casillas, poner, sacar y barras. Las cantidades de `entra` y `sale` son lo que vale; `orden` sólo recuerda en qué casilla de la caja va cada cosa, y `fuego` es lo que espera para quemarse. Mientras una está abierta el mundo se detiene, menos las máquinas.
- Al romper una caja o una máquina, lo que tenía adentro queda en el piso. Cada archipiélago guarda las suyas, y sólo andan mientras estás ahí.

## El Hondo

El encuentro final, una ballena enredada en redes viejas, está en `paquetes/hondo`. `combate.ts` tiene las fases, los tiempos y la resistencia de los nudos, sin dibujo; `cuerpo.ts` es el modelo, y `ataques.ts` lo que cae. Si borrás la carpeta, los cinco faros siguen siendo el final del juego.

## Jardín

Cada planta es una entrada de `paquetes/jardin/plantas.ts`: colores, cuánto tarda, dónde aparece silvestre y qué hace su fruto. Tiene tres etapas, y cada una es un bloque con su `modelo`. Los tiempos de crecimiento están en `cultivo.ts`.

- Con `labrada`, la planta sólo va en tierra trabajada con la azada y sin agua casi no crece (`SIN_AGUA`). `aparece` dice en qué suelos sale su semilla al labrar; las primeras no dependen de la suerte (`SEGURAS`, en `labranza.ts`).
- `labranza.ts` son las reglas de la tierra: se moja con `regado` o con lluvia, y seca y vacía vuelve a ser suelo común después de `SE_PIERDE` segundos.
- Los conejos sueltos van a los cultivos por medio de `plaga` (`cultivo.ts`), que `fauna` consulta. No pasan las cercas.

## Granja

`paquetes/granja` suma animales grandes, invernaderos, riego y las máquinas del campo. No toca la generación: en una partida empezada los animales aparecen solos la primera vez.

- **Cruzas**: una planta con `cruza` en `jardin/plantas.ts` nace sola en un hueco de tierra labrada con riego, entre esas dos plantas maduras (`Cultivo.cruzar`).
- **Animales** (`reses.ts`, sin dibujo): vacas, ovejas y cabras. Las silvestres y las propias están en la misma lista, y `mia` las distingue. Una cría hereda color, tamaño y `rinde` (de 1 a 5), con algo de suerte. El último color de `COLORES` es raro y sólo sale por nacimiento. Bien comidas dan el doble de rápido.
- **Huerta** (`huerta.ts`, sin dibujo): `bajoVidrio` dice qué está en un lugar cerrado con techo de vidrio. El aspersor toma agua de al lado o de abajo, también de un canal. Los dos llegan a las plantas por `jardin/ambiente.ts`.
- **Con las máquinas** (`maquinas/extension.ts`): `oficios` son máquinas que actúan sobre lo que tienen alrededor (cosechadora, ordeñadora, esquiladora), y `enchufes`, bloques de otros paquetes que las cintas y las tolvas pueden cargar o vaciar (compostera, comedero).
- `claro`, en un bloque con `choca`, deja pasar la luz del cielo (`mundo.cielo`), pero para la lluvia sigue siendo techo (`mundo.techo`).

## Vida y combate

- `juego.herir(2, 'Te picó un cardo.')` saca vida (2 = un corazón). El texto se muestra si esa herida te derrota. `juego.curar(2)` la devuelve.
- Para que a una criatura se le pueda pegar, agregala a `juego.golpeables`. El ejemplo completo es `paquetes/jirones`.
- Los números de daño por caída y curación están en `motor/salud.ts`.
- Si borrás `paquetes/jirones`, las noches quedan tranquilas y el resto sigue igual.

## Crear un bioma

Lo más rápido es copiar una carpeta `bioma-…` y cambiarle el `id`, los colores y `decorar`. Las islas se reparten solas entre todos los biomas, y cada uno aparece al menos una vez mientras no haya más de 20. La isla central siempre es Bosque Paraguas.

Dentro de `decorar`, `lugar(ctx, isla, 4, 0.75)` busca un punto libre del suelo, y `ctx.mundo.poner(x, y, z, num)` pone un bloque.

## A tener en cuenta

- **No cambies el `id` de un bloque publicado**: las partidas guardan los bloques por ese nombre.
- El mundo se vuelve a generar desde la semilla y encima se aplican tus cambios. Si modificás el terreno o sumás un bioma, las partidas viejas van a ver el terreno nuevo. Probá esos cambios en un mundo nuevo.
- Tamaño del mundo: 1024 × 64 × 1024 en el Mundo Cosido; en las islas, 800 × 64 × 800 (los faros y los personajes, en los 160 × 160 del medio), hasta 1023 bloques distintos y 12 luces cercanas a la vez.

## Mochila y modelos

- `E`, `I` o `Tab` abren la mochila (`src/ui/interfaz.ts`): 27 casillas y las 9 de la barra. En cada una entran 64 iguales; las herramientas y lo que se pone van de a uno, cada uno con su desgaste. Los íconos son fotos del modelo real que saca `src/render/iconos.ts`.
- Las reglas están en `motor/inventario.ts`. Una casilla nunca queda con cero de algo. `sumar` completa montones y después usa la primera libre; lo que no entra cae a los pies. `lugar(num)` dice cuántos más entran, y del piso se levanta sólo eso.
- Al abrir una partida de cuando no había límite, lo que no entra queda en `espera` y pasa solo a la mochila a medida que hay lugar.
- Con la mochila abierta: clic levanta y deja, clic derecho levanta la mitad o deja uno, doble clic junta los iguales, Shift + clic pasa de la mochila a la barra (o se pone una pieza), `1`–`9` cambia lo apuntado con ese lugar y `Q` lo tira. Soltar fuera del panel también tira. *Ordenar* junta y acomoda las 27 y no toca la barra.
- `miniatura` en un bloque define su forma en la mano, en el piso y en la mochila. Hace falta sólo si no es un cubo ni una herramienta; sin ella, lo que tiene `modelo` se lleva tal cual es, en chico.
- `pieza()` suaviza sola los cantos de las cajas (`BoxGeometry`) que miden más de `FINA` en todos sus lados. Las más finas quedan como están, para no sumar triángulos que no se notan.
- `src/render/piezas.ts` tiene las formas para armar modelos: `torno`, `tubo`, `lamina` (hojas y plumas), `tallada` (piedra), `cristal`, `cordon` y `mango`.

## Crafteo y recetas

- La mochila tiene una tabla de 2 × 2 y la mesa de trabajo (`paquetes/mesa`, 4 tablas de madera) una de 3 × 3. Al cerrar, lo que quedó en la tabla vuelve a la mochila.
- El dibujo de cada receta está en `paquetes/mesa/formas.ts`, con una letra por material. Vale corrido o espejado. Si no hay dibujo, o no lleva lo mismo que pide la receta, vale en cualquier orden. `motor/crafteo.ts` busca cuál corresponde.
- Si dos recetas se tapan, `tests/crafteo.test.ts` dice cuáles son.
- El buscador (`src/ui/recetas.ts`) muestra cómo se hace cada cosa y para qué sirve, también en máquinas y al fuego. Clic muestra la receta y clic derecho los usos; `R` y `U` hacen lo mismo con lo que se apunta en la mochila. En creativo, el clic agarra y el clic derecho muestra la receta.

## Aspecto de las ventanas

- Los materiales están como variables al principio de `ui/estilo.css`: tablones con clavos (`--tablero`), madera hundida (`--fondo`), casillas de vidrio color bruma (`--hueco`, `--hundido`), botones (`--boton`) y luz de faro para lo principal o lo elegido (`--luz-faro`). Los estilos de los paquetes (`mapa.css`, `habilidades.css`) usan las mismas. No hay imágenes: la veta se dibuja sola.

## Cofres para guardar

- `paquetes/baules`: el cofre de madera guarda 27 montones por casilla. Dos pegados que miran para el mismo lado forman uno de 54; cada mitad conserva lo suyo, así que al romper una sale sólo eso. `cofre.ts` tiene las reglas, sin dibujo. Son aparte de los cofres de las ruinas (`paquetes/cofres`).
- Mientras la tapa se mueve, el bloque es la base sola (`baules:abierto-*`) y la tapa es un dibujo aparte. Las tolvas y las cintas lo cargan y lo vacían por `enchufes`.

## Pociones

- `paquetes/pociones`: la mesa mezcla de dos a tres cosas en frascos con agua. Sumar una poción es un renglón en `POCIONES` (`mezclas.ts`), con su pista para el cuaderno; las que nombran algo que no está no aparecen. `caldero.ts` tiene las reglas, sin dibujo.
- Las mezclas se descubren probando. Lo que ya se sabe y las que salieron turbias viajan con quien juega; lo que hay en cada mesa queda en su archipiélago. El diamante alarga el efecto, sólo en una mezcla conocida.
- Los efectos por un rato están en `Efectos` (`motor/dotes.ts`, `jugador.efectos`). Dos iguales no se acumulan.

## Magia

- `paquetes/magia`: la varita, el fulgor un hechizo por cada faro encendido y los que enseñan las ciudades. `reglas.ts` (sin dibujo) tiene la lista `HECHIZOS`, lo que cuestan, lo que hacen en cada grado, la recarga y la maestría; `vuelo.ts`, la chispa y a quién alcanza el empujón. Cada hechizo se hace en `HACER`, en `index.ts`: si devuelve `false`, no gasta.
- Los faros enseñan a quien se queda cerca, así que en una partida con faros ya encendidos alcanza con acercarse a uno. Lo aprendido no se pierde y viaja con quien juega.
- La varita común no se fabrica. Con la tecla de magia, al lado de un faro encendido, se consigue otra.
- La tecla llama a `juego.hechizar`. La magia no da monedas ni diamantes. Los únicos bloques que cambia son el hielo de los puentes, que se derrite, y las plantas que hace crecer.
- Las escuelas: un hechizo con `escuela` (`ciudad` y `corazones`) lo enseña cualquiera de esa ciudad, en la charla. Para sumar otra ciudad van su nombre en `ESCUELAS` y lo que dice en `LECCION`. Haber terminado la historia de la ciudad vale por todos los corazones.
- `puente.ts`: el hielo recuerda lo que había en cada celda (aire o agua quieta) y lo devuelve. Se guarda con el archipiélago, en el sistema `magia-hielo`, para que nunca quede para siempre.
- `bosque.ts`: qué plantas crecen y a quién agarran las raíces. Una planta responde una vez cada `CANSADA` segundos. Las raíces sólo agarran a los `Golpeable` con `atrapar`: los que caminan (`Andante.preso`), y sólo se duermen los que tienen `dormir`.
- `escuelas.ts`: qué se oye, hasta dónde llega el paso de luz, el escudo, qué se funde y a quién alcanza la bola de fuego. El escudo es `juego.amparo`: recibe el golpe después de la armadura, y no cuenta para lo que lastima siempre (caídas, lava, falta de aire). El farol va a lo que señala la brújula (`PuenteMapa.sigue`).
- La chispa usa los bloques de `PRENDE` como si se los tocara, y termina lo que se cocina en un hogar (`apurar`, en `cocina`).
- `mundo.ts`: lo que hace la gente al ver magia. Lo que dice de cada hechizo está en `DICEN`; el cariño suma una vez por día por persona. Una chispa o una bola de fuego cerca de alguien molesta, menos si hay un monstruo cerca o es un duelo.
- `duelo.ts`: los duelos amistosos, sin dibujo. Quien sale depende de los que ya se ganaron en esa ciudad (`FUERZAS`, `RIVALES`; se guardan en el sistema `magia-duelos`). El rival no está en `juego.golpeables`: sólo lo alcanzan los hechizos, que buscan en `vivos`. Nadie pierde vida, y no dan monedas.
- `legendarias.ts`: las cuatro varitas que hacen algo más mientras están en la mano (`poderDe`). La de lucero es la única con receta; `DE_JEFE` dice qué jefe suelta cada una de las otras, y se entrega con el evento `jefe:vencido`, también cuando el jefe vuelve. La del Círculo suma un grado, así que `por` sabe seguir después de III.
- `mago.ts` y `circulo.ts`: el jefe mago, sin dibujo, y lo que pasa en el Círculo de Piedras (la maravilla `piedras` de los confines). Se lo llama con Luz, de noche, con los cinco faros y `PIDE` hechizos de ciudades. Sólo lo lastiman los golpes con `magia: true`; el resto rebota. Haberle ganado viaja con quien juega.
- La Sexta Llama se prende en el Círculo, después de ganarle al mago y con las llaves de Serena encima, que no se gastan. Da el hechizo `llama` y `SEXTA` de fulgor una vez en la vida; la llama queda en ese archipiélago (sistema `magia-circulo`) y recarga como un faro.

## Poderes

`src/paquetes/poderes/`. Un rol activo por vez, con su traje: Hilandera, Coloso, Centella, Armazón, Baluarte e Imán. Cada uno se gana con una prueba corta que da quien manda en un dominio o, en las islas, la gente de un pueblo (`origen.ts`).

- `reglas.ts`: fichas de los roles, energía, niveles, prueba, máximo y lo que se guarda. Viaja con quien juega. Lee también lo guardado cuando había un solo rol.
- `rol.ts`: lo que cumple cada rol (`Poder`) y lo que puede pedir (`Ayuda`). Para sumar uno: su ficha, su origen, su traje y su clase.
- `hilandera.ts` y `hilo.ts`: el balanceo. `red.ts` y `dibujo-red.ts`: atar y la red gigante, que sigue el terreno; `Golpeable.zafa` limita cuánto dura atado alguien. `coloso.ts`: salto cargado, golpe contra el piso y furia. `centella.ts`: rayo en cadena, vuelo y tormenta. `armazon.ts`: haz, propulsores, placas y cohetes. `baluarte.ts`: escudo que rebota y vuelve, guardia de frente y embestida. `iman.ts`: esquirlas, tirón y remolino.
- `Juego.guardia` deja que el rol pare parte de un golpe (`Poder.guardia`), después de la armadura y del escudo de luz.
- `Jugador.suelto` dice si va colgado (`'hilo'`), vuela (`'vuelo'`) o viene de soltarse (`'aire'`), y `Jugador.poder` multiplica lo que pega, el daño que recibe y el de caer.
- `trajes.ts`: tapan la ropa por `ropaDe(j).traje`, sin tocar las prendas. `efectos.ts`, `dibujo.ts` y `objetos.ts`: aros, rayos, hilo, y lo que se tira o da vueltas.
- La acción `poder` (V) se toca o se mantiene; con agacharse, usa el máximo. En modo creativo se elige el rol en el menú y no gasta.
- Sólo alcanzan a lo `hostil`, y no rompen bloques.

## Vida de héroe

`src/paquetes/heroe/`. Lo que pasa por andar con un traje de `poderes`.

- `reglas.ts`: renombre (aparte de la fama), sospecha, a quiénes se les contó y lo que se guarda. Viaja con quien juega. `heroeDe(j).oculto` dice si va de traje y no se sabe quién es.
- `auxilios.ts`: los cuatro pedidos (`Auxilio`) y `armar`, que elige uno que el rol pueda resolver (`SUBE`: hasta qué techo llega cada uno). Para sumar otro: su clase, sus frases y su lugar en `armar`.
- `lugares.ts`: calles al aire libre y techos de una ciudad. Es caro, y se guarda por visita.
- El ladrón y los fuegos son `hostil` para que los poderes los alcancen; no se lastima a nadie.
- En secreto rinde más renombre; si se sabe, cada auxilio suma además fama, propina y puntos con la Corona.

## Villanos

`src/paquetes/villanos/`. Un rival por rol y una fuga en la que vuelven todos.

- `reglas.ts`: quiénes son (`RIVALES`, `NADIE`), cuándo retan, premios, tandas de la fuga (`PAREJAS`) y lo que se guarda.
- `formas.ts`: el cuerpo de cada rival y de cada traje aliado, por partes que se mueven solas (`Parte.mueve`) según el `Pulso`. Una `Forma` dice también cuánto mide, cuánto ocupa al caminar (menos de lo que mide: un gigante no se traba en los árboles) y a dónde hay que pegarle. `cuerpo.ts` la dibuja y la hace caminar. Nadie es el único con cuerpo de persona, estirado (`trajes.ts`).
- `pelea.ts`: `Villano` (mide, avisa, ataca y cada tanto se queda sin aire), `Aliado` (uno de los otros trajes) y `Pelea`, que los junta y reparte turnos: con equipo, sólo uno va por quien juega. Para sumar un ataque: su nombre en `Ataque`, su aviso en `AVISO` y lo que hace en `lanzar` o `seguir`.
- `peligros.ts`: lo que hay que esquivar (tiros, ondas y charcos). Todo se ve venir.
- No rompen bloques ni sacan nada al ganar.

## Museo

- `paquetes/museo`: las colecciones están en `colecciones.ts`. Hay un solo museo, que viaja, y todas las vitrinas lo muestran. Cada premio se da una vez, aunque después se saquen las piezas.
- Una `Ventana` puede tener botones o solapas (`botones`) y casillas que muestran la sombra de lo que falta (`pide`).

## Gran Faro

Una torre en ruinas, en una isla propia cerca de casa y marcada en el mapa. En la mesa con los planos, al lado de la puerta, se entregan los materiales de cada etapa; con lo último, la torre se levanta sola, capa por capa.

- Son seis etapas: cimientos (Bosque), torre (Prisma), mirador (Hongos), cristalera (Escarcha), techo y jardín (Cerezos) y la gran luz (Volcanes y una estrella caída). Las dos últimas piden viajar a otros archipiélagos.
- Cada etapa da monedas y experiencia; dos dan además un corazón. Algunas dejan ver más lejos. Al terminar gira la luz, y desde ella, la mesa o cualquier faro encendido se viaja entre faros.
- `paquetes/granfaro`: `etapas.ts` dice qué se pide y qué se gana, `plano.ts` los bloques de cada etapa y `trazado.ts` dónde va la isla. Se hace última y sólo en el aire. Hay lugares de repuesto: en una partida de antes, si quien juega ya construyó en el primero, la isla se muda a otro.
- Lo levantado se guarda como cualquier cambio del mundo. Si el juego se cierra a mitad de una etapa, se completa al volver a entrar.
- Lo que sobresale de una pared le quita la luz del cielo a toda la columna de abajo: por eso el balcón es de pasarela, que tiene `claro`.

## Mar Hondo

Una dimensión entera bajo el agua, una por archipiélago. Reemplaza al Mar Colgante, la isla de agua que flotaba cerca de casa.

- **Entrada**: un brocal de 12 piedras de marea (3 por lado, sin las esquinas) con agua adentro, que se vuelve remolino con la caracola. Se llega siempre a la cúpula de cristal del medio, que tiene aire y el remolino para volver. `remolino.ts` usa las reglas de `brasas/pozo.ts`.
- **Zonas**, por la altura del fondo: el arrecife (sin equipo), los bosques de algas (desde 30 m de hondo, aprieta) y la fosa (desde 43 m, casi a oscuras, con el barco grande y la anguila). Hay una ciudad hundida con un cuarto seco en lo alto del templo.
- **Aire**: las burbujas del fondo, las campanas de coral y la cúpula. El aire no se inunda porque sólo está abierto por abajo; si se rompe una pared, entra agua.
- El traje va en el lugar de la armadura: casco, tanque, cinturón con lámpara y aletas. `traje.ts` dice cuánto da cada pieza y cuánto aprieta la presión.
- `paquetes/mar`: `plano.ts` hace el mundo, `vida.ts` y `anguila.ts` mueven a los animales (los peces, tortugas y medusas se mudan cerca de quien nada) y `pecera.ts` a los peces de casa.
- `Mundo.anegado` es para un mundo lleno de agua: no anota en `liquidos` las celdas quietas de adentro, que son cientos de miles. `Mundo.mar` dice a qué altura está la superficie, y `turbia`, en la dimensión, cuánto oscurece cada metro.
- Un bloque con `enAgua` vive sumergido: su casillero cuenta como agua y al romperlo queda agua.
- **Partidas de antes**: `trazado.ts` saca lo que quedó suelto de la isla (agua, corales, cofres tocados) la primera vez que se abren. Lo que construyó quien juega queda, y nadie aparece en el aire.

## Teclas y volumen

- `src/motor/pantalla.ts` entra en pantalla completa al jugar y pide las teclas (`keyboard.lock`): es la única manera de que Ctrl+W no cierre la pestaña. Si se sale, el juego pausa. Donde el navegador no lo permite (Firefox y Safari), avisa una vez y pregunta antes de cerrar.
- `src/motor/teclas.ts` tiene la lista de acciones con su tecla de fábrica. Quien juega las cambia en Configuración; quedan en `nubaria-teclas`. Para sumar una acción, agregala a `ACCIONES` y consultala en `entrada.ts` con `hace('accion')`.
- En los textos de `index.html`, `<span data-t="tirar">` muestra la tecla elegida.
- El volumen general (`nubaria-volumen`) está en `src/motor/sonido.ts`. Todo sonido nuevo tiene que conectarse a `salida`, no a los parlantes.

## Modo creativo

Se activa desde el menú. Tiene su propia partida (`nubaria-creativo`), que empieza como copia de la normal, así que probar cosas no toca el progreso. `Juego.creativo` decide las reglas: `herir` no hace nada, `romper` es inmediato y no suelta objetos, `Inventario.llenar` da todo lo colocable y todo lo que aparece en recetas, y `Jugador.puedeVolar` habilita el vuelo. Un bloque o una receta nuevos aparecen solos en la mochila. Un paquete suma botones al menú de este modo con `r.mando(...)`, como hace `clima` con la hora y el clima.

## Copia de la partida

En Configuración se descarga la partida como archivo y se vuelve a cargar. `deArchivo` (`src/motor/guardado.ts`) revisa el archivo antes de aceptarlo; si agregás un campo a `Partida`, sumalo también ahí.
