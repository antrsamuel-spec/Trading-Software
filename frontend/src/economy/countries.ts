/** Economies of the terminal's world table and country pages (D-126). Codes as the BIS uses them. */
export interface Country {
  code: string;
  name: string;
  /** Currency, ISO code */
  currency: string;
  bank: string;
  /** Uses the euro: the European Central Bank sets its rate. Shown on its own page, not in the world table. */
  euro?: boolean;
  /** Official decision dates are in the calendar; event ids start with this. */
  events?: string;
  /** Other words for it. */
  also?: string[];
}

const c = (code: string, name: string, currency: string, bank: string, more: Partial<Country> = {}): Country => ({ code, name, currency, bank, ...more });

/** The first twelve are the largest economies and money centres. */
export const COUNTRIES: Country[] = [
  c("US", "United States", "USD", "Federal Reserve", { events: "fomc-", also: ["USA", "AMERICA", "FED"] }),
  c("XM", "Euro area", "EUR", "European Central Bank", { events: "ecb-", also: ["EU", "EZ", "EURO", "EUROZONE", "EUROPE", "ECB"] }),
  c("CN", "China", "CNY", "People's Bank of China"),
  c("JP", "Japan", "JPY", "Bank of Japan", { events: "boj-", also: ["BOJ"] }),
  c("GB", "United Kingdom", "GBP", "Bank of England", { events: "boe-", also: ["UK", "BRITAIN", "ENGLAND", "BOE"] }),
  c("IN", "India", "INR", "Reserve Bank of India"),
  c("CA", "Canada", "CAD", "Bank of Canada"),
  c("AU", "Australia", "AUD", "Reserve Bank of Australia"),
  c("CH", "Switzerland", "CHF", "Swiss National Bank", { also: ["SNB"] }),
  c("KR", "South Korea", "KRW", "Bank of Korea", { also: ["KOREA"] }),
  c("BR", "Brazil", "BRL", "Central Bank of Brazil"),
  c("HK", "Hong Kong", "HKD", "Hong Kong Monetary Authority"),
  c("AR", "Argentina", "ARS", "Central Bank of Argentina"),
  c("CL", "Chile", "CLP", "Central Bank of Chile"),
  c("CO", "Colombia", "COP", "Bank of the Republic"),
  c("CZ", "Czechia", "CZK", "Czech National Bank"),
  c("DK", "Denmark", "DKK", "Danmarks Nationalbank"),
  c("HU", "Hungary", "HUF", "Magyar Nemzeti Bank"),
  c("IS", "Iceland", "ISK", "Central Bank of Iceland"),
  c("ID", "Indonesia", "IDR", "Bank Indonesia"),
  c("IL", "Israel", "ILS", "Bank of Israel"),
  c("KW", "Kuwait", "KWD", "Central Bank of Kuwait"),
  c("MY", "Malaysia", "MYR", "Bank Negara Malaysia"),
  c("MX", "Mexico", "MXN", "Bank of Mexico"),
  c("MA", "Morocco", "MAD", "Bank Al-Maghrib"),
  c("NZ", "New Zealand", "NZD", "Reserve Bank of New Zealand"),
  c("MK", "North Macedonia", "MKD", "National Bank of North Macedonia"),
  c("NO", "Norway", "NOK", "Norges Bank"),
  c("PE", "Peru", "PEN", "Central Reserve Bank of Peru"),
  c("PH", "Philippines", "PHP", "Central Bank of the Philippines"),
  c("PL", "Poland", "PLN", "National Bank of Poland"),
  c("RO", "Romania", "RON", "National Bank of Romania"),
  c("RU", "Russia", "RUB", "Bank of Russia"),
  c("SA", "Saudi Arabia", "SAR", "Saudi Central Bank"),
  c("RS", "Serbia", "RSD", "National Bank of Serbia"),
  c("ZA", "South Africa", "ZAR", "South African Reserve Bank"),
  c("SE", "Sweden", "SEK", "Sveriges Riksbank"),
  c("TH", "Thailand", "THB", "Bank of Thailand"),
  c("TR", "Turkey", "TRY", "Central Bank of Turkey", { also: ["TURKIYE"] }),
  ...([["DE", "Germany"], ["FR", "France"], ["IT", "Italy"], ["ES", "Spain"], ["NL", "Netherlands"], ["AT", "Austria"], ["BE", "Belgium"], ["IE", "Ireland"],
    ["PT", "Portugal"], ["GR", "Greece"], ["FI", "Finland"]] as const).map(([code, name]) => c(code, name, "EUR", "European Central Bank", { euro: true })),
];
export const MAJOR = new Set(COUNTRIES.slice(0, 12).map((x) => x.code));

/** "germany", "DE", "UK", "JPY", "united" -> a country; null if nothing fits. */
export function findCountry(text: string): Country | null {
  const t = text.trim().toUpperCase();
  if (!t) return null;
  return COUNTRIES.find((x) => x.code === t || x.also?.includes(t) || x.name.toUpperCase() === t)
    ?? COUNTRIES.find((x) => x.currency === t)
    ?? (t.length > 2 ? COUNTRIES.find((x) => x.name.toUpperCase().startsWith(t)) ?? null : null);
}
