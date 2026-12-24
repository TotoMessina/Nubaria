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
  ui/         Menú, barra, mochila y taller (HTML)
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
| `r.receta` | Una receta del taller | `paquetes/base` |
| `r.bioma` | Un tipo de isla: suelo, aire y decoración | `paquetes/bioma-hongos` |
| `r.etapa` | Un paso al crear el mundo | `paquetes/archipielago` |
| `r.sistema` | Lógica en cada cuadro: criaturas, clima, misiones | `paquetes/lumis` |
| `r.contador` | Un número arriba a la izquierda | `paquetes/faros` |
| `r.darAlInicio` | Cosas para empezar | `paquetes/base` |

Para reaccionar a algo que pasa, usá `juego.eventos.on('bloque:romper', …)`. La lista de eventos está en `motor/tipos.ts`. Suscribite una sola vez: `iniciar` se repite con cada mundo nuevo.

## Clima

Cada clima es una entrada de la tabla en `paquetes/clima/climas.ts`: cuánto llueve, sopla o nubla, cuánto dura y qué puede venir después. Sumar uno es agregar una entrada y nombrarlo en el `sigue` de otro. Qué cae en cada isla lo decide su bioma, con `precipitacion`.

## Herramientas

Una herramienta es un `r.bloque` con el campo `herramienta`: su modelo en la mano, qué materiales pica más rápido, cómo golpea y qué hace al romper. Las básicas están en `paquetes/herramientas` y la de cada bioma vive en la carpeta de su bioma, en `herramienta.ts`.

## Objetos en el piso

Lo que se rompe o se tira (Q; Shift + Q tira todo) queda flotando sobre el piso hasta que alguien se acerca. La física y la distancia para recogerlos están en `motor/caidos.ts`; el dibujo, en `render/caidos.ts`. Se guardan con la partida. Sobre el vacío no caen: quedan suspendidos, para no perderlos en la bruma.

Para dejar algo desde un paquete: `juego.soltar('base:esquirla', 2, pos)`. Para darlo directo a la mochila: `juego.inventario.sumar(…)`.

## Tamaño del mundo

En `motor/mundo.ts`: `NUCLEO` es el archipiélago de siempre, con los faros y los personajes, y `BORDE` son los bloques que se suman a cada lado. El centro queda en `CENTRO`, así que en el borde hay coordenadas negativas: para recorrer el mundo usá `DESDE` y `HASTA`, y para leer `techo`, `mundo.columna(x, z)`.

- El mundo se hace en dos vueltas (`motor/generador.ts`). Una etapa sin `borde` sólo corre en el centro; con `borde: 'tambien'` se repite para las islas de afuera, y con `'solo'` corre nada más que ahí. Cuántas islas hay y de qué tamaño está en `islasLejanas`, en `paquetes/archipielago/terreno.ts`.
- El centro no puede cambiar por algo que se haga en el borde: las partidas guardan sólo las diferencias con el mundo generado. Por lo mismo, cambiar `BORDE` o las islas de afuera descoloca lo que ya se construyó ahí.
- Para guardar una celda usá `codigo` y `celda` (`motor/guardado.ts`), nunca el índice, que depende del tamaño del mundo.

## Corrientes, ruinas y cofres

- `paquetes/corrientes`: `trazado.ts` une todas las islas con el recorrido más corto y pone columnas de aire en los huecos; la fuerza, el radio y el alto son las constantes del principio. El ventilador (`corrientes:respiradero`) es un bloque que hace su propia corriente. El motor sólo conoce `jugador.ascenso`.
- `paquetes/cofres`: `ruinas.ts` tiene las tres formas de ruina y `botin.ts`, la tabla de lo que sale. En una partida empezada antes de que existieran, las ruinas que caerían cerca de algo que cambiaste no aparecen.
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

## Barco y monturas

- Algo que lleva a quien juega implementa `Montura` (`motor/jugador.ts`): se pone en `jugador.montura` y reemplaza a caminar hasta que vuelve a `null`. Lo usan el ciervo y el barco.
- `paquetes/barco`: `nave.ts` tiene velocidad, giro, límites y choques, sin dibujo. Necesita `cofres` por los engranajes.
- `paquetes/botes`: `bote.ts` tiene las reglas, sin dibujo. `superficie` dice dónde hay agua para flotar; en un canal el bote va por el medio (`porCanal`), y cargado lo lleva la corriente (`DERIVA`).
- El casco no puede pasar de 0,36 a cada lado por debajo del borde de un canal: si no, lo atraviesa. Entran `CUPO` cosas en el cajón.
- `paquetes/muelles`: `grua.ts` tiene las reglas de la grúa. Cada cuadro pone `amarrado` en el bote que atiende; al vaciarlo le pone `vuelve`, y el bote sube solo hasta donde empieza el canal. Los botes del mundo están en `flota` (`botes/bote.ts`).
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
- Para que otro bloque lleve agua, dale `canal: { abre: true }`. Con `compuerta` va sólo derecho, y con `abre: false` corta el paso. `regado` ya cuenta los canales.
- Un canal con una sola unión se vuelca por la punta. Al ponerlo baja a ras del suelo si toca una laguna, si sigue a otro enterrado o si quien juega está agachado (`enterrar`, en `paquetes/liquidos/canales.ts`).
- `lagunas.ts` los reparte al generar. En partidas de antes, `respetar` saca los que quedan cerca de algo que cambió quien juega.
- Para un cultivo que necesite agua, usá `regado(mundo, pos)`. La huerta ya crece el doble con riego (`CON_RIEGO`, en `jardin/cultivo.ts`).

