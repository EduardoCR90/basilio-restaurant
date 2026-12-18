import type {Language} from '../types/localization';

export function restaurantDate(timeZone: string) {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone, year:'numeric', month:'2-digit', day:'2-digit',
  });
  return (time: number) => {
    const parts = format.formatToParts(time);
    return ['year','month','day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
  };
}

export function nextRestaurantDay(now: number, dateAt: (time: number) => string) {
  const currentDate = dateAt(now);
  let lower = now;
  let upper = now + 36 * 3600000;
  while (upper - lower > 250) {
    const midpoint = Math.floor((upper + lower) / 2);
    if (dateAt(midpoint) === currentDate) lower = midpoint;
    else upper = midpoint;
  }
  return upper;
}

const closureCopy: Record<Language,string> = {
  es: 'Hoy nuestro establecimiento está cerrado',
  en: 'Our restaurant is closed today',
  de: 'Unser Restaurant ist heute geschlossen',
  fr: 'Notre restaurant est fermé aujourd’hui',
  it: 'Oggi il nostro ristorante è chiuso',
  pt: 'Hoje o nosso restaurante está fechado',
};

export function closureMessage(locale: Language, message?: string | null) {
  return message?.trim() || closureCopy[locale];
}

export function openingDayLabel(period: {days: string; weekdays?: number[] | null}, locale: Language) {
  if (!period.weekdays?.length) return period.days;
  const formatter = new Intl.DateTimeFormat(locale, {weekday:'long', timeZone:'UTC'});
  const weekdays = period.weekdays.map((day) => formatter.format(Date.UTC(2024,0,day)));
  return new Intl.ListFormat(locale).format(weekdays);
}
