/** Which headlines are about which country (D-140): the country's name, the word for its people, its capital and its
 * central bank. A rule, not understanding: "Paris Hilton" counts for France. Pure, so it can be tested. */
import type { NewsItem } from "./classify";

interface Rule { name?: string; words?: string; cased?: string }

/** Natural Earth's short names, written out, and the extra words people use. `words` ignores case, `cased` does not
 * (so "US" is the country but "us" is not). Countries without a rule are found by their name alone. */
const RULES: Record<string, Rule> = {
  "United States of America": { name: "United States", words: "united states|americans?|white house|washington|wall street|federal reserve|the fed|fed chair|congress|senate|pentagon|treasury department|new york|california|texas", cased: "U\\.S\\.A?|USA|US" },
  "United Kingdom": { words: "britain|british|england|english|scotland|scottish|wales|welsh|northern ireland|london|bank of england|downing street", cased: "UK|U\\.K\\." },
  China: { words: "chinese|beijing|shanghai|shenzhen|people's bank of china|pboc|xi jinping", cased: "PBOC" },
  "Hong Kong": { words: "hong kong" },
  Taiwan: { words: "taiwanese|taipei" },
  Japan: { words: "japanese|tokyo|bank of japan|nikkei", cased: "BOJ|BoJ" },
  "South Korea": { words: "south korean?|seoul|kospi" },
  "North Korea": { words: "north korean?|pyongyang|kim jong" },
  India: { words: "indian|new delhi|delhi|mumbai|reserve bank of india|modi", cased: "RBI" },
  Pakistan: { words: "pakistani|islamabad|karachi" },
  Russia: { words: "russian|moscow|kremlin|putin|bank of russia" },
  Ukraine: { words: "ukrainian|kyiv|kiev|zelensky|zelenskyy" },
  Germany: { words: "german|berlin|frankfurt|bundesbank|bundestag|merz" },
  France: { words: "french|paris|banque de france|macron|élysée" },
  Italy: { words: "italian|rome|milan|meloni" },
  Spain: { words: "spanish|madrid|barcelona" },
  Portugal: { words: "portuguese|lisbon" },
  Netherlands: { words: "dutch|amsterdam|the hague" },
  Belgium: { words: "belgian|brussels" },
  Switzerland: { words: "swiss|zurich|geneva|bern|swiss national bank", cased: "SNB" },
  Austria: { words: "austrian|vienna" },
  Sweden: { words: "swedish|stockholm|riksbank" },
  Norway: { words: "norwegian|oslo|norges bank" },
  Denmark: { words: "danish|copenhagen" },
  Finland: { words: "finnish|helsinki" },
  Poland: { words: "polish|warsaw" },
  Czechia: { name: "Czech Republic", words: "czech|prague" },
  Hungary: { words: "hungarian|budapest|orbán|orban" },
  Romania: { words: "romanian|bucharest" },
  Greece: { words: "greek|athens" },
  Turkey: { name: "Türkiye", words: "türkiye|turkish|ankara|istanbul|erdogan|erdoğan" },
  Ireland: { words: "irish|dublin" },
  Israel: { words: "israeli|jerusalem|tel aviv|netanyahu" },
  Palestine: { words: "palestinian|gaza|west bank|hamas" },
  Iran: { words: "iranian|tehran" },
  Iraq: { words: "iraqi|baghdad" },
  Syria: { words: "syrian|damascus" },
  Lebanon: { words: "lebanese|beirut|hezbollah" },
  "Saudi Arabia": { words: "saudi|riyadh" },
  "United Arab Emirates": { words: "emirati|dubai|abu dhabi", cased: "UAE" },
  Qatar: { words: "qatari|doha" },
  Egypt: { words: "egyptian|cairo|suez" },
  Nigeria: { words: "nigerian|lagos|abuja" },
  "South Africa": { words: "south african|johannesburg|pretoria|cape town" },
  Kenya: { words: "kenyan|nairobi" },
  Ethiopia: { words: "ethiopian|addis ababa" },
  Brazil: { words: "brazilian|brasília|brasilia|são paulo|sao paulo|lula" },
  Argentina: { words: "argentine|argentinian|buenos aires|milei" },
  Mexico: { words: "mexican|mexico city|banxico" },
  Canada: { words: "canadian|ottawa|toronto|bank of canada" },
  Australia: { words: "australian|canberra|sydney|melbourne|reserve bank of australia", cased: "RBA" },
  "New Zealand": { words: "new zealand|wellington|auckland", cased: "RBNZ" },
  Indonesia: { words: "indonesian|jakarta" },
  Vietnam: { words: "vietnamese|hanoi" },
  Thailand: { words: "thai|bangkok" },
  Philippines: { words: "philippine|filipino|manila" },
  Malaysia: { words: "malaysian|kuala lumpur" },
  Singapore: { words: "singaporean" },
  Venezuela: { words: "venezuelan|caracas|maduro" },
  Colombia: { words: "colombian|bogotá|bogota" },
  Chile: { words: "chilean|santiago" },
  Peru: { words: "peruvian|lima" },
  Cuba: { words: "cuban|havana" },
  "Dem. Rep. Congo": { name: "DR Congo", words: "democratic republic of (the )?congo|kinshasa", cased: "DRC" },
  Congo: { name: "Republic of the Congo", words: "brazzaville" },
  "Central African Rep.": { name: "Central African Republic" },
  "Bosnia and Herz.": { name: "Bosnia and Herzegovina", words: "bosnian|sarajevo" },
  "S. Sudan": { name: "South Sudan" },
  "Dominican Rep.": { name: "Dominican Republic" },
  "Eq. Guinea": { name: "Equatorial Guinea" },
  "Solomon Is.": { name: "Solomon Islands" },
  "N. Cyprus": { name: "Northern Cyprus" },
  "W. Sahara": { name: "Western Sahara" },
  "Fr. S. Antarctic Lands": { name: "French Southern Lands" },
  "Falkland Is.": { name: "Falkland Islands" },
  "Marshall Is.": { name: "Marshall Islands" },
  "N. Mariana Is.": { name: "Northern Mariana Islands" },
  "U.S. Virgin Is.": { name: "US Virgin Islands" },
  "British Virgin Is.": { name: "British Virgin Islands" },
  "Cayman Is.": { name: "Cayman Islands", words: "cayman" },
  "Turks and Caicos Is.": { name: "Turks and Caicos Islands" },
  "Cook Is.": { name: "Cook Islands" },
  "Faeroe Is.": { name: "Faroe Islands", words: "faroe" },
  "Fr. Polynesia": { name: "French Polynesia" },
  "St. Vin. and Gren.": { name: "Saint Vincent and the Grenadines" },
  "St. Kitts and Nevis": { name: "Saint Kitts and Nevis" },
  "St. Pierre and Miquelon": { name: "Saint Pierre and Miquelon" },
  "Antigua and Barb.": { name: "Antigua and Barbuda" },
  "S. Geo. and the Is.": { name: "South Georgia" },
  "Br. Indian Ocean Ter.": { name: "British Indian Ocean Territory" },
  "Heard I. and McDonald Is.": { name: "Heard and McDonald Islands" },
  "Indian Ocean Ter.": { name: "Australian Indian Ocean Territories" },
  Macedonia: { name: "North Macedonia", words: "macedonian|skopje" },
  eSwatini: { name: "Eswatini", words: "swaziland" },
  "Côte d'Ivoire": { words: "ivory coast|cote d'ivoire|ivorian" },
  Myanmar: { words: "burma|burmese|myanmar's" },
  Greenland: { words: "greenlandic|nuuk" },
  Georgia: { words: "tbilisi" }, // "Georgia" alone is usually the US state
  Niger: { words: "niamey|nigerien" }, // "Niger" alone is often the Niger Delta in Nigeria
  Guinea: { words: "conakry" }, // "Guinea" alone is also in Papua New Guinea and Equatorial Guinea
  Chad: { words: "chadian|n'djamena" },
};

