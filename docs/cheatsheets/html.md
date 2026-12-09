# HTML — cheatsheet

Referencia práctica, ordenada de lo más usado a lo menos usado en una SPA de React (no es el
spec completo de HTML5 — para eso, [MDN HTML reference](https://developer.mozilla.org/en-US/docs/Web/HTML)).
En React/JSX, recuerda: `class` → `className`, todo atributo en camelCase, toda etiqueta se cierra.

## 1. Estructura del documento

Casi nunca se toca en React (la gestiona `index.html` de Vite, una sola vez), pero hay que
entenderla.

```html
<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Título de la pestaña</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

| Etiqueta | Para qué |
|---|---|
| `<!DOCTYPE html>` | Declara que es HTML5. Siempre la primera línea. |
| `<html lang="es">` | Raíz del documento. `lang` ayuda a lectores de pantalla/SEO. |
| `<head>` | Metadatos — no se ve en pantalla (título, enlaces a CSS, meta tags). |
| `<meta charset="UTF-8" />` | Codificación de caracteres — soporta tildes/ñ correctamente. |
| `<body>` | Todo lo visible va aquí dentro. |

## 2. Contenedores de texto/contenido

Los que más usarás, con diferencia.

```html
<div>Contenedor genérico, sin significado semántico</div>
<p>Párrafo de texto</p>
<span>Texto en línea, para estilar una palabra suelta</span>
<h1>Título principal</h1>
<h2>Subtítulo</h2>
```

- `<div>`: bloque genérico — ocupa todo el ancho disponible, salto de línea antes/después.
- `<span>`: igual que `div` pero **en línea** — no fuerza salto de línea, úsalo para estilar parte
  de un texto sin romper el flujo.
- `<h1>`...`<h6>`: jerarquía de títulos — `h1` el más importante (normalmente uno por página),
  `h6` el menos. Importa para accesibilidad y SEO, no solo tamaño visual.
- `<p>`: párrafo — añade espacio antes/después por defecto (margin del navegador).

## 3. Enlaces e imágenes

```html
<a href="https://ejemplo.com">Texto del enlace</a>
<img src="/ruta/imagen.png" alt="Descripción de la imagen" />
```

- `<a href="...">`: enlace. En React con routing (`react-router`), normalmente usas `<Link to="...">` en vez de `<a href="...">` para no recargar la página.
- `<img src="..." alt="...">`: imagen. **`alt` es obligatorio por accesibilidad** — describe la imagen para lectores de pantalla, y se muestra si la imagen falla al cargar. Etiqueta auto-cerrada (`/>`).

## 4. Listas

```html
<ul>
  <li>Elemento sin orden</li>
  <li>Otro elemento</li>
</ul>

<ol>
  <li>Primer elemento numerado</li>
  <li>Segundo elemento numerado</li>
</ol>
```

- `<ul>` (unordered list): lista con viñetas. `<ol>` (ordered list): lista numerada. `<li>` (list item): cada elemento, dentro de uno u otro.
- En React, se generan normalmente con `.map()` (ya lo practicaste) — cada `<li>` necesita `key={...}` único.

## 5. Formularios

Relevante directo para tu proyecto — el formulario donde el médico introduce datos del paciente.

```html
<form>
  <label for="fvc">FVC (%)</label>
  <input type="number" id="fvc" name="fvc" placeholder="Ej. 70" />

  <label for="sexo">Sexo</label>
  <select id="sexo" name="sexo">
    <option value="M">Masculino</option>
    <option value="F">Femenino</option>
  </select>

  <textarea placeholder="Notas adicionales"></textarea>

  <button type="submit">Enviar</button>
</form>
```

| Elemento | Para qué |
|---|---|
| `<form>` | Agrupa los campos. En React, normalmente controlas el envío con `onSubmit` + `preventDefault()` en vez de dejar que el navegador recargue la página. |
| `<label for="id">` | Etiqueta de un campo — el `for` debe coincidir con el `id` del input (accesibilidad: clic en la etiqueta enfoca el campo). |
| `<input type="...">` | El campo en sí. Tipos comunes: `text`, `number`, `email`, `password`, `checkbox`, `radio`, `date`. |
| `<select>` + `<option>` | Desplegable — cada `<option value="...">` es una opción elegible. |
| `<textarea>` | Campo de texto multilínea. |
| `<button type="submit">` | Botón que envía el formulario. `type="button"` si no debe enviar (ej. un botón de "cancelar"). |

## 6. Etiquetas semánticas (HTML5)

Describen el **propósito** de una sección, no solo su apariencia — mejor que `<div>` genérico
cuando el significado importa (accesibilidad, SEO, legibilidad del código).

```html
<header>Cabecera de la página/sección</header>
<nav>Navegación (menú, enlaces principales)</nav>
<main>Contenido principal de la página</main>
<section>Sección temática dentro del contenido</section>
<article>Contenido autocontenido (ej. una tarjeta de paciente)</article>
<footer>Pie de página</footer>
<aside>Contenido secundario (ej. barra lateral)</aside>
```

Para tu dashboard: `<header>` con logo/nombre, `<nav>` con enlaces (dashboard/login),
`<main>` con la lista de pacientes, cada `<PatientCard>` podría ser un `<article>` por dentro.

## 7. Énfasis de texto y separadores

```html
<strong>Texto importante (negrita semántica)</strong>
<em>Texto enfatizado (cursiva semántica)</em>
<br />
<hr />
```

- `<strong>`/`<em>`: no es solo negrita/cursiva visual — comunican importancia/énfasis real
  (lectores de pantalla lo anuncian distinto). Si solo quieres negrita visual sin significado,
  eso se hace con CSS (`font-weight: bold`), no con esta etiqueta.
- `<br />`: salto de línea forzado — úsalo con moderación, normalmente el espaciado se controla
  mejor con CSS (margin/padding) que con `<br />` repetidos.
- `<hr />`: línea horizontal divisoria.

## 8. Tablas

Útiles para mostrar listas de pacientes con varias columnas (alternativa a cards individuales).

```html
<table>
  <thead>
    <tr>
      <th>Nombre</th>
      <th>FVC</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Ana</td>
      <td>72%</td>
    </tr>
  </tbody>
</table>
```

- `<table>`: contenedor. `<thead>`: cabecera (una vez). `<tbody>`: cuerpo (las filas de datos,
  normalmente generadas con `.map()`).
- `<tr>` (table row): fila. `<th>` (table header): celda de cabecera. `<td>` (table data): celda normal.

## 9. Código y citas (útil para el informe/docs, no tanto para la app)

```html
<code>const x = 5;</code>
<pre>texto preformateado, respeta espacios y saltos de línea</pre>
<blockquote>Cita textual de alguien</blockquote>
```

## 10. Media (si hiciera falta)

```html
<video src="ruta.mp4" controls></video>
<audio src="ruta.mp3" controls></audio>
<iframe src="https://ejemplo.com" title="descripción"></iframe>
```

Poco probable que los necesites para este proyecto, pero existen si hiciera falta embeber un
vídeo explicativo o un mapa/documento externo (`iframe`).

---

**Atributos globales que aplican a casi cualquier etiqueta**: `id`, `class`/`className` (React),
`style`, `title` (tooltip al pasar el ratón), `data-*` (atributos custom para guardar datos,
ej. `data-patient-id="3"`).
