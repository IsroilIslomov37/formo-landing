import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import Marquee from "./components/Marquee.jsx";
import Kit from "./components/Kit.jsx";
import Catalog from "./components/Catalog.jsx";
import InfoPage from "./components/InfoPage.jsx";
import DeleteAccount from "./components/DeleteAccount.jsx";
import { Features, Steps, Cta, Footer } from "./components/Sections.jsx";
import { PAGES, SECTION_PAGES, TEAM_PAGES, useLang } from "./i18n.jsx";
import { wrap, kicker } from "./ui.jsx";
import { KitProvider } from "./kitState.jsx";

function Page({ page }) {
  const { t } = useLang();
  return (
    <>
      <a
        href="#top"
        className="absolute left-4 top-3 z-[120] -translate-y-20 focus:translate-y-0 px-4 py-2.5 rounded-xl bg-accent text-bg font-display font-semibold text-sm transition-transform"
      >
        {t.skipLink}
      </a>
      <Header minimal />
      <main id="top" tabIndex={-1} className="outline-none">
        {page === "delete-account" ? <DeleteAccount /> : <InfoPage page={page} />}
      </main>
      <Footer />
    </>
  );
}

// /konstruktor/, /formalar/, /qanday-ishlaydi/ va har bir jamoa sahifasi: o'z sarlavhasi (h1) va matni bilan
// indekslanadigan alohida sahifa, ichida bosh sahifadagi bo'limning o'zi
function SectionPage({ page }) {
  const { t } = useLang();
  const P = t[PAGES[page]];
  const team = TEAM_PAGES[page];
  return (
    <KitProvider initialTeam={team}>
      <a
        href="#top"
        className="absolute left-4 top-3 z-[120] -translate-y-20 focus:translate-y-0 px-4 py-2.5 rounded-xl bg-accent text-bg font-display font-semibold text-sm transition-transform"
      >
        {t.skipLink}
      </a>
      <Header minimal />
      <main id="top" tabIndex={-1} className="outline-none">
        <div className={`${wrap} pt-[clamp(28px,5vw,56px)]`}>
          <span className={kicker}>{P.kicker}</span>
          <h1 className="font-display font-bold text-[clamp(28px,4.4vw,48px)] leading-[1.08] tracking-[-.025em] mt-3 mb-3 max-w-[22em] text-balance">{P.title}</h1>
          <p className="m-0 max-w-[44em] text-muted font-medium text-[15.5px] leading-relaxed">{P.intro}</p>
        </div>
        {page === "formalar" ? <Catalog /> : page === "qanday-ishlaydi" ? <><Steps /><Features /></> : <Kit />}
        <Cta />
      </main>
      <Footer />
    </KitProvider>
  );
}

export default function App({ page = null }) {
  if (page && SECTION_PAGES.has(page)) return <SectionPage page={page} />;
  if (page) return <Page page={page} />;
  return (
    <KitProvider>
      <Landing />
    </KitProvider>
  );
}

function Landing() {
  const { t } = useLang();
  const ready = true;

  return (
    <>
      <a
        href="#top"
        className="absolute left-4 top-3 z-[120] -translate-y-20 focus:translate-y-0 px-4 py-2.5 rounded-xl bg-accent text-bg font-display font-semibold text-sm transition-transform"
      >
        {t.skipLink}
      </a>
      <Header ready={ready} />
      <main id="top" tabIndex={-1} className="outline-none">
        <Hero ready={ready} />
        <Marquee />
        <Kit />
        <Features />
        <Steps />
        <Catalog />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
