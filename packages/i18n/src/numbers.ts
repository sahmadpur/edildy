/**
 * Numbers as words for the repeat intervals (owner feedback of 5 Dec 2026, point 18: "İki gündən bir", not "Hər 2 gündən
 * bir"). Keys 1–99; a larger interval falls back to digits. Azerbaijani words are capitalised because every phrase that
 * uses them starts with the number. Russian keeps digits: a word would have to agree in gender and case with
 * день/неделя/месяц, which a single string per number cannot do.
 */
const range = (f: (n: number) => string): Record<string, string> =>
  Object.fromEntries(Array.from({ length: 99 }, (_, i) => [String(i + 1), f(i + 1)]));

const AZ_ONES = ['', 'bir', 'iki', 'üç', 'dörd', 'beş', 'altı', 'yeddi', 'səkkiz', 'doqquz'];
const AZ_TENS = ['', 'on', 'iyirmi', 'otuz', 'qırx', 'əlli', 'altmış', 'yetmiş', 'səksən', 'doxsan'];
const azWord = (n: number) => [AZ_TENS[Math.floor(n / 10)], AZ_ONES[n % 10]].filter(Boolean).join(' ');
const capitalizeAz = (s: string) => s.charAt(0).toLocaleUpperCase('az') + s.slice(1);

const EN_SMALL = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const enWord = (n: number) => (n < 20 ? EN_SMALL[n]! : [EN_TENS[Math.floor(n / 10)], EN_SMALL[n % 10]].filter(Boolean).join('-'));

export const AZ_NUMBERS = range((n) => capitalizeAz(azWord(n)));
export const EN_NUMBERS = range(enWord);
export const RU_NUMBERS = range(String);
