/** The first script of the site (D-198): it loads the page that presents OBRIUM, or the app, never both. */
import { ACCOUNT_KEY, arrival } from "./account/arrival";

const accounts = __ACCOUNT__.url !== "" && __ACCOUNT__.key !== "";
let signedIn = false;
try { signedIn = localStorage.getItem(ACCOUNT_KEY) !== null; } catch { /* a browser that keeps nothing */ }

if (arrival(location, accounts, signedIn) === "welcome") void import("./welcome/welcome");
else void import("./main");
