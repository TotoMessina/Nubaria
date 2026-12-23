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

## Corrientes, ruinas y cofres

- `paquetes/corrientes`: `trazado.ts` une todas las islas con el recorrido más corto y pone columnas de aire en los huecos; la fuerza, el radio y el alto son las constantes del principio. El respiradero es un bloque que hace su propia corriente. El motor sólo conoce `jugador.ascenso`.
- `paquetes/cofres`: `ruinas.ts` tiene las tres formas de ruina y `botin.ts`, la tabla de lo que sale. En una partida empezada antes de que existieran, las ruinas que caerían cerca de algo que cambiaste no aparecen.
- `paquetes/gancho`: `tiro.ts` tiene el alcance, la velocidad y cuándo se suelta, sin dibujo. Se arma con engranajes de los cofres.
- `gancho` necesita `cofres`, y `cofres` necesita `corrientes`: se pueden borrar en ese orden.

## Criaturas

`paquetes/criaturas` tiene tres, cada una con su lógica sin dibujo en un archivo (el jabalí en `topon.ts`, la urraca en `pizpa.ts` y el ciervo en `albor.ts`) y sus modelos en `dibujo.ts`. `andante.ts` es el cuerpo que camina, sube escalones y cuida los bordes: sirve para cualquier bicho de suelo. Cada cuánto aparecen y qué dejan está en `index.ts`.

Las mariposas están en `paquetes/lumis` y los murciélagos en `paquetes/jirones`. Los nombres de carpetas e ids son los originales porque quedan escritos en las partidas guardadas.

Para modelar animales y personas, `render/animales.ts` tiene cuerpos por cortes (`lomo`, `torso`), patas y brazos (`miembro`), alas y aletas (`paño`) y pintura punto por punto (`piel`).

## Pesca

`paquetes/pesca`: `linea.ts` es la línea sin dibujo (vuelo, espera, pique y el tira y afloja), con los tiempos y las fuerzas en las constantes del principio. `captura.ts` es la tabla de lo que sale: para sumar algo alcanza con un renglón. Si es un pez nuevo, su modelo va en `modelos.ts` y se anota en `dibujo.ts`. El corcho flota a la altura en la que `cieloF` dibuja la bruma: si cambia una, hay que cambiar la otra. Necesita `jardin`; lo que es de otros paquetes sale sólo si están.

## Fauna

`paquetes/fauna` son los animales de todos los días: gallinas, conejos, gaviotas y abejas. `suelo.ts` (los que caminan) y `aire.ts` (los que vuelan) no dibujan nada; `lugares.ts` elige dónde vive cada grupo. Cuántos hay y cada cuánto ponen huevos está en las constantes de `index.ts`; velocidades y sustos, en las de `suelo.ts`. Sólo existen los que están cerca de quien juega. Las abejas van a las plantas del jardín que ya crecieron, y no salen de noche ni con lluvia.

## Muebles

`paquetes/muebles`: ventanas, faroles, mesa, silla, estante, hogar a leña y adornos. `modelos.ts` son las formas, siempre mirando hacia +z; `rumbos.ts` decide hacia dónde queda cada una según las paredes y lo que tenga al lado; `asiento.ts` es sentarse a descansar.

- `choca`, en un bloque con `modelo`, hace que frene el paso y cuente como pared. `mundo.solido` pregunta si algo frena; `mundo.cubo`, si además tapa la vista.
- `vidrio` es la parte transparente de un modelo y se pinta con `vidriar` (`render/vidrio.ts`). Si el bloque da luz, esa parte brilla sola: así se hacen las llamas.
- Los faroles y el hogar tienen radio suficiente para proteger, curar y contar como la luz de una casa del pueblo.

## Gráficos

- `render/texturas.ts` genera al arrancar todas las texturas con su relieve; no hay imágenes. Un bloque elige la suya con `textura: 'roca'` o `textura: ['anillos', 'corteza']` (arriba y costados), y su color la tiñe.
- `follaje: 'hierba'` hace crecer pasto encima del bloque; `follaje: 'hojas'` le pone ramas alrededor.
- Para criaturas y objetos usá `materialModelo({ … })` de `render/materiales.ts`: reciben sombras, lámparas y grano como todo lo demás.
- `render/ambiente.ts` tiene la luz de cada hora y `CALIDADES`, en `render/render.ts`, los dos niveles del menú. La resolución interna baja sola si el juego va lento.

## Habitantes y misiones

Los personajes y sus misiones son una tabla en `paquetes/habitantes/personajes.ts`. Cómo se ve cada persona está en `persona.ts`: colores en la tabla, y la ropa en `PINTAS`. Una misión pide traer cosas, vencer murciélagos, encender faros o lograr una hazaña (lo que un sistema avisa con `juego.eventos.emitir('hazana', { id })`), y da objetos, un corazón o el manto. Si falta el paquete del que depende (un bioma, el jardín), esa misión o ese personaje no aparece.

Para tu propio personaje u objeto que responda al clic derecho, agregalo a `juego.interactuables` y abrí la charla con `juego.hablar({ … })`.

## El Hondo

El encuentro final, una ballena enredada en redes viejas, está en `paquetes/hondo`. `combate.ts` tiene las fases, los tiempos y la resistencia de los nudos, sin dibujo; `cuerpo.ts` es el modelo, y `ataques.ts` lo que cae. Si borrás la carpeta, los cinco faros siguen siendo el final del juego.

## Jardín

Cada planta es una entrada de `paquetes/jardin/plantas.ts`: colores, cuánto tarda, dónde aparece silvestre y qué hace su fruto. Tiene tres etapas, y cada una es un bloque con su `modelo`. Los tiempos de crecimiento están en `cultivo.ts`.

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

## Copia de la partida

En Configuración se descarga la partida como archivo y se vuelve a cargar. `deArchivo` (`src/motor/guardado.ts`) revisa el archivo antes de aceptarlo; si agregás un campo a `Partida`, sumalo también ahí.
