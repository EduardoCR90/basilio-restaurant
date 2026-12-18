# Architecture

The package distributes Astro components, layouts, content contracts and pure adapters. It never owns restaurant content, credentials, schemas or account authorization. Each independent Astro instance supplies typed configuration, its content loader and public assets. Historical compositions remain available beside CMS blocks; neither requires a visual builder.

An instance may explicitly enable demo fallback while its newly created dataset is incomplete. In that state, individually valid published pages override or extend only the fallback page collection; the remaining editorial base stays unchanged and visibly marked as demo. Invalid pages, duplicate slugs and partial CMS data without that explicit flag still fail the build validation.

Versioned source is distributed with a pinned commit and a file integrity manifest. Instances consume a file dependency so private source access is not needed at build time. The update tool replaces generated distribution files; restaurant overrides stay outside the package.

## Paleta semántica

`src/types/visual.ts` define las claves de color, los valores heredados y la comprobación WCAG AA local. Sanity guarda únicamente los cambios en `settings.theme.colors`; la consulta de configuración existente ya recupera esa propiedad. Durante la compilación, el layout genera variables CSS a partir de los valores válidos. Los colores vacíos o inválidos heredan individualmente. Los valores antiguos del tema siguen siendo compatibles y el CSS conserva los fondos transparentes y los estados de botones y enlaces de las webs existentes.

La configuración generada conserva el preset y el resto de ajustes estáticos. La paleta inicial se guarda en Sanity para que restablecerla no reactive valores del alta.

## Catálogo de nueve diseños

Los identificadores anteriores se mantienen. Modern se presenta como oriental contemporáneo, Casual como bar informal y Elegant como gastronómico canario. Los seis nuevos diseños son Kanso, Forno, Distrito, Taberna, Lagar y Atlántico. El contrato portable `src/types/visual.ts` publica el catálogo, sus grupos, los valores predeterminados y las variantes. `src/styles/presets.css` aplica las composiciones de los seis diseños nuevos sobre el HTML compartido de Inicio, Carta y los bloques.

Cada diseño establece sus valores semánticos antes de aplicar los colores personalizados de Sanity. El renderer sigue generando las variables en el HTML durante la build. El catálogo del dashboard muestra capturas de Inicio y Carta con textos ficticios e imágenes generadas para los ejemplos. Las instalaciones anteriores mantienen la versión que tienen fijada.

`scripts/check-presets.mjs` compila y comprueba los nueve diseños en Chromium a 390, 768 y 1440 px. Para capturar los ejemplos fotográficos de Inicio y Carta se puede ejecutar con `PRESET_PREVIEW_PHOTOS` apuntando a un directorio con las imágenes numeradas del 0 al 8 según el mapa del script.

## Marca del restaurante

La marca se obtiene de `restaurantSettings.logo`, un recurso de imagen publicado en Sanity.
`BrandMark` comparte el marcado de cabecera y pie en todos los diseños, conserva la
proporción del logotipo y ofrece el emblema genérico junto al nombre si falta la imagen.
Astro resuelve una versión PNG reducida del mismo recurso durante la build e incrusta
el favicon en el HTML. Si el recurso falta o falla, usa el emblema genérico integrado.
Las instancias que aún usan versiones anteriores se actualizan por el procedimiento
habitual de versiones del template.

La imagen para compartir conserva la prioridad de las imágenes SEO de página y
del ajuste global publicado. Si ambas faltan, se prepara el logotipo vigente
en un lienzo PNG de 1200 × 630 generado desde la referencia de Sanity, centrado
y sin recortes. Las instancias con `image.remotePatterns` habilitado para
`https://cdn.sanity.io/images/**` sirven ese raster desde su propia build de
Astro. Para instancias sin esa configuración, la misma URL HTTPS de la
transformación permite el uso sin migración. Sin logotipo disponible se
conserva la imagen genérica distribuida por la instancia.

### Restaurant hours, closing dates and category order

The settings singleton may contain `categoryOrder` (published category IDs), structured opening hours (`weekdays` and `periods`, alongside legacy `days` and `time`) and `closures` (ISO dates, IANA time zone and optional message). Existing instances and records can omit these fields. A category without a listed position keeps its historical ordering after the explicitly ordered categories. Hidden categories keep their position but are excluded publicly.

Closing notices use only static build data. They evaluate the restaurant's local date on entry and at midnight, including DST changes. The default notice is available in every supported language. Custom copy uses the existing editorial translation service and falls back to locale-specific defaults when a translation is absent.

### Mobile-first public menu

The dedicated Carta route shows the same static dish data in every preset. The enhanced selector focuses one category or shows the whole menu. The static layout still includes every category, dish and native link. The existing module and category filters apply before rendering, so custom compositions can put the interactive selector in the first visible menu block while subsequent editorial blocks retain their regular layout.

Readable category links include the immutable category ID and use the same anchors across languages. Older `#categoria-ID` and `#block-N-categoria-ID` links still work. The selector uses the published category order, preserves the browser history, and restores focus when returning to the categories. It uses no external scripts or client fetches. Images load lazily in sizes suited to the selector and individual dishes.

The visual test builds the nine presets with synthetic fixture data and optional category photos. The CI review artifact includes mobile and desktop screenshots of the selector and a category for every preset.

### Navegación fija, idiomas y previsualizaciones

El header mide la altura útil de su única fila de navegación y la combina con la del aviso de cierre para mantener visibles ambos elementos y respetar los destinos de foco. En móvil la marca puede salir de la vista. Las rutas alternativas provienen de Astro y un selector nativo muestra únicamente las siglas activas. La Carta transmite su hash canónico al navegador al cambiar de idioma. Sin JavaScript se ofrecen enlaces equivalentes.

`src/styles/color-controls.css` contiene estados de interacción que se distribuyen también en el dashboard, con los mismos tokens de la web. Las capturas del wizard se reproducen con `PRESET_PREVIEW_PHOTOS="$PWD/scripts/fixtures/menu" node scripts/check-presets.mjs`, Playwright disponible y `CHROME_BIN` apuntando a Chromium. Se capturan Inicio y el selector de la Carta a 390 y 1440 px, usando la build real y datos de ensayo.
