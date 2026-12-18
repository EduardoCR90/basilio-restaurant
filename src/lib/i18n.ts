import { languages, type Language } from '../types/localization';
export const localeNames = languages;
export const openGraphLocales = {es:'es_ES',en:'en_GB',de:'de_DE',fr:'fr_FR',it:'it_IT',pt:'pt_PT'} as const;

const copy = {
 es:['Inicio','La carta','La casa','Reservas','Blog','Novedades de','Volver al blog','No hay entradas publicadas.','Saltar al contenido','Navegación principal','Idiomas','Contacto','Alérgenos','Galería','Proyecto de demostración · Restaurante y datos ficticios · Reservas no activas','Ver carta','Volver arriba'],
 en:['Home','Menu','The restaurant','Reservations','Blog','News from','Back to the blog','No posts yet.','Skip to content','Main navigation','Languages','Contact','Allergens','Gallery','Demo site · Fictional restaurant · Reservations unavailable','View the menu','Back to top'],
 de:['Startseite','Speisekarte','Das Restaurant','Reservierungen','Blog','Neuigkeiten von','Zurück zum Blog','Noch keine Beiträge.','Zum Inhalt','Hauptnavigation','Sprachen','Kontakt','Allergene','Galerie','Demo-Website · Fiktives Restaurant · Keine Reservierungen','Speisekarte ansehen','Nach oben'],
 fr:['Accueil','La carte','Le restaurant','Réservations','Blog','Actualités de','Retour au blog','Aucun article publié.','Aller au contenu','Navigation principale','Langues','Contact','Allergènes','Galerie','Site de démonstration · Restaurant fictif · Réservations indisponibles','Voir la carte','Retour en haut'],
 it:['Home','Il menù','Il ristorante','Prenotazioni','Blog','Notizie da','Torna al blog','Nessun articolo pubblicato.','Vai al contenuto','Navigazione principale','Lingue','Contatti','Allergeni','Galleria','Sito dimostrativo · Ristorante fittizio · Prenotazioni non disponibili','Vedi il menù','Torna in alto'],
 pt:['Início','A ementa','O restaurante','Reservas','Blog','Novidades de','Voltar ao blogue','Ainda não há publicações.','Saltar para o conteúdo','Navegação principal','Idiomas','Contacto','Alergénios','Galeria','Site de demonstração · Restaurante fictício · Reservas indisponíveis','Ver ementa','Voltar ao topo'],
} as const;
export function dictionary(locale: Language = 'es') {
  const [home,menu,story,reservations,blog,news,backBlog,emptyBlog,skip,primaryNav,localePicker,contact,allergens,gallery,demo,viewMenu,backTop]=copy[locale];
  return {home,menu,story,reservations,blog,news,backBlog,emptyBlog,skip,primaryNav,localePicker,contact,allergens,gallery,demo,viewMenu,backTop};
}

