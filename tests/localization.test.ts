import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse,evaluate } from 'groq-js';
import { demoContent } from '../example/demo';
import { restaurantQuery } from '../src/lib/queries';
import { createContentLoader } from '../src/lib/content';
import { staticRestaurantRoutes } from '../src/lib/pages';
import { localizableFields, localizedDocument, localizedHash } from '../src/types/localization';
import { localizedPath } from '../src/lib/paths';
import { indexableUrls } from '../src/lib/site-index';
import { restaurantConfig } from '../example/restaurant.config';

test('build routes use localized CMS fields, preserve Spanish URLs and exclude unreviewed legal translations', async (t) => {
  const fixtures = [
    {...demoContent.settings,isFictional:false,_id:'restaurant-settings',_type:'settings',_rev:'s'},
    {...demoContent.story,_id:'restaurant-story',_type:'story',_rev:'st'},
    ...demoContent.pages.map(page=>({...page,_id:'page-'+page.slug,_type:'page',slug:{current:page.slug},_rev:'p'})),
    {...demoContent.pages[0],_id:'page-carta',_type:'page',slug:{current:'carta'},_rev:'m'},
    ...demoContent.categories.map(category=>({...category,_type:'category',_rev:'c'})),
    ...demoContent.dishes.map(dish=>({...dish,_type:'dish',_rev:'d',category:{_ref:dish.categoryId}})),
    {_id:'restaurant-gallery',_type:'gallery',_rev:'g',images:[]},
    {_id:'restaurant-localization',_type:'restaurantLocalization',_rev:'l',enabledLanguages:['en']},
  ];
  const dataset = await Promise.all(fixtures.map(async (doc) => ({
    ...doc,
    translations: [{_key:'en',language:'en',fields:await Promise.all(localizableFields(doc,doc._type).map(async (item,index)=>({
      _key:String(index),path:item.path,sourceHash:await localizedHash(item.source),text:'English '+item.source,origin:'automatic',
    })))}],
  })));
  const updated = dataset.map(doc => {
    if (doc._id === 'restaurant-settings') {
      // The persisted rows acquire keys after their translations have been stored.
      return { ...doc, hours: demoContent.settings.hours.map((hour, i) => ({...hour, _key: 'hour-' + i})) };
    }
    if (doc._id === demoContent.dishes[0]._id) return { ...doc, allergenCodes: ['milk'] };
    return doc;
  });
  const raw = await (await evaluate(parse(restaurantQuery),{dataset:updated})).get();
  const configuration={...restaurantConfig,sanity:{projectId:'testproj',dataset:'production'}};
  const get= createContentLoader({configuration,fetchPublished:async()=>raw});
  const result=await get.getContent();
  const routes=staticRestaurantRoutes(result);
  assert.ok(routes.some(route=>route.path==='/' && route.props.page.slug==='inicio'));
  const en=routes.find(route=>route.path==='/en/carta/');
  assert.ok(en?.props.page.title.startsWith('English'));
  assert.equal(en?.alternates.es,'/carta/');
  const english = result.localizations?.en;
  assert.ok(english);
  assert.equal(english.content.settings.hours[0].days, 'English ' + demoContent.settings.hours[0].days);
  assert.deepEqual(english.content.dishes.find(d => d._id === demoContent.dishes[0]._id)?.allergenCodes, ['milk']);
  assert.deepEqual(result.content.dishes.find(d => d._id === demoContent.dishes[0]._id)?.allergenCodes, ['milk']);
  assert.ok(indexableUrls(result,new URL('https://restaurant.example.test')).some(url=>url.includes('/en/carta/')));
  assert.equal(localizedPath('/carta/#menu',{locale:'en',localizedPaths:new Set(['/carta/'])}),'/en/carta/#menu');
  assert.equal(localizedPath('/privacidad/',{locale:'en',localizedPaths:new Set(['/carta/'])}),'/privacidad/');
  assert.equal(result.localizations?.de,undefined);
  // Scoped appearance publications change assets without translating editorial settings.
  for (const field of ['logo', 'socialImage'] as const) await t.test(`appearance can publish ${field} without translating settings`, async () => {
    for (const [asset, alt] of [['one','Marca original'],['two','Descripción distinta'],[null,null]]) {
      const branding = structuredClone(raw);
      branding.settings[field] = asset ? { url: `https://cdn.sanity.io/images/testproj/production/${asset}-96x64.png`, alt } : null;
      const translated = await localizedDocument(branding.settings, 'settings', 'en');
      assert.equal(translated.complete, true, `missing ["${field}","alt"]`);
      const result = await createContentLoader({configuration,fetchPublished:async()=>branding}).getContent();
      assert.equal(result.localizations?.en?.content.settings[field]?.alt ?? null, alt);
      assert.ok(staticRestaurantRoutes(result).some(route => route.path === '/en/carta/'));
    }
  });
  const branded = structuredClone(raw.settings);
  branded.logo = { url: 'https://cdn.sanity.io/images/testproj/production/logo-96x64.png', alt: 'Nombre del restaurante' };
  branded.socialImage = { ...branded.logo, alt: 'Fotografía en español' };
  branded.translations[0].fields.push({
    _key: 'manual-brand', path: '["socialImage","alt"]', sourceHash: await localizedHash('Una descripción anterior'),
    text: 'Manual social description', origin: 'manual',
  }, {
    _key: 'stale-logo', path: '["logo","alt"]', sourceHash: await localizedHash('Otra marca'),
    text: 'Stale brand', origin: 'automatic',
  });
  const retained = await localizedDocument(branded, 'settings', 'en');
  assert.equal(retained.document.socialImage.alt, 'Manual social description');
  assert.equal(retained.document.logo.alt, branded.logo.alt);
  const missingEditorial = structuredClone(branded);
  missingEditorial.tagline = 'Nuevo texto obligatorio';
  assert.equal((await localizedDocument(missingEditorial, 'settings', 'en')).complete, false);

  const incomplete = structuredClone(raw);
  incomplete.pages[0].translations = [];
  await assert.rejects(createContentLoader({
    configuration,environment:{SANITY_ALLOW_DEMO_FALLBACK:'true'},mockContent:demoContent,fetchPublished:async()=>incomplete,
  }).getContent(),/versión multilingüe/);
  raw.enabledLanguages = [];
  const disabled=await createContentLoader({configuration,fetchPublished:async()=>raw}).getContent();
  assert.ok(!staticRestaurantRoutes(disabled).some(route=>route.path==='/en/'));
});

