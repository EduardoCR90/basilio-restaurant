import { categoryAnchor } from './menu-navigation';
import { pageAvailabilitySchema, pageDisabled } from "./page-availability";
import {legalPublicationReady,legalRoutes} from "../types/legal";
import type { Content } from '../types/content';
import { dictionary, uiCopy } from "./i18n";
import { routeForSlug } from '../types/routes';
const legacyLabels:Record<string,string> = {inicio:'Inicio',carta:'La carta',restaurante:'La casa',reservas:'Reservas'};
export function getPublishedPages(content:Content): Content['pages'] {
 const copy=dictionary(content.locale);
 const availability = pageAvailabilitySchema.parse(content.availability ?? {});
 const pages=content.pages.filter(p =>
  p.slug === 'inicio' || p.slug === 'carta' || (p.status === 'published' && !pageDisabled(p, availability)),
 );
 if (availability.galleryEnabled && !availability.disabled.includes('route:galeria') &&
     !content.pages.some(page=>page.slug==='galeria')) {
  const title = copy.gallery;
  pages.push({slug:'galeria',title,eyebrow:'',intro:'',status:'published',noindex:false,
    showInNavigation:true,navigationOrder:4,seo:{title,description:title+' · '+content.settings.name}});
 }
 if (content.blogEnabled && !pages.some(page=>page.slug==='blog')) {
  pages.push({slug:'blog',title:copy.blog,eyebrow:'',intro:'',status:'published',noindex:false,
    showInNavigation:true,navigationOrder:99,seo:{title:copy.blog+' · '+content.settings.name,description:copy.news+' '+content.settings.name}});
  pages.push(...content.posts.map(post=>({
    slug:'blog/'+post.slug,title:post.title,eyebrow:'',intro:post.excerpt,status:'published' as const,
    noindex:post.noindex,showInNavigation:false,navigationOrder:99,seo:{...post.seo,image:post.seo.image??post.image},
  })));
 }
 if (!content.legal || !legalPublicationReady(content.legal)) return pages;
 const legalPages=Object.entries(legalRoutes).filter(([slug])=>!pages.some(page=>page.slug===slug))
  .map(([slug,{title: originalTitle}])=>{const type=uiCopy(content.locale);const title=content.locale?({'aviso-legal':type.notice,privacidad:type.privacyPolicy,cookies:type.cookiePolicy} as Record<string,string>)[slug]:originalTitle;return {slug,title,eyebrow:'',intro:'',status:'published' as const,
    noindex:true,showInNavigation:false,navigationOrder:0,seo:{title,description:title+' · '+content.settings.name}};});
 return [...pages,...legalPages];
}
export function getPageBySlug(content:Content, slug:string) { return getPublishedPages(content).find(p => p.slug === slug); }
export function getNavigation(content:Content) {
 return getPublishedPages(content).filter(p => p.showInNavigation).sort((a,b) => a.navigationOrder-b.navigationOrder).map(p => ({href:routeForSlug(p.slug),label:p.navigationLabel || (content.locale ? ({inicio:dictionary(content.locale).home,carta:dictionary(content.locale).menu,restaurante:dictionary(content.locale).story,reservas:dictionary(content.locale).reservations} as Record<string,string>)[p.slug] : legacyLabels[p.slug]) || p.title}));
}
export function getMenu(content:Content, categoryIds:string[] = [], dishIds:string[] = []) {
 const positions = new Map((content.settings.categoryOrder ?? []).map((id, index) => [id, index]));
 const position = (id: string) => positions.get(id) ?? Number.MAX_SAFE_INTEGER;
 const categories = content.categories.filter(c => c.visible && (!categoryIds.length || categoryIds.includes(c._id)))
   .sort((a,b) => position(a._id) - position(b._id) || a.order-b.order);
 const dishes = content.dishes.filter(d => d.visible && categories.some(c => c._id === d.categoryId) && (!dishIds.length || dishIds.includes(d._id))).sort((a,b) => a.order-b.order);
 return {categories,dishes};
}

export function getHomeHref(content:Content):string|undefined {
 const pages=getPublishedPages(content);
 const home=pages.find(p=>p.slug === 'inicio') || pages[0];
 return home ? routeForSlug(home.slug) : undefined;
}

export function staticRestaurantRoutes(data: import('../types/content').ContentResult) {
  const menuAnchors = Object.fromEntries(data.content.categories.map((category) => [category._id, categoryAnchor(category)]));
  const versions = [['es',data] as const,...Object.entries(data.localizations??{})];
  const routes = versions.flatMap(([locale,version]) => getPublishedPages(version.content).map(page=>({
    locale,version,page,path: (locale==='es'?'':'/'+locale)+routeForSlug(page.slug),
  })));
  return routes.map(({version,page,path}) => {
    const alternateRoutes = Object.fromEntries(routes.filter((item)=>item.page.slug===page.slug).map((item)=>[item.locale,item.path]));
    const parameter=path.replace(/^\/+|\/+$/g,'');
    return {params:{slug:parameter || undefined},props:{data:{...version,alternateRoutes,menuAnchors,primaryPaths:routes.filter(item=>item.locale==='es').map(item=>item.path)},page},path,alternates:alternateRoutes};
  });
}
