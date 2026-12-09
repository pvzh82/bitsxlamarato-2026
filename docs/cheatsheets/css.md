# CSS — cheatsheet (con equivalentes Tailwind)

Referencia práctica, de lo más usado a lo menos usado. Para cada propiedad CSS, se indica su
equivalente en clases de Tailwind (lo que usas en la práctica) — para que puedas leer CSS ajeno
y traducirlo mentalmente, o buscar la clase Tailwind cuando sepas el nombre CSS pero no la
clase. Spec completo: [MDN CSS reference](https://developer.mozilla.org/en-US/docs/Web/CSS).

## 1. Selectores

Cómo CSS elige a qué elementos aplicar un estilo (en Tailwind, esto no aplica — las clases van
directo en el `className` del elemento, no hay selectores separados).

```css
div { }               /* todos los <div> */
.tarjeta { }           /* todo elemento con class="tarjeta" */
#principal { }          /* el elemento con id="principal" (debería ser único) */
div p { }              /* todo <p> dentro de un <div>, a cualquier profundidad */
button:hover { }        /* el estado cuando el ratón está encima */
```

| Selector | Significado | Tailwind |
|---|---|---|
| `elemento` | Todas las etiquetas de ese tipo | N/A — en Tailwind estilas el elemento directo |
| `.clase` | Elementos con esa clase | N/A — la clase Tailwind *es* el estilo |
| `#id` | El elemento con ese id (único) | N/A |
| `a b` (espacio) | `b` descendiente de `a` | N/A, usarías `className` en cada hijo |
| `:hover` | Estado al pasar el ratón | prefijo `hover:` — ej. `hover:bg-blue-500` |
| `:focus` | Estado cuando el elemento tiene foco (ej. input) | prefijo `focus:` |

## 2. Box model — margin, padding, border

El concepto más fundamental de CSS: todo elemento es una caja rectangular con 4 capas.

```css
.tarjeta {
  width: 300px;
  padding: 16px;       /* espacio DENTRO del borde, entre borde y contenido */
  margin: 8px;         /* espacio FUERA del borde, entre esta caja y las vecinas */
  border: 1px solid #ccc;
  box-sizing: border-box; /* width/height incluyen padding+border, no se suman aparte */
}
```

| CSS | Tailwind |
|---|---|
| `width: 300px` | `w-[300px]` (valor arbitrario) o `w-80` (escala predefinida de Tailwind) |
| `padding: 16px` | `p-4` (Tailwind usa escala: `p-4` = 1rem = 16px por defecto) |
| `padding-top: 16px` | `pt-4` (también `pb-`, `pl-`, `pr-`, o `px-`/`py-` para horizontal/vertical) |
| `margin: 8px` | `m-2` |
| `border: 1px solid #ccc` | `border border-gray-300` |
| `box-sizing: border-box` | Ya es el comportamiento por defecto en Tailwind, no hace falta clase |

**Por qué `box-sizing: border-box` importa**: sin él, `width: 300px` + `padding: 16px` da un
ancho **real** de 332px (300 + 16 + 16) — contraintuitivo. Con `border-box`, el `width: 300px`
ya incluye el padding, el ancho real sigue siendo 300px. Tailwind lo aplica siempre por defecto.

## 3. Display y Flexbox

Cómo se organizan los elementos unos respecto a otros — lo más usado en layouts modernos.

```css
.contenedor {
  display: flex;
  flex-direction: row;       /* o "column" */
  justify-content: space-between; /* distribución en el eje principal */
  align-items: center;       /* alineación en el eje cruzado */
  gap: 16px;                 /* espacio entre elementos hijos */
}
```

| CSS | Tailwind |
|---|---|
| `display: flex` | `flex` |
| `display: block` | `block` |
| `display: none` | `hidden` |
| `flex-direction: column` | `flex-col` (row es el default, no hace falta clase) |
| `justify-content: center` | `justify-center` (también `justify-between`, `justify-end`...) |
| `align-items: center` | `items-center` |
| `gap: 16px` | `gap-4` |

**Intuición de flexbox**: `justify-content` controla el eje principal (horizontal si `row`,
vertical si `column`), `align-items` controla el eje perpendicular (cruzado). Es la herramienta
más usada para centrar cosas, repartir espacio entre elementos, hacer barras de navegación.

## 4. Grid

Para layouts en cuadrícula (filas Y columnas a la vez) — menos usado que flexbox, pero mejor
para layouts tipo dashboard con secciones fijas.

```css
.grid-container {
  display: grid;
  grid-template-columns: repeat(3, 1fr); /* 3 columnas de igual ancho */
  gap: 16px;
}
```

| CSS | Tailwind |
|---|---|
| `display: grid` | `grid` |
| `grid-template-columns: repeat(3, 1fr)` | `grid-cols-3` |
| `gap: 16px` | `gap-4` (mismo que en flex) |

## 5. Tipografía

```css
.texto {
  font-size: 16px;
  font-weight: bold;       /* o un número: 400 (normal), 700 (bold)... */
  color: #333333;
  text-align: center;
  line-height: 1.5;
}
```

| CSS | Tailwind |
|---|---|
| `font-size: 16px` | `text-base` (escala: `text-sm`, `text-lg`, `text-xl`...) |
| `font-weight: bold` | `font-bold` (también `font-medium`, `font-semibold`...) |
| `color: #333` | `text-gray-800` (Tailwind usa paleta predefinida, no hex directo normalmente) |
| `text-align: center` | `text-center` |
| `line-height: 1.5` | `leading-normal` (o `leading-6`, según escala) |

## 6. Colores y unidades

```css
.elemento {
  color: #FF0000;           /* hexadecimal */
  background-color: rgb(255, 0, 0); /* rojo, notación RGB */
  width: 50%;               /* relativo al contenedor padre */
  padding: 1rem;            /* relativo al tamaño de fuente raíz (normalmente 16px) */
}
```

- `px`: píxeles, tamaño absoluto fijo.
- `%`: relativo al elemento padre.
- `rem`: relativo al `font-size` del elemento raíz (`html`) — por eso es la unidad preferida para
  que todo escale proporcionalmente si el usuario cambia el tamaño de fuente del navegador.
- `em`: relativo al `font-size` del propio elemento (o su padre) — más confuso que `rem`, úsalo
  menos.
- Tailwind usa su propia escala numérica (`p-4`, `text-lg`) que internamente mapea a `rem` —
  rara vez escribes `px`/`rem` directo con Tailwind.

## 7. Posicionamiento

```css
.elemento {
  position: relative;  /* o absolute, fixed, sticky, static (default) */
  top: 0;
  left: 0;
  z-index: 10;          /* orden de apilado — mayor número, más "encima" */
}
```

| Valor | Significado | Tailwind |
|---|---|---|
| `static` | Comportamiento normal (default), `top`/`left` no hacen nada | (sin clase, es el default) |
| `relative` | Se mueve relativo a su posición original, sin sacar del flujo normal | `relative` |
| `absolute` | Se posiciona respecto al ancestro `relative` más cercano, fuera del flujo normal | `absolute` |
| `fixed` | Fijo respecto a la ventana del navegador (no se mueve al hacer scroll) | `fixed` |
| `sticky` | Normal hasta cierto punto de scroll, luego se "pega" | `sticky` |
| `z-index: 10` | — | `z-10` |

## 8. Fondos, bordes redondeados, sombras

```css
.tarjeta {
  background-color: #f5f5f5;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
```

| CSS | Tailwind |
|---|---|
| `background-color: #f5f5f5` | `bg-gray-100` |
| `border-radius: 8px` | `rounded-lg` (escala: `rounded-sm`, `rounded-md`, `rounded-xl`...) |
| `box-shadow: ...` | `shadow` o `shadow-md`/`shadow-lg` |

## 9. Transiciones y transformaciones

```css
.boton {
  transition: background-color 0.2s ease;
}
.boton:hover {
  background-color: blue;
}
```

| CSS | Tailwind |
|---|---|
| `transition: ... 0.2s` | `transition` + `duration-200` |
| `transform: scale(1.1)` | `scale-110` |

## 10. Responsive design (media queries)

```css
.contenedor {
  display: block;
}
@media (min-width: 768px) {
  .contenedor {
    display: flex;
  }
}
```

- La media query aplica el estilo **solo** cuando el ancho de ventana cumple la condición (aquí,
  "768px o más", típico breakpoint de tablet).
- En Tailwind, se usan **prefijos de breakpoint** en vez de bloques separados: `md:flex` aplica
  `display: flex` solo a partir de ese breakpoint (`sm`, `md`, `lg`, `xl` son los estándar).
  Ejemplo: `className="block md:flex"` — bloque en móvil, flex en pantallas medianas+.

## 11. Otras propiedades útiles (menos frecuentes)

| CSS | Para qué | Tailwind |
|---|---|---|
| `overflow: hidden` | Oculta contenido que se desborda del contenedor | `overflow-hidden` |
| `cursor: pointer` | Cambia el cursor a "mano" (indica clicable) | `cursor-pointer` |
| `opacity: 0.5` | Transparencia (0 invisible, 1 opaco) | `opacity-50` |
| `visibility: hidden` | Oculta pero sigue ocupando espacio (vs. `display: none`, que no ocupa espacio) | `invisible` |

---

**Cómo usar este doc en la práctica**: cuando veas CSS en un tutorial/Stack Overflow y no sepas
la clase Tailwind equivalente, búscalo en la tabla por la propiedad CSS. Cuando sepas qué efecto
visual quieres pero no el nombre CSS, la extensión "Tailwind CSS IntelliSense" de VS Code te
autocompleta las clases disponibles mientras escribes.