test('opening hours retain positional translations only when an added Sanity key refers to the same source', async () => {
  const legacy = { days: 'Lunes a viernes', time: '13:00–16:00' };
  const positional = {
    _key: 'legacy-days',
    path: '["hours","#0","days"]',
    sourceHash: await localizedHash(legacy.days),
    text: 'Monday to Friday',
    origin: 'automatic',
  };
  const doc = { hours: [{ ...legacy, _key: 'existing-hour' }] };
  const translate = (hours: typeof doc.hours, extra: typeof positional[] = []) =>
    localizedDocument({ hours, translations: [{ _key: 'en', language: 'en', fields: [positional, ...extra] }] }, 'settings', 'en');
  const result = await translate(doc.hours);
  assert.equal(result.complete, true);
  assert.deepEqual(result.document.hours, [{ ...doc.hours[0], days: 'Monday to Friday' }]);
  assert.equal((await translate([{ ...doc.hours[0], days: 'Sábados' }])).complete, false);

  const keyed = { ...positional, _key: 'keyed-days', path: '["hours","@existing-hour","days"]', text: 'Weekdays', origin: 'manual' };
  assert.equal((await translate(doc.hours, [keyed])).document.hours[0].days, 'Weekdays');
  assert.equal((await translate(doc.hours, [{ ...keyed, origin: 'automatic', sourceHash: await localizedHash('Domingos') }])).complete, false);
});