const defaults: Record<string, readonly [string,string,string,string,string]> = {
 'Una mesa para compartir':['A table to share','Ein Tisch zum Teilen','Une table à partager','Una tavola da condividere','Uma mesa para partilhar'],
 'COCINA · MESA':['KITCHEN · TABLE','KÜCHE · TISCH','CUISINE · TABLE','CUCINA · TAVOLA','COZINHA · MESA'],
 'COMPARTIR · DISFRUTAR':['SHARE · ENJOY','TEILEN · GENIESSEN','PARTAGER · SAVOURER','CONDIVIDERE · GUSTARE','PARTILHAR · DESFRUTAR'],
 'Nuestra cocina':['Our kitchen','Unsere Küche','Notre cuisine','La nostra cucina','A nossa cozinha'],
 'El sabor de ':['A taste of ','Der Geschmack von ','Le goût de ','Il sapore di ','O sabor de '],
 'lo cercano.':['home.','Heimat.','chez nous.','casa.','casa.'],
 'Conócenos':['Meet us','Lernen Sie uns kennen','Rencontrez-nous','Conoscici','Conheça-nos'],
 'Nuestra selección':['Our selection','Unsere Auswahl','Notre sélection','La nostra selezione','A nossa seleção'],
 'Platos para ':['Dishes to ','Gerichte zum ','Des plats à ','Piatti da ','Pratos para '],
 'disfrutar.':['enjoy.','Genießen.','savourer.','gustare.','desfrutar.'],
 'Ver toda la carta':['View the full menu','Ganze Speisekarte ansehen','Voir toute la carte','Vedi tutto il menù','Ver toda a ementa'],
 'La selección estará disponible próximamente.':['The selection will be available soon.','Die Auswahl ist bald verfügbar.','La sélection sera bientôt disponible.','La selezione sarà presto disponibile.','A seleção estará disponível em breve.'],
 'El restaurante':['The restaurant','Das Restaurant','Le restaurant','Il ristorante','O restaurante'],
 'Nuestra historia':['Our story','Unsere Geschichte','Notre histoire','La nostra storia','A nossa história'],
 'Nuestro equipo':['Our team','Unser Team','Notre équipe','Il nostro team','A nossa equipa'],
 'El espacio':['The space','Der Raum','Le lieu','Lo spazio','O espaço'],
 'Una mirada ':['A look ','Ein Blick ','Un regard ','Uno sguardo ','Um olhar '],
 'al restaurante.':['inside.','ins Restaurant.','sur le restaurant.','al ristorante.','sobre o restaurante.'],
 'Próximamente, nuevas imágenes.':['New photos coming soon.','Neue Fotos folgen.','De nouvelles photos bientôt.','Nuove foto in arrivo.','Novas fotografias em breve.'],
 'Te esperamos ':['See you ','Wir erwarten Sie ','Nous vous attendons ','Ti aspettiamo ','Esperamos por si '],
 'aquí.':['here.','hier.','ici.','qui.','aqui.'],
 'Abrir proveedor de reservas':['Open reservation service','Reservierungsdienst öffnen','Ouvrir le service de réservation','Apri il servizio di prenotazione','Abrir serviço de reservas'],
 'Horarios':['Opening hours','Öffnungszeiten','Horaires','Orari','Horário'],
 'Ubicación':['Location','Standort','Adresse','Dove siamo','Localização'],
 'Las reservas no están activas. No se tramita ni confirma ninguna reserva desde esta web.':['Reservations are currently unavailable on this site.','Reservierungen sind auf dieser Website derzeit nicht möglich.','Les réservations ne sont pas disponibles sur ce site.','Le prenotazioni non sono disponibili su questo sito.','As reservas não estão disponíveis neste site.'],
 'RESTAURANTE':['RESTAURANT','RESTAURANT','RESTAURANT','RISTORANTE','RESTAURANTE'],
 'Una mesa para compartir.':['A table to share.','Ein Tisch zum Teilen.','Une table à partager.','Una tavola da condividere.','Uma mesa para partilhar.'],
 'Tu próxima visita':['Your next visit','Ihr nächster Besuch','Votre prochaine visite','La tua prossima visita','A sua próxima visita'],
 'Nos vemos ':['See you ','Bis ','À ','Ci vediamo ','Até '],
 'pronto.':['soon.','bald.','bientôt.','presto.','breve.'],
 'Información y contacto':['Information and contact','Information und Kontakt','Informations et contact','Informazioni e contatti','Informações e contacto'],
 'Esta selección estará disponible próximamente.':['This selection will be available soon.','Diese Auswahl ist bald verfügbar.','Cette sélection sera bientôt disponible.','Questa selezione sarà presto disponibile.','Esta seleção estará disponível em breve.'],
 'La carta estará disponible próximamente.':['The menu will be available soon.','Die Speisekarte ist bald verfügbar.','La carte sera bientôt disponible.','Il menù sarà presto disponibile.','A ementa estará disponível em breve.'],
 'Precios en euros. Consulta los alérgenos y la disponibilidad con el equipo.':['Prices in euros. Ask our team about allergens and availability.','Preise in Euro. Fragen Sie unser Team nach Allergenen und Verfügbarkeit.','Prix en euros. Demandez à notre équipe les allergènes et la disponibilité.','Prezzi in euro. Chiedi al personale per allergeni e disponibilità.','Preços em euros. Consulte a equipa sobre alergénios e disponibilidade.'],
 'Sin alérgenos declarados':['No allergens declared','Keine Allergene angegeben','Aucun allergène déclaré','Nessun allergene dichiarato','Sem alergénios declarados'],
 'Temporalmente no disponible':['Temporarily unavailable','Vorübergehend nicht verfügbar','Temporairement indisponible','Temporaneamente non disponibile','Temporariamente indisponível'],
};
export function localizedDefaults<T>(value: T, locale: Language): T {
  if (locale === 'es') return value;
  const index = ['en','de','fr','it','pt'].indexOf(locale);
  const localized = dictionary(locale);
  function visit(item:unknown): unknown {
    if(typeof item === 'string') return ({
      'Ver carta':localized.viewMenu, 'Contacto':localized.contact, 'Volver arriba':localized.backTop,
    } as Record<string,string>)[item] ?? defaults[item]?.[index] ?? item;
    if(item && typeof item === 'object') return Object.fromEntries(Object.entries(item).map(([k,v])=>[k,visit(v)]));
    return item;
  }
  return visit(value) as T;
}

