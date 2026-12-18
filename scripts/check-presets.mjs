import assert from "node:assert/strict";
import {
  mkdtemp,
  cp,
  symlink,
  readFile,
  writeFile,
  rm,
  mkdir,
} from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, join, extname } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const root = resolve(".");
const temporary = await mkdtemp(join(root, ".test-work-presets-"));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
await mkdir("review", { recursive: true });
const expected = {
  elegant: { hero: "block", gallery: "grid", cta: "block" },
  modern: { hero: "grid", gallery: "grid", cta: "grid" },
  casual: { hero: "grid", gallery: "flex", cta: "flex" },
  kanso: { hero: "block", gallery: "grid", cta: "block" },
  forno: { hero: "grid", gallery: "grid", cta: "block" },
  distrito: { hero: "grid", gallery: "grid", cta: "grid" },
  taberna: { hero: "grid", gallery: "flex", cta: "grid" },
  lagar: { hero: "grid", gallery: "grid", cta: "flex" },
  atlantico: { hero: "grid", gallery: "grid", cta: "grid" },
};
const previewDirectory = process.env.PRESET_PREVIEW_PHOTOS;
const catalog = {
  kanso: [0, "Kanso", "Sushi de temporada", "Nigiri y verduras de estación"],
  modern: [1, "Modern", "Una mesa contemporánea", "Fideos al wok"],
  forno: [2, "Forno", "Del horno a la mesa", "Margherita tradicional"],
  distrito: [3, "Distrito", "Pizza de barrio", "Pepperoni al corte"],
  casual: [4, "Casual", "Un plato para hoy", "Pollo a la plancha"],
  taberna: [5, "Taberna", "Platos de la casa", "Tortilla y pimientos"],
  lagar: [6, "Lagar", "Cocina de guachinche", "Carne asada con papas"],
  atlantico: [7, "Atlántico", "Cocina junto al mar", "Pescado del día"],
  elegant: [8, "Elegant", "La isla en la mesa", "Pescado y hierbas de temporada"],
};
try {
  for (const preset of Object.keys(expected)) {
    const directory = join(temporary, preset);
    const [photo, name, headline, dish] = catalog[preset];
    const heroPhoto = await readFile(join(previewDirectory || join(root,"scripts/fixtures/menu"), `${photo}.webp`));
    await mkdir(directory);
    for (const path of [
      "src",
      "example",
      "astro.config.mjs",
      "package.json",
      "tsconfig.json",
    ])
      await cp(join(root, path), join(directory, path), { recursive: true });
    await symlink(
      join(root, "node_modules"),
      join(directory, "node_modules"),
      "dir",
    );
    await writeFile(
      join(directory, "example/restaurant.config.ts"),
      `export const restaurantConfig={contractVersion:1,restaurantKey:'${preset}',site:{url:'https://${preset}.example',base:'/preview'},sanity:{},theme:{preset:'${preset}'}};`,
    );
    const image = {
      url: "https://images.example.test/fixture.jpg",
      alt: "Imagen de prueba",
    };
    const blocks = [
      { _type: "hero", title: "Una mesa con carácter", image },
      { _type: "menuSection" },
      { _type: "notice", title: "Aviso de prueba", text: "Información visible", cta: { label: "Detalles", href: "/carta/" } },
      { _type: "cards", title: "Tarjetas de prueba", items: [{ title: "Mesa de prueba", description: "Información de la tarjeta", link: { label: "Carta de prueba", href: "/carta/" } }] },
      { _type: "faq", title: "Preguntas frecuentes", items: [{ question: "¿Abre los domingos?", answer: "Sí, abrimos." }] },
      { _type: "galleryBlock", images: [image, image, image] },
      {
        _type: "cta",
        title: "Nos vemos pronto",
        cta: { label: "Contacto", href: "/reservas/" },
      },
      { _type: "notice", text: "HIDDEN_CONTENT", enabled: false },
    ];
    const legal = {ownerName:"Titular ficticio de ensayo",taxId:"IDENTIFICADOR DE ENSAYO",fiscalAddress:"Domicilio de ensayo",email:"legal@example.test",controller:"Responsable de ensayo",notice:"Texto de ensayo <script>window.legalInjected=true</script>",privacy:"Privacidad de ensayo",cookies:"Cookies de ensayo",reviewed:true};
    const original = await readFile(join(directory, "example/demo.ts"), "utf8");
    const menuPage = {
      slug: "carta", title: "Carta", intro: "Producto de temporada y platos de la casa.",
      seo: { title: "Carta", description: "Menú de ejemplo" },
    };
    const brandFixture = preset === "modern" && !previewDirectory;
    const fakeLogo = { url: "https://cdn.sanity.io/images/imagefixture/production/testasset-32x32.png", alt: "Marca de ensayo" };
    const intercept = join(directory, "fixture-fetch.mjs");
    if (brandFixture) {
      await writeFile(intercept, `
        import {readFile} from 'node:fs/promises';
        const png = await readFile(new URL('./example/public/og-default.png', import.meta.url));
        const fetchReal = globalThis.fetch;
        globalThis.fetch = (input, options) => {
          const url = typeof input === 'string' || input instanceof URL ? input.toString() : input.url;
          if (!url.startsWith(${JSON.stringify(fakeLogo.url)})) return fetchReal(input, options);
          return Promise.resolve(new Response(png, {headers:{'content-type':'image/png','cache-control':'max-age=300'}}));
        };
      `);
    }
    const fixture = `
      export const demoContent = contentSchema.parse({
        ...original,
        settings: {...original.settings, name:${JSON.stringify(name)}, logo:${JSON.stringify(brandFixture ? fakeLogo : null)},categoryOrder:["temporada","selection","postres"], closures:${JSON.stringify(preset==="modern" && !previewDirectory ? {dates:["2026-04-04"],timeZone:"Atlantic/Canary",message:"Modern permanece cerrado hoy."} : undefined)}},
        legal:${JSON.stringify(legal)},
        pages: original.pages.map((p,i)=> i ? p : {...p,
          title:${JSON.stringify(headline)},
          intro:"Descubre nuestra cocina y los sabores de la temporada.",
          image:${JSON.stringify(image)},
          blocks:${JSON.stringify(previewDirectory ? [] : blocks)},
        }).concat(${JSON.stringify(menuPage)}),
        categories: [...original.categories, {_id:"temporada", name:"De temporada"}, {_id:"postres", name:"Postres"}, {_id:"interno",name:"Categoría oculta",visible:false}],
        dishes: [
          {...original.dishes[0],name:${JSON.stringify(dish)}, image:${JSON.stringify(image)}, allergenCodes:["gluten"], featured:true},
          {...original.dishes[0],_id:"dish-season",categoryId:"temporada",name:"Especial de temporada",price:15},
        ],
      });
    `;
    await writeFile(
      join(directory, "example/demo.ts"),
      original.replace(/export const demoContent\s*=\s*contentSchema\.parse/, "const original=contentSchema.parse") + fixture,
    );
    if (preset === "modern" && !previewDirectory) {
      const file = join(directory,"example/src/lib/content.ts");
      const source = await readFile(file,"utf8");
      await writeFile(file, source.replace(
        'export const getContent = loader.getContent;',
        `export const getContent = async () => {
          const content = await loader.getContent();
          const primary = {...content, analyticsEndpoint: "https://fixture.supabase.co/functions/v1/analytics-collect", analyticsId: "G-EXAMPLE01"};
          const english = {...primary, content:{...primary.content, locale:"en" as const, legal:null,categories:primary.content.categories.map((row) => row._id === "selection" ? {...row,name:"Chef’s selection"} : row)}};
          return {...primary, localizations: {en: english}};
        };`,
      ));
    }
    if (brandFixture) {
      // Render real Astro components together, without replacing the historical Home template.
      const pages = join(directory, "example/src/pages/qa-editorial");
      await mkdir(pages);
      await writeFile(join(pages, "[palette].astro"), `---
import BaseLayout from '../../../../src/layouts/BaseLayout.astro';
import HomePage from '../../../../src/components/HomePage.astro';
import BlockRenderer from '../../../../src/components/blocks/BlockRenderer.astro';
import {resolveVisualTheme} from '../../../../src/types/visual';
import {getContent} from '../../lib/content';
export function getStaticPaths() {
  return ['default', 'override'].map(palette => ({params:{palette}}));
}
const result = await getContent();
const page = result.content.pages.find(page => page.slug === 'inicio')!;
const colors = Astro.params.palette === 'override' ? {
  primary:'#FFFFFF', onPrimary:'#111111', text:'#22332C', separator:'#52756C',
  cardBackground:'#EBF5EE', cardBorder:'#52756C', focus:'#245249',
  buttonBackground:'#183B32', buttonText:'#FFFFFF',
  buttonHoverBackground:'#245249', buttonHoverText:'#FFFFFF',
} : undefined;
const theme = resolveVisualTheme({preset:'modern', colors});
const content = {...result.content, settings:{...result.content.settings, theme}};
const data = {...result, content, analyticsEndpoint: undefined, analyticsId: undefined};
---
<BaseLayout {data} slug="inicio">
  <HomePage {data} />
  <div id="editorial-fixture"><BlockRenderer blocks={page.blocks || []} {content} /></div>
</BaseLayout>
`);
    }
    if (brandFixture) {
      await writeFile(join(directory,"example/src/pages/menu-empty.astro"), `---
import RestaurantPage from '../../../src/components/RestaurantPage.astro';
import {getContent} from '../lib/content';
const original = await getContent();
const data = {...original,content:{...original.content,categories:[],dishes:[]}};
const page = data.content.pages.find((item) => item.slug === 'carta')!;
---
<RestaurantPage {data} {page}/>
`);
      await writeFile(join(directory,"example/src/pages/menu-blocks.astro"), `---
import RestaurantPage from '../../../src/components/RestaurantPage.astro';
import {getContent} from '../lib/content';
const data = await getContent();
const current = data.content.pages.find((item) => item.slug === 'carta')!;
const page = {...current, blocks:[
  {_type:'notice',title:'Aviso editorial',text:'Contenido antes de la carta'},
  {_type:'menuSection',title:'Selección personalizada',categoryIds:['selection']},
  {_type:'menuSection',title:'Otros platos',categoryIds:['temporada']},
]};
---
<RestaurantPage {data} {page}/>
`);
    }
    await run(
      process.execPath,
      [
        ...(brandFixture ? ["--import", intercept] : []),
        join(root, "node_modules/astro/bin/astro.mjs"),
        "build",
        "--root",
        directory,
      ],
      {
        cwd: directory,
        env: {
          ...process.env,
          ASTRO_TELEMETRY_DISABLED: "1",
          SANITY_USE_MOCK: "true",
          SITE_URL: `https://${preset}.example`,
          SITE_BASE: "/preview",
        },
        maxBuffer: 2000000,
      },
    );
    const server = createServer(async (req, res) => {
      try {
        const pathname = new URL(req.url, "http://local").pathname;
        const relative = pathname.replace(/^\/preview\/?/, "");
        const path = resolve(
          directory,
          "dist",
          relative,
          relative.endsWith("/") || !relative ? "index.html" : "",
        );
        assert.ok(path.startsWith(join(directory, "dist") + "/"));
        const body = await readFile(path);
        res.writeHead(200, {
          "Content-Type":
            {
              ".html": "text/html",
              ".js": "text/javascript",
              ".css": "text/css",
              ".svg": "image/svg+xml",
              ".png": "image/png",
            }[extname(path)] || "application/octet-stream",
        });
        res.end(body);
      } catch {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    try {
      for (const width of previewDirectory ? [390, 1440] : [320, 390, 768, 1440]) {
        const context = await browser.newContext({
          viewport: { width, height: 1000 },
          reducedMotion: "reduce",
        });
        await context.route("https://**/*", (route) =>
          route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1100"><rect width="1600" height="1100" fill="#ddd"/></svg>',
          }),
        );
        await context.route(image.url + '*', (route) =>
          route.fulfill({ contentType: "image/webp", body: heroPhoto }),
        );
        const page = await context.newPage(),
          errors = [];
        let googleRequests=0;
        const measurements=[];
        await page.route("https://fixture.supabase.co/functions/v1/analytics-collect", async route => {
          measurements.push(route.request().postDataJSON());
          return route.fulfill({ status:204, headers:{"Access-Control-Allow-Origin":"*"} });
        });
        await page.route(/google-analytics\.com|googletagmanager\.com/, async route => {
          googleRequests++;
          return route.abort();
        });
        page.on("pageerror", (e) => errors.push(e.message));
        if (preset === "modern" && !previewDirectory)
          await page.clock.setFixedTime(new Date('2026-04-04T12:00:00Z'));
        await page.goto(`http://127.0.0.1:${server.address().port}/preview/`, {
          waitUntil: "load",
        });
        assert.equal(
          await page.locator("html").getAttribute("data-preset"),
          preset,
        );
        if (brandFixture) {
          assert.equal(await page.locator('.site-header .restaurant-brand-image').count(), 1);
          assert.equal(await page.locator('.site-footer .restaurant-brand-image').count(), 1);
          assert.match(await page.locator('link[rel="icon"]').getAttribute('href'), /^data:image\/png;base64,/);
          const social = await page.locator('[property="og:image"]').getAttribute('content');
          assert.match(social, /^https:\/\/modern\.example\/preview\/_astro\/.+\.png$/);
          assert.equal(social, await page.locator('[name="twitter:image"]').getAttribute('content'));
          const image = await readFile(join(directory, 'dist', new URL(social).pathname.replace('/preview/', '')));
          assert.equal(image.readUInt32BE(16), 1200);
          assert.equal(image.readUInt32BE(20), 630);
        } else {
          assert.equal(await page.locator('.site-header .restaurant-brand-fallback').count(), 1);
          assert.equal(await page.locator('.site-footer .restaurant-brand-fallback').count(), 1);
          assert.match(await page.locator('link[rel="icon"]').getAttribute('href'), /^data:image\/svg\+xml,/);
        }
        assert.equal(await page.getByText("HIDDEN_CONTENT").count(), 0);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1 ? [] :
          Array.from(document.querySelectorAll('body *')).filter(el => el.getBoundingClientRect().right > innerWidth+1)
            .slice(0,12).map(el=>[el.tagName,el.className.toString(),el.parentElement?.className.toString(),el.textContent?.slice(0,40),Math.round(el.getBoundingClientRect().right)]));
        assert.deepEqual(overflow, [], `${preset} ${width}: overflow`);
        if (previewDirectory) {
          await page.locator(".hero-photo img").evaluate((image) => image.decode());
          await page.screenshot({path: `review/${preset}-home-${width}.png`});
          await page.goto(`http://127.0.0.1:${server.address().port}/preview/carta/`);
          await page.waitForFunction(() => document.querySelector('[data-category-menu]')?.dataset.view === 'categories');
          const picture = page.locator('.menu-browser-tile img').first();
          await picture.evaluate((img) => img.decode());
          await page.screenshot({path: `review/${preset}-menu-${width}.png`});
          assert.deepEqual(errors, []);
          await context.close();
          continue;
        }
        const contrast = (element, kind = 'text') => element.evaluate((node, kind) => {
          const style = getComputedStyle(node);
          const rgb = (css) => css.match(/[0-9.]+/g).map(Number);
          const own = style.backgroundColor;
          let surface = node;
          while (surface && getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement;
          const backdrop = kind === 'focus' && own !== 'rgba(0, 0, 0, 0)' ? surface?.parentElement : surface;
          const light = (css) => rgb(css).slice(0, 3).map(n => n / 255)
            .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
            .reduce((sum, n, index) => sum + n * [.2126, .7152, .0722][index], 0);
          const [high, low] = [light(kind === 'focus' ? style.outlineColor : style.color), light(getComputedStyle(backdrop || document.documentElement).backgroundColor)].sort((a,b) => b - a);
          return (high + .05) / (low + .05);
        }, kind);
        if (preset === 'modern') {
          // The analytics prompt may overlay controls. Perform interaction checks after dismissal.
          const analytics = page.getByRole('button', { name: 'Rechazar todas' });
          if (await analytics.isVisible()) await page.locator('dialog').evaluate(dialog => dialog.close());
        }
        for (const selector of ['.block-notice p', '.block-cards article p', '.block-faq summary', '.reservation-band .text-link', '.site-header nav a', '.footer-top p']) {
          const target = page.locator(selector).first();
          const ratio = await contrast(target);
          assert.ok(ratio >= 4.5, `${preset} ${selector} text ${ratio}`);
        }
        if (preset !== 'modern') {
          for (const selector of ['.site-header nav a', '.site-footer a', '.reservation-band .text-link', '.block-cards a', '.block-notice a']) {
            const target = page.locator(selector).first();
            await target.hover();
            const ratio = await contrast(target);
            assert.ok(ratio >= 4.5, `${preset} ${selector} hover ${ratio}`);
          }
          await page.keyboard.press('Tab');
          for (const selector of ['.site-header nav a', '.block-faq summary']) {
            const target = page.locator(selector).first();
            await target.focus();
            const ratio = await contrast(target, 'focus');
            assert.ok(ratio >= 3, `${preset} ${selector} focus ${ratio}`);
          }
        }
        if (brandFixture) {
          for (const variant of ["default", "override"]) {
            await page.goto(`http://127.0.0.1:${server.address().port}/preview/qa-editorial/${variant}/`);
            const story = page.locator('.story-copy > p:not(.eyebrow)');
            assert.equal(await story.count(), 1);
            const selectorList = ['.block-notice p','.block-cards article p','.block-faq summary','.reservation-band a'];
            assert.ok(await contrast(story) >= 4.5, `${variant} story`);
            for (const selector of selectorList) {
              const target = page.locator('#editorial-fixture ' + selector).first();
              assert.ok(await contrast(target) >= 4.5, `${variant} ${selector}`);
            }
            const cta = page.locator('#editorial-fixture .reservation-band a').first();
            await cta.hover();
            assert.ok(await contrast(cta) >= 4.5, `${variant} CTA hover`);
            const faq = page.locator('#editorial-fixture .block-faq summary');
            await page.keyboard.press('Tab');
            await faq.focus();
            assert.ok(await contrast(faq, 'focus') >= 3, `${variant} FAQ focus`);
            assert.equal(await faq.evaluate(node => getComputedStyle(node).outlineStyle), 'solid');
            if (variant === 'override') {
              assert.equal(await story.evaluate(node => getComputedStyle(node).color), 'rgb(17, 17, 17)');
              assert.equal(await page.locator('.story-preview').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(255, 255, 255)');
              assert.equal(await page.locator('#editorial-fixture .block-cards article').evaluate(node => getComputedStyle(node).borderTopColor), 'rgb(82, 117, 108)');
              assert.equal(await page.locator('#editorial-fixture .block-cards article').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(235, 245, 238)');
              assert.equal(await page.locator('#editorial-fixture .block-notice p').evaluate(node => getComputedStyle(node).color), 'rgb(34, 51, 44)');
              assert.equal(await faq.evaluate(node => getComputedStyle(node).outlineColor), 'rgb(36, 82, 73)');
              await cta.hover();
              assert.equal(await cta.evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(36, 82, 73)');
            }
            await page.screenshot({path: `review/modern-editorial-${variant}-${width}.png`, fullPage: true});
          }
          await page.goto(`http://127.0.0.1:${server.address().port}/preview/`);
        }
        if (width === 1440) {
          const styles = await page.evaluate(() =>
            Object.fromEntries(
              [
                ["hero", ".block-hero"],
                ["gallery", ".gallery-composition"],
                ["cta", ".reservation-band"],
              ].map(([key, selector]) => [
                key,
                getComputedStyle(document.querySelector(selector)).display,
              ]),
            ),
          );
          assert.deepEqual(styles, expected[preset]);
        }
        const dialog = page.getByRole("dialog");
        if (preset === "modern") {
          await dialog.waitFor();
          assert.equal(measurements.length, 0);
          const cookiesPolicy = dialog.getByRole("link", {name:"Política de cookies"});
          assert.equal(await cookiesPolicy.getAttribute("href"), "/preview/cookies/");
          const policyLink = await cookiesPolicy.evaluate(link => link.href);
          await page.goto(policyLink);
          await page.getByRole("heading", {name:"Política de cookies"}).waitFor();
          assert.equal(await dialog.isVisible(), false);
          assert.equal(measurements.length, 0);
          await page.goBack();
          await dialog.waitFor();
          const reject=page.getByRole("button",{name:"Rechazar todas"});
          const accept=page.getByRole("button",{name:"Aceptar todas"});
          assert.equal(await reject.evaluate(el=>getComputedStyle(el).backgroundColor), await accept.evaluate(el=>getComputedStyle(el).backgroundColor));
          await reject.focus();
          await page.keyboard.press("Enter");
          assert.equal(measurements.length, 0);
          await page.reload();
          await page.getByRole("button",{name:"Configurar cookies"}).click();
          const measured=page.waitForRequest("https://fixture.supabase.co/functions/v1/analytics-collect");
          await accept.click();
          const first=(await measured).postDataJSON();
          assert.equal(first.language,"es");
          assert.equal(first.page,"inicio");
          assert.deepEqual(first.events,["page_view"]);
          assert.deepEqual(Object.keys(first).sort(),["channel","client","device","events","language","page","session","site"]);
          assert.equal(googleRequests,0);
          await page.getByRole("button",{name:"Configurar cookies"}).click();
          await page.getByRole("checkbox",{name:"Google Analytics"}).uncheck();
          await page.getByRole("button",{name:"Guardar preferencias"}).click();
          assert.equal(await page.evaluate(()=>localStorage.getItem("restaurant-analytics-session:G-EXAMPLE01")),null);
          const previous=measurements.length;
          await page.evaluate(()=>document.dispatchEvent(new Event("astro:page-load")));
          await page.waitForLoadState("networkidle");
          assert.equal(measurements.length,previous);
          const englishHome = page.getByLabel("Idioma", {exact:true});
          assert.deepEqual(await englishHome.locator('option').allTextContents(), ['ES','EN']);
          await englishHome.focus();
          await englishHome.selectOption('en');
          await page.waitForURL("**/preview/en/");
          assert.equal(await page.locator("html").getAttribute("data-analytics-id"), null);
          const policies = page.getByRole("navigation", {name:"Legal and privacy"});
          const fallback = policies.getByRole("link", {name:"Privacy policy"});
          assert.equal(await fallback.getAttribute("href"), "/preview/privacidad/");
          assert.equal(await fallback.getAttribute("hreflang"), "es");
          assert.equal(measurements.length,previous);
        } else {
          assert.equal(await dialog.count(), 0);
        }
        await page.screenshot({
          path: `review/${preset}-${width}.png`,
          fullPage: true,
        });
        await page.getByRole("link",{name:preset === "modern" ? "Legal notice" : "Aviso legal"}).click();
        await page.getByRole("heading",{level:1,name:"Aviso legal"}).waitFor();
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), `https://${preset}.example/preview/aviso-legal/`);
        assert.equal(await page.evaluate(()=>window.legalInjected), undefined);
        assert.equal(await page.getByText("Titular ficticio de ensayo").count(), 1);

        const menuUrl = `http://127.0.0.1:${server.address().port}/preview/carta/`;
        await page.goto(menuUrl);
        const menu = page.locator('[data-category-menu]');
        assert.equal(await page.locator('.language-switch select').count(), preset === 'modern' ? 1 : 0);
        await page.waitForFunction(() => document.querySelector('[data-category-menu]')?.dataset.view === 'categories');
        if (preset === 'modern') await page.getByText('Modern permanece cerrado hoy.').waitFor();
        const body = page.locator('body');
        await body.evaluate(el => el.style.minHeight = '175vh');
        await page.evaluate(() => window.scrollTo({top:300,behavior:'instant'}));
        await page.waitForFunction(() => {
          const banner = document.querySelector('.closure-notice:not([hidden])');
          const nav = document.querySelector('.header-navigation');
          return nav && nav.getBoundingClientRect().top + 1 >= (banner?.getBoundingClientRect().bottom ?? 0)
            && nav.getBoundingClientRect().top < 175;
        });
        if (preset === 'modern') {
          const picker = page.locator('.header-navigation select');
          await picker.focus();
          assert.equal(await picker.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
          assert.ok(await picker.evaluate(el => el.getBoundingClientRect().left >= el.closest('.header-navigation').querySelector('nav').getBoundingClientRect().right));
        }
        await body.evaluate(el => el.style.removeProperty('min-height'));
        await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
        const tiles = menu.locator('.menu-browser-tile');
        assert.equal(await tiles.count(), 3);
        assert.equal((await tiles.first().textContent()).trim().startsWith('De temporada'),true);
        assert.equal(await tiles.first().locator('img').count(),0);
        const photo = tiles.filter({has:page.locator('img')});
        assert.equal(await photo.count(), 1);
        await photo.locator('img').evaluate((image) => image.decode());
        const columns = await menu.locator('.menu-browser-grid').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
        if (width <= 720) assert.equal(columns,2,`${preset}: selector móvil`);
        assert.equal(await page.locator('.menu-browser').evaluate((el) => el.getBoundingClientRect().right <= innerWidth+1),true);
        if (width === 390 || width === 1440) await page.screenshot({path:`review/menu-${preset}-${width}-selector.png`,fullPage:true});
        const anchor = await photo.getAttribute('href');
        await photo.focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(`**/${anchor}`);
        const section = menu.locator('[data-category-id="selection"]');
        await section.locator('[data-category-title]:focus').waitFor();
        assert.equal(await section.isVisible(), true);
        assert.equal(await menu.locator('[data-category-id]:visible').count(),1);
        assert.equal(await section.locator('[data-category-title]').evaluate((el)=> el===document.activeElement),true);
        assert.equal(await section.evaluate((el)=>getComputedStyle(el).animationName),'none');
        assert.match(await section.locator('.price').innerText(),/18.*€/);
        assert.match(await section.locator('small').innerText(),/Alérgenos/);
        await section.locator('.menu-dish-photo img').evaluate((image)=>image.decode());
        await page.evaluate(()=>window.scrollTo(0,0));
        if (width === 390 || width === 1440) await page.screenshot({path:`review/menu-${preset}-${width}-categoria.png`,fullPage:true});
        await menu.locator('.menu-browser-end-category:visible').click();
        await menu.locator('.menu-browser-tile:focus').filter({has:page.locator('img')}).waitFor();
        await page.goBack();
        await page.waitForURL(`**/${anchor}`);
        assert.equal(await section.isVisible(),true);
        await page.goForward();
        await page.waitForURL('**/#categorias');
        assert.equal(await tiles.first().isVisible(),true);
        await menu.getByRole('link',{name:'Ver toda la carta'}).click();
        await page.waitForURL('**/#toda-la-carta');
        assert.equal(await menu.locator('[data-category-id]:visible').count(),3);
        await page.goto(menuUrl+'#categoria-postres');
        await page.waitForFunction(()=>document.querySelector('[data-category-menu]')?.dataset.view==='category');
        assert.match(await menu.locator('[data-category-id="postres"] .empty-state').innerText(),/próximamente/);
        await page.goto(menuUrl+'#nombre-editado--selection');
        await page.waitForFunction(()=>document.querySelector('[data-category-menu]')?.dataset.view==='category');
        assert.equal(await section.isVisible(),true);
        if (preset === 'modern' && width === 390) {
          const title = await section.locator('[data-category-title]').innerText();
          await menu.locator('.menu-browser-end-category:visible').click();
          await photo.click();
          const language = page.getByLabel('Idioma', {exact:true});
          assert.match(await menu.getAttribute('data-language-hash'),/--selection$/);
          await language.selectOption('en');
          await page.waitForURL('**/en/carta/#*--selection');
          await page.getByRole('heading',{name:'Chef’s selection',exact:true}).waitFor();
          await page.goBack();
          await page.getByRole('heading',{name:title,exact:true}).waitFor();
          await page.goForward();
          await page.getByRole('heading',{name:'Chef’s selection',exact:true}).waitFor();
          await page.getByRole('link',{name:'All categories'}).first().click();
          await page.getByRole('heading',{name:'Categories',exact:true}).waitFor();
          await page.getByRole('link',{name:'View the full menu'}).click();
          await page.getByLabel('Language', {exact:true}).selectOption('es');
          await page.waitForURL('**/preview/carta/#toda-la-carta');
          await page.waitForFunction(()=>document.querySelector('[data-category-menu]')?.dataset.view==='all');
          await page.getByRole('link',{name:'Todas las categorías',exact:false}).first().click();
          await page.emulateMedia({reducedMotion:'no-preference'});
          assert.equal(await menu.locator('[data-menu-index]').evaluate((el)=>getComputedStyle(el).animationDuration),'0.18s');
          await page.goto(new URL('../menu-empty/',menuUrl).href);
          await page.getByText('La carta estará disponible próximamente.',{exact:true}).waitFor();
          assert.equal(await page.locator('[data-menu-results]').count(),0);
          await page.goto(new URL('../menu-blocks/#block-1-categoria-selection',menuUrl).href);
          await page.waitForFunction(()=>document.querySelector('[data-category-menu]')?.dataset.view==='category');
          assert.equal(await page.getByRole('heading',{name:'Selección personalizada'}).isVisible(),true);
          assert.equal(await page.getByText('Contenido antes de la carta').isVisible(),true);
          assert.equal(await page.locator('[data-category-menu]').count(),1);
          assert.equal(await page.locator('[data-menu-results] [data-category-id]').count(),1);
          assert.equal(await page.locator('.menu-layout #block-2-categoria-temporada').isVisible(),true);
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),true,`${preset} ${width}: menu overflow`);
        assert.deepEqual(errors, []);
        await context.close();
      }
      if (preset === 'modern' && !previewDirectory) {
        const noJs = await browser.newContext({
          javaScriptEnabled:false,
          reducedMotion:'reduce',
          viewport:{width:320,height:820},
        });
        const page = await noJs.newPage();
        await page.route(image.url+'*',(route)=>route.fulfill({contentType:'image/webp',body:heroPhoto}));
        await page.goto(`http://127.0.0.1:${server.address().port}/preview/carta/#categoria-selection`);
        assert.equal(await page.locator('[data-category-menu]').getAttribute('data-view'),null);
        const fallback = page.getByRole('navigation', {name:'Idioma'});
        assert.deepEqual(await fallback.getByRole('link').allTextContents(), ['ES','EN']);
        assert.equal(await page.locator('[data-category-id]:visible').count(),3);
        await page.getByRole('heading',{name:dish,exact:true}).waitFor();
        const fullMenuLink = page.getByRole('link',{name:'Ver toda la carta'});
        await fullMenuLink.focus();
        await fullMenuLink.press('Enter');
        await page.waitForURL('**/#toda-la-carta');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),true);
        await noJs.close();
      }
    } finally {
      await new Promise((r) => server.close(r));
    }
  }
  console.log(
    "Nine preset layouts verified in mobile/desktop builds; no JS errors, hidden content or page overflow.",
  );
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