/** Words that never count alone, because they mostly mean something else in news. */
const NOT_ALONE = new Set(["Georgia", "Jordan", "Chad", "Turkey", "Guinea", "Niger", "Congo", "Jersey"]);

export const countryName = (natural: string): string => RULES[natural]?.name ?? natural;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cache = new Map<string, RegExp[]>();
function patterns(natural: string): RegExp[] {
  let out = cache.get(natural);
  if (!out) {
    const rule = RULES[natural] ?? {}, shown = countryName(natural);
    const names = [shown, natural].filter((n, i, all) => all.indexOf(n) === i && !n.includes(".") && !NOT_ALONE.has(n)).map(escape);
    const words = [...names, ...(rule.words ? [rule.words] : [])].join("|");
    out = [
      ...(words ? [new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, "iu")] : []),
      ...(rule.cased ? [new RegExp(`(?<![\\p{L}\\p{N}.])(?:${rule.cased})(?![\\p{L}\\p{N}])`, "u")] : []),
    ];
    // Turkey the country is meant when written with a capital and not next to a meal.
    if (natural === "Turkey") out.push(/(?<![\p{L}])Turkey(?!\s+(dinner|sandwich|breast|recipe))(?![\p{L}])/u);
    if (natural === "Jordan") out.push(/\b(Jordanian|Amman|Kingdom of Jordan)\b/u);
    cache.set(natural, out);
  }
  return out;
}

/** Whether a headline is about a country (Natural Earth name). */
export function mentions(natural: string, item: Pick<NewsItem, "title" | "summary">): boolean {
  const text = `${item.title} ${item.summary}`;
  return patterns(natural).some((re) => re.test(text));
}

/** How many of the headlines are about each country. */
export function countByCountry(naturals: readonly string[], items: readonly Pick<NewsItem, "title" | "summary">[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const n of naturals) {
    let c = 0;
    for (const i of items) if (mentions(n, i)) c++;
    if (c) out.set(n, c);
  }
  return out;
}
