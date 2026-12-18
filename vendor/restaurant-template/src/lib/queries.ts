// Una instantánea coherente: solo documentos publicados, resueltos en build.
export const restaurantQuery = `{
 "analyticsEndpoint": *[_id=="restaurant-analytics" && _type=="restaurantAnalytics" && enabled==true][0].endpoint,
 "analyticsId": *[_id=="restaurant-analytics" && _type=="restaurantAnalytics" && enabled==true][0].measurementId,
 "enabledLanguages": coalesce(*[_id == "restaurant-localization" && _type=="restaurantLocalization"][0].enabledLanguages,[]),
 "availability": *[_id=="restaurant-page-availability" && _type=="restaurantPageAvailability"][0]{disabled,galleryEnabled},
 "galleryTranslations": *[_id=="restaurant-gallery"][0].translations,
 "publicationRevisions": *[_type in ["settings","page","category","dish","story","gallery","legal","post","blogConfiguration","restaurantLocalization","restaurantAnalytics","restaurantPageAvailability"]]{_id,_rev},
 "publishedDocumentCount": count(*[_type in ["settings", "page", "category", "dish", "story", "gallery", "legal", "post", "blogConfiguration","restaurantLocalization"]]),
 "blogEnabled": coalesce(*[_id == "restaurant-blog" && _type == "blogConfiguration"][0].enabled,false),
 "posts": select(*[_id == "restaurant-blog" && _type == "blogConfiguration"][0].enabled == true =>
  *[_type == "post" && coalesce(visible,true)] | order(publishedAt desc, slug.current asc){"slug":slug.current,title,excerpt,publishedAt,body,translations,"noindex":coalesce(noindex,false),"image":image{_key,"url":asset->url,alt},seo{title,description,"image":image{_key,"url":asset->url,alt}}},[]),
 "legal": *[_type == "legal" && _id == "restaurant-legal"][0],
 "settings": *[_type == "settings" && _id == "restaurant-settings"][0]{translations,name,tagline,concept,address,email,phone,isFictional,reservationUrl,editorial,socialImage{_key,"url":asset->url,alt},logo{_key,"url":asset->url,alt},"theme":coalesce(theme,{}),"modules":coalesce(modules,[]),categoryOrder,closures{dates,message,timeZone},hours[]{_key,days,time,weekdays,periods[]{start,end}}},
 "pages": *[_type == "page"] | order(select(slug.current == "inicio" => 0, slug.current == "carta" => 1, slug.current == "restaurante" => 2, slug.current == "reservas" => 3, 4) asc, slug.current asc){"documentId":_id,"slug":slug.current,"status":coalesce(status,"published"),"noindex":coalesce(noindex,false),"showInNavigation":coalesce(showInNavigation,true),"navigationOrder":coalesce(navigationOrder,select(slug.current == "inicio" => 0,slug.current == "carta" => 1,slug.current == "restaurante" => 2,slug.current == "reservas" => 3,4)),navigationLabel,composition,translations,
  "blocks":coalesce(blocks[]{...,"image":image{_key,"url":asset->url,alt},"images":images[]{_key,"url":asset->url,alt},"categoryIds":coalesce(categories[]._ref,[]),"dishIds":coalesce(dishes[]._ref,[]),items[]{...,"image":image{_key,"url":asset->url,alt}}},[]),
  "eyebrow":coalesce(eyebrow,""),title,"intro":coalesce(intro,""),"image":image{_key,"url":asset->url,alt},seo{title,description,"image":image{_key,"url":asset->url,alt}}},
 "categories": *[_type == "category"] | order(order asc, name asc){_id,translations,name,note,"visible":coalesce(visible,true),"order":coalesce(order,0)},
 "dishes": *[_type == "dish"] | order(order asc, name asc){_id,translations,name,description,price,"visible":coalesce(visible,true),"order":coalesce(order,0),"tags":coalesce(tags,[]),"categoryId":category._ref,allergens,allergenCodes,available,featured,"image":image{_key,"url":asset->url,alt}},
 "story": *[_type == "story" && _id == "restaurant-story"][0]{translations,title,body,philosophy,chefName,chefBio,"image":image{_key,"url":asset->url,alt}},
 "gallery": coalesce(*[_type == "gallery" && _id == "restaurant-gallery"][0].images[]{_key,"url":asset->url,alt},[])
}`;
