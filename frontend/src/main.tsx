import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { AccountGate } from "./account/AccountGate";
import { App } from "./App";
import { watchColumns } from "./columns";
import { watchErrors } from "./errorLog";
import { applyAppearance, loadAppearance } from "./theme";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./styles.css";
import "./academy/academy.css";
import "./legal/legal.css";
import "./account/account.css";

watchErrors(window);
watchColumns();
// Apply the saved layout and colours before the first paint (no flash of the default theme).
applyAppearance(loadAppearance(), false);

const root = document.getElementById("root");
if (!root) throw new Error("#root element missing from index.html");

createRoot(root).render(
  <StrictMode>
    <AccountGate><App /></AccountGate>
  </StrictMode>,
);