## Cocina

`paquetes/cocina`: cada hogar a leña tiene una sartén. Clic derecho con un ingrediente lo agrega, y el cartel dice qué plato saldría. `platos.ts` es la tabla de ingredientes, platos y efectos; `fogon.ts`, la cocción, sin dibujo. Para sumar un plato, agregá un renglón en `PLATOS` y su forma en `COMIDAS` (`modelos.ts`). A cada plato se llega agregando de a una cosa, así que los pasos del medio también tienen que ser platos.

- Los efectos multiplican `brio`, `planeo` y `aguante` del jugador, y se ven como contadores mientras duran: un contador con el valor vacío no se muestra.
- La tortilla, la compota y el guiso también se arman en el taller, pero al fuego llevan menos cosas.

## Corral

`paquetes/corral`: cercas, animales propios y colmenas. `cria.ts` son las reglas y los tiempos, sin dibujo; `cercas.ts`, cómo se unen. Un animal silvestre que come de la mano pasa de `fauna` a `corral` (por `fauna/adopcion.ts`) y desde ahí se guarda con la partida. Hay un tope por tipo porque cada uno se dibuja aparte.

- `cerca`, en un bloque con `choca`, hace que los que caminan no lo trepen. Quien juega sí puede saltarlo.
- `variante` elige una de varias formas del mismo bloque según lo que tenga al lado, sin gastar números de bloque.
- Las colmenas aceleran las plantas cercanas por medio de `polen` (`jardin/cultivo.ts`).

## Mapa, brújula y cuaderno

`paquetes/mapa`. `bitacora.ts` es lo que ya se conoce (zonas, lugares, marcas y páginas), sin dibujo; `terreno.ts` pinta el mundo desde arriba, `pantalla.ts` es la ventana y `brujula.ts`, la tira de arriba. Sin esta carpeta el juego anda igual, sin mapa.

- Para mostrar algo en el mapa, el paquete dueño registra `r.lugar({ id, lista: (juego) => [...] })`. Con `cerca` hay que acercarse a esos metros para encontrarlo; con `propio` se ve siempre; sin ninguno, alcanza con explorar la zona. El `id` de cada lugar tiene que ser siempre el mismo.
- Los dibujos que se pueden usar en `signo` están en `signos.ts`.
- Para sumar una página al cuaderno, `r.ficha({ … })`. Con `objeto` se anota al tenerlo. Con `figura`, al verla de cerca: el `id` tiene que ser el `name` del objeto que se agrega a `render.objetos`. Los biomas se anotan solos.

## Gráficos

- `render/texturas.ts` genera al arrancar todas las texturas con su relieve; no hay imágenes. Un bloque elige la suya con `textura: 'roca'` o `textura: ['anillos', 'corteza']` (arriba y costados), y su color la tiñe.
- `follaje: 'hierba'` hace crecer pasto encima del bloque; `follaje: 'hojas'` le pone ramas alrededor.
- Para criaturas y objetos usá `materialModelo({ … })` de `render/materiales.ts`: reciben sombras, lámparas y grano como todo lo demás.
- `render/ambiente.ts` tiene la luz de cada hora y `CALIDADES`, en `render/render.ts`, los dos niveles del menú. La resolución interna baja sola si el juego va lento.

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
- `pueblo.ts` es un pueblo en marcha (gente, casas, trabajo) e `index.ts` sólo registra los bloques y une todo. Lo compartido, como los soles, tu cama y las rutas, está en `DatosReino`, en `reino.ts`, con las reglas para fundar (`SEPARACION`, `PARA_FUNDAR`), los rangos y la lectura de partidas viejas. Cada lugar es del estandarte más cercano.
- `rutas.ts` son los barcos de carga sin dibujo: cuánto llevan, cuándo salen y por dónde vuelan. `flota.ts` los dibuja con el modelo del barco, lleva a quien viaja y arma las charlas del muelle.
- `PROPIOS`, en `economia.ts`, es lo que da de más cada bioma. Es la razón para fundar en islas distintas, y los pedidos piden a veces cosas que sólo hace otro pueblo.
- `vida.ts` son las reglas de lo personal, sin dibujo: puntos de amistad, qué le gusta a cada quien, cuánto tarda en crecer una cría y los títulos (`TITULOS`; para sumar uno alcanza con agregarlo ahí). `familia.ts` arma las charlas, la propuesta, la fiesta y el diario. La familia usa las camas de tu casa: `juntar` la trae y `reserva` evita que un vecino nuevo ocupe la cama que espera.
- `economia.ts` son las reglas del trabajo, sin dibujo ni diálogos: qué hace cada oficio y qué gasta (`LABORES`), cuánto alimenta cada comida (`COMIDA`), cuánto paga el mercado (`PRECIOS`), los pedidos y lo que trae el mercader (`SURTIDO`). Para sumar un producto alcanza con un renglón. Hay pruebas que cuidan que comprar para revender no dé ganancia.
- `tratos.ts` son las charlas del almacén, el mercado y las mejoras. Todos los almacenes comparten el contenido: cada uno suma lugar, y romperlo no pierde nada.
- Se trabaja entre `ENTRA` y `SALE`, sólo si hay almacén y un puesto por persona. Cada mañana comen del almacén; si no alcanza, ese día rinden la mitad y nada más.
- `giro`, en un bloque con `modelo`, decide hacia dónde mira. Sin eso, cada uno sale girado al azar.

