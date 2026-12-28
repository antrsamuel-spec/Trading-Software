// The imprint from the environment (D-159): the person's name and address stay out of the public repository. Set
// IMPRINT_NAME, IMPRINT_ADDRESS, IMPRINT_EMAIL, IMPRINT_COUNTRY and IMPRINT_RESPONSIBLE in Vercel, or in .env on this computer.
const FIELDS = { name: "IMPRINT_NAME", address: "IMPRINT_ADDRESS", email: "IMPRINT_EMAIL", country: "IMPRINT_COUNTRY", content_responsible: "IMPRINT_RESPONSIBLE" };

/** config/legal.toml with the values that are set written into its [operator] lines. */
export function withImprint(toml, env) {
  let out = toml;
  for (const [field, name] of Object.entries(FIELDS)) {
    const value = (env[name] ?? "").trim();
    if (value) out = out.replace(new RegExp(`^${field} = ".*"(?=\\r?$)`, "m"), () => `${field} = ${JSON.stringify(value)}`);
  }
  return out;
}
