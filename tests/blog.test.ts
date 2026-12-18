import assert from "node:assert/strict";
import { test } from "node:test";
import { demoContent } from "../example/demo";
import {getPublishedPages,getNavigation} from "../src/lib/pages";
import {indexableUrls} from "../src/lib/site-index";
import {contentSchema} from "../src/types/content";
test("registra rutas, enlace y sitemap del blog solo cuando está activado",()=>{
 const content=contentSchema.parse({...demoContent,settings:{...demoContent.settings,isFictional:false}, blogEnabled:true,posts:[{
  slug:"temporada", title:"Temporada", excerpt:"Producto de temporada.",publishedAt:"2026-10-25",
  image:{url:"https://cdn.sanity.io/sample.webp",alt:"Producto"},body:[],seo:{title:"Temporada",description:"Carta de otoño"},
 }]});
 assert.ok(getPublishedPages(content).some(page=>page.slug==="blog/temporada"));
 assert.ok(getNavigation(content).some(page=>page.href==="/blog/"));
 assert.ok(indexableUrls({source:"sanity",content},new URL("https://example.test")).some(url=>url.endsWith("/blog/temporada/")));
 const disabled={...content,blogEnabled:false};
 assert.ok(!getPublishedPages(disabled).some(page=>page.slug.startsWith("blog")));
 assert.ok(!getNavigation(disabled).some(page=>page.href==="/blog/"));
});
