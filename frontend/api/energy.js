/**
 * The US energy agency's newest weekly figures for the website (D-144); reached as /feeds/energy.json. The agency hands its
 * files out through a redirect that a page of another site may not follow, so this small function reads them. It gets no data
 * about the visitor, keeps nothing, and the answer is shared by all visitors for an hour. The local app has the same address
 * in Python (src/tradinglab/api/economy_routes.py); both must give the same answer.
 */
const OIL = "https://ir.eia.gov/wpsr/psw02.2.csv", GAS = "https://ir.eia.gov/ngs/wngsr.json";
const KEYS = ["WCESTUS1", "W_EPC0_SAX_YCUOK_MBBL", "WCSSTUS1", "WGTSTUS1", "WDISTUS1", "WCRFPUS2", "WCRIMUS2", "WCREXUS2", "WCRRIUS2", "WPULEUS3", "WRPUPUS2"];

export function readOil(text) {
  const values = {};
  let week = "", released = "";
  for (const key of KEYS) {
    const m = new RegExp(`^([\\d-]{10}),([\\d-]{10}),.*,${key},Weekly,(-?[\\d.]+),`, "m").exec(text);
    if (m) { released = m[1]; week = m[2]; values[key] = Number(m[3]); }
  }
  return week ? { week, released, values } : null;
}
export function readGas(body) {
  const total = body.series?.find((s) => /total lower 48/i.test(s.name));
  return total ? { weeks: Object.fromEntries(total.data.slice(0, 2).map(([day, v]) => [day, Number(v)])) } : null;
}

export async function GET() {
  const got = await Promise.allSettled([fetch(OIL).then((r) => (r.ok ? r.text() : "")).then(readOil), fetch(GAS).then((r) => (r.ok ? r.text() : "{}")).then((t) => readGas(JSON.parse(t.replace(/^\uFEFF/, ""))))]);
  const [oil, gas] = got.map((g) => (g.status === "fulfilled" ? g.value : null));
  if (!oil && !gas) return Response.json({ error: "provider", message: "The US energy agency could not be reached." }, { status: 502 });
  return Response.json({ oil, gas }, { headers: { "cache-control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" } });
}