## El Hondo

El encuentro final, una ballena enredada en redes viejas, está en `paquetes/hondo`. `combate.ts` tiene las fases, los tiempos y la resistencia de los nudos, sin dibujo; `cuerpo.ts` es el modelo, y `ataques.ts` lo que cae. Si borrás la carpeta, los cinco faros siguen siendo el final del juego.

## Jardín

Cada planta es una entrada de `paquetes/jardin/plantas.ts`: colores, cuánto tarda, dónde aparece silvestre y qué hace su fruto. Tiene tres etapas, y cada una es un bloque con su `modelo`. Los tiempos de crecimiento están en `cultivo.ts`.

- Con `labrada`, la planta sólo va en tierra trabajada con la azada y sin agua casi no crece (`SIN_AGUA`). `aparece` dice en qué suelos sale su semilla al labrar; las primeras no dependen de la suerte (`SEGURAS`, en `labranza.ts`).
- `labranza.ts` son las reglas de la tierra: se moja con `regado` o con lluvia, y seca y vacía vuelve a ser suelo común después de `SE_PIERDE` segundos.
- Los conejos sueltos van a los cultivos por medio de `plaga` (`cultivo.ts`), que `fauna` consulta. No pasan las cercas.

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
- Tamaño del mundo: 160 × 64 × 160, hasta 255 bloques distintos y 12 luces cercanas a la vez.

## Mochila y modelos

- `E`, `I` o `Tab` abren la mochila (`src/ui/interfaz.ts`). Muestra todo lo que llevás, agrupado; los íconos son fotos del modelo real que saca `src/render/iconos.ts`.
- Con la mochila abierta: clic elige, doble clic o arrastrar pone en la barra, `1`–`9` manda lo apuntado a ese lugar, `Q` tira uno y mantenerla tira todo. Arrastrar fuera del panel tira el montón.
- `miniatura` en un bloque define su forma en la mano, en el piso y en la mochila. Hace falta sólo si no es un cubo ni una herramienta.
- `src/render/piezas.ts` tiene las formas para armar modelos: `torno`, `tubo`, `lamina` (hojas y plumas), `tallada` (piedra), `cristal`, `cordon` y `mango`.

## Teclas y volumen

- `src/motor/teclas.ts` tiene la lista de acciones con su tecla de fábrica. Quien juega las cambia en Configuración; quedan en `nubaria-teclas`. Para sumar una acción, agregala a `ACCIONES` y consultala en `entrada.ts` con `hace('accion')`.
- En los textos de `index.html`, `<span data-t="tirar">` muestra la tecla elegida.
- El volumen general (`nubaria-volumen`) está en `src/motor/sonido.ts`. Todo sonido nuevo tiene que conectarse a `salida`, no a los parlantes.

## Modo creativo

Se activa desde el menú. Tiene su propia partida (`nubaria-creativo`), que empieza como copia de la normal, así que probar cosas no toca el progreso. `Juego.creativo` decide las reglas: `herir` no hace nada, `romper` es inmediato y no suelta objetos, `Inventario.llenar` da todo lo colocable y todo lo que aparece en recetas, y `Jugador.puedeVolar` habilita el vuelo. Un bloque o una receta nuevos aparecen solos en la mochila. Un paquete suma botones al menú de este modo con `r.mando(...)`, como hace `clima` con la hora y el clima.

## Copia de la partida

En Configuración se descarga la partida como archivo y se vuelve a cargar. `deArchivo` (`src/motor/guardado.ts`) revisa el archivo antes de aceptarlo; si agregás un campo a `Partida`, sumalo también ahí.