const interfaceCopy = {
  es:['Horarios','Legal y privacidad','Configurar cookies','Categorías de la carta','Reservas y datos de contacto','Titular','Domicilio','Datos registrales','Responsable del tratamiento','Servicios de terceros','Almacenamiento','Duración','Privacidad','Aviso legal','Política de privacidad','Política de cookies','Preferencias de cookies','Las tecnologías necesarias están activas. Tú decides si permites las opcionales.','Finalidades','Rechazar todas','Aceptar todas','Guardar preferencias'],
  en:['Opening hours','Legal and privacy','Cookie settings','Menu categories','Reservations and contact details','Site owner','Address','Registration details','Data controller','Third-party services','Storage','Duration','Privacy','Legal notice','Privacy policy','Cookie policy','Cookie preferences','Essential technologies are enabled. You can choose whether to allow optional technologies.','Purposes','Reject all','Accept all','Save preferences'],
  de:['Öffnungszeiten','Rechtliches und Datenschutz','Cookie-Einstellungen','Menükategorien','Reservierungen und Kontakt','Betreiber','Anschrift','Registerdaten','Verantwortlicher','Dienste Dritter','Speicherung','Dauer','Datenschutz','Impressum','Datenschutzerklärung','Cookie-Richtlinie','Cookie-Einstellungen','Notwendige Technologien sind aktiv. Optionale Technologien können Sie zulassen.','Zwecke','Alle ablehnen','Alle akzeptieren','Einstellungen speichern'],
  fr:['Horaires','Mentions légales et confidentialité','Paramètres des cookies','Catégories de la carte','Réservations et coordonnées','Titulaire','Adresse','Données d’enregistrement','Responsable du traitement','Services tiers','Stockage','Durée','Confidentialité','Mentions légales','Politique de confidentialité','Politique de cookies','Préférences de cookies','Les technologies essentielles sont actives. Vous choisissez les technologies facultatives.','Finalités','Tout refuser','Tout accepter','Enregistrer les préférences'],
  it:['Orari','Note legali e privacy','Impostazioni dei cookie','Categorie del menù','Prenotazioni e contatti','Titolare','Indirizzo','Dati di registrazione','Titolare del trattamento','Servizi di terzi','Archiviazione','Durata','Privacy','Note legali','Informativa sulla privacy','Informativa sui cookie','Preferenze dei cookie','Le tecnologie essenziali sono attive. Puoi scegliere se consentire quelle facoltative.','Finalità','Rifiuta tutti','Accetta tutti','Salva preferenze'],
  pt:['Horário','Informações legais e privacidade','Configurar cookies','Categorias da ementa','Reservas e contactos','Titular','Morada','Dados de registo','Responsável pelo tratamento','Serviços de terceiros','Armazenamento','Duração','Privacidade','Aviso legal','Política de privacidade','Política de cookies','Preferências de cookies','As tecnologias essenciais estão ativas. Podes escolher se autorizas as opcionais.','Finalidades','Rejeitar todos','Aceitar todos','Guardar preferências'],
} as const;
export function uiCopy(locale: Language = 'es') {
  const [hours,legal,cookieSettings,menuCategories,bookingAndContact,owner,address,registration,controller,thirdParty,storage,duration,privacy,notice,privacyPolicy,cookiePolicy,cookieTitle,cookieIntro,purposes,reject,accept,save]=interfaceCopy[locale];
  return {hours,legal,cookieSettings,menuCategories,bookingAndContact,owner,address,registration,controller,thirdParty,storage,duration,privacy,notice,privacyPolicy,cookiePolicy,cookieTitle,cookieIntro,purposes,reject,accept,save};
}


const menuNavigationCopy = {
  es:['Categorías','Todas las categorías','Ver toda la carta','Carta completa'],
  en:['Categories','All categories','View the full menu','Full menu'],
  de:['Kategorien','Alle Kategorien','Ganze Speisekarte ansehen','Ganze Speisekarte'],
  fr:['Catégories','Toutes les catégories','Voir toute la carte','Carte complète'],
  it:['Categorie','Tutte le categorie','Vedi tutto il menù','Menù completo'],
  pt:['Categorias','Todas as categorias','Ver toda a ementa','Ementa completa'],
} as const;

export function menuNavigationLabels(locale: Language = 'es') {
  const [categories,back,all,menu] = menuNavigationCopy[locale];
  return {categories,back,all,menu};
}
