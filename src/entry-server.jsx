import { renderToString } from "react-dom/server";
import App from "./App.jsx";
import { LangProvider } from "./i18n.jsx";

// Build paytida (scripts/prerender.mjs) har bir til va sahifa uchun tayyor HTML qaytaradi
export function render(lang, page = null) {
  return renderToString(
    <LangProvider initial={lang} page={page}>
      <App page={page} />
    </LangProvider>
  );
}

export { DICT, PATHS, PAGES, SECTION_PAGES, TEAM_PAGES, pagePath, pageMeta } from "./i18n.jsx";
