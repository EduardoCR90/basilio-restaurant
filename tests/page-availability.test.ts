import { test } from "node:test";
import assert from "node:assert/strict";
import { demoContent } from "../example/demo";
import { resolvePublishedContent } from "../src/lib/published-content";
import { getNavigation, staticRestaurantRoutes } from "../src/lib/pages";
import { indexableUrls } from "../src/lib/site-index";
import { editorialHref } from "../src/lib/paths";

test("retira y restituye rutas comerciales y sus alternates sin editar el contenido original", () => {
  const raw = {
    ...demoContent,
    publishedDocumentCount: 9,
    settings: { ...demoContent.settings, isFictional: false },
    pages: [
      ...demoContent.pages.map(page => ["inicio","carta"].includes(page.slug) ? {...page,status:"hidden"} : page),
      { ...demoContent.pages[0], slug:"carta", status:"hidden" },
      { ...demoContent.pages[0], slug:"restaurante" },
      { ...demoContent.pages[0], documentId:"experience", slug:"experiencia" },
    ],
  };
  const make = (disabled: string[], galleryEnabled = false) => {
    const data = resolvePublishedContent({ ...raw, availability: { disabled, galleryEnabled } }, {
      requiredSlugs: ["inicio","carta","restaurante","reservas"],
    });
    const english = { ...data, content: { ...data.content, locale:"en" as const } };
    return { ...data, localizations: { en:english } };
  };
  const baseline = make([]);
  const hidden = make(["route:restaurante","route:reservas","page:experience","page:inicio"],true);
  const routes = staticRestaurantRoutes(hidden);
  const paths = routes.map(route => route.path);
  for (const route of ["/","/carta/","/galeria/","/en/","/en/carta/","/en/galeria/"]) assert.ok(paths.includes(route), route);
  for (const route of ["/restaurante/","/reservas/","/experiencia/","/en/restaurante/","/en/reservas/","/en/experiencia/"]) {
    assert.ok(!paths.includes(route), route);
    assert.ok(!routes.some(current => Object.values(current.alternates).includes(route)));
    assert.ok(!indexableUrls(hidden, new URL("https://example.test/")).some(url => new URL(url).pathname === route));
  }
  assert.ok(!getNavigation(hidden.content).some(link=>link.href==="/restaurante/"));
  assert.equal(editorialHref("/reservas/#contacto",{localizedPaths:new Set(paths)}),undefined);
  assert.equal(editorialHref("/carta/",{localizedPaths:new Set(paths)}),"/carta/");
  assert.deepEqual(hidden.content.story, baseline.content.story);
  const restored = make([]);
  assert.deepEqual(staticRestaurantRoutes(restored), staticRestaurantRoutes(baseline));
});

test("el dato incompleto de una página retirada no invalida el resto de rutas", () => {
  const raw = {
    ...demoContent, publishedDocumentCount: 7,
    availability:{disabled:["route:restaurante","page:optional"]},
    story:{title:"Historia incompleta"},
    pages:[...demoContent.pages,{...demoContent.pages[0],slug:"carta"},{documentId:"optional",slug:"opcional"}],
  };
  const resolved = resolvePublishedContent(raw, {requiredSlugs:["inicio","carta","restaurante","opcional"]});
  assert.equal(resolved.content.story,null);
  assert.ok(getNavigation(resolved.content).some(link=>link.href==="/carta/"));
  assert.ok(!getNavigation(resolved.content).some(link=>link.href==="/opcional/"));
});
