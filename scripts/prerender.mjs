// Build'dan keyin ishlaydi: har bir til uchun tayyor HTML yozadi (SEO uchun),
// shuningdek sitemap.xml va robots.txt yaratadi.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { INSTAGRAM_URL, LEGAL_NAME, PHONE, PLAY_URL, SITE_URL, TELEGRAM_URL } from "../site.config.js";

// Formo API katalogi (scripts/fetch-catalog.mjs)
const catalog = JSON.parse(fs.readFileSync(path.resolve("src/catalog.json"), "utf8"));

const dist = path.resolve("dist");
const { render, DICT, PATHS, PAGES, SECTION_PAGES, TEAM_PAGES, pagePath, pageMeta } = await import(pathToFileURL(path.resolve("dist-ssr/entry-server.js")).href);

let template = fs.readFileSync(path.join(dist, "index.html"), "utf8");

// CSS HTML ichiga joylanadi: alohida bloklovchi so'rov bo'lmaydi (birinchi ko'rinish tezroq)
template = template.replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/, (_, href) => `<style>${fs.readFileSync(path.join(dist, href), "utf8")}</style>`);
const LANGS = Object.keys(PATHS);
// Telegram/WhatsApp keshni URL bo'yicha saqlaydi: meta yoki rasm o'zgarganda yangi versiya yaratamiz.
const seoVersion = crypto.createHash("sha1").update(Buffer.concat([
  fs.readFileSync(path.resolve("public/og.png")),
  fs.readFileSync(path.resolve("src/i18n.jsx")),
  fs.readFileSync(path.resolve("site.config.js")),
])).digest("hex").slice(0, 10);
// Telegram kamera keshida so'rov parametrlarini tashlab yuborishi mumkin — yangi fayl nomi ishonchliroq.
const ogFile = `og-${seoVersion}.png`;
fs.copyFileSync(path.resolve("public/og.png"), path.join(dist, ogFile));
const OG_IMAGE = `${SITE_URL}/${ogFile}`;
const url = (lang, page = null) => SITE_URL + pagePath(lang, page);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${esc(value)}">`;

// Hashlangan shrift fayllarini topib, birinchi ekran uchun oldindan yuklaymiz
const assets = fs.readdirSync(path.join(dist, "assets"));
const font = (re) => assets.find((f) => re.test(f));
function fontPreloads(lang) {
  // yangi o'zbek imlosi (Ş, Ǵ) latin-ext to'plamida
  const subset = lang === "ru" ? ["latin", "cyrillic"] : lang === "uz" ? ["latin", "latin-ext"] : ["latin"];
  const files = [];
  for (const family of ["unbounded", "manrope"]) {
    for (const s of subset) {
      const f = font(new RegExp(`^${family}-${s}-wght-normal-.*\.woff2$`));
      if (f) files.push(f);
    }
  }
  return files.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}">`).join("\n");
}

// Katalogdagi har bir forma — saytdan va Formo ilovasidan buyurtma qilinadi
function offers(lang) {
  const k = DICT[lang].kit;
  return catalog.clubs.flatMap((club) => club.kits.map((kit) => {
    const v = kit.sleeve === "LONG" && kit.bottom === "PANTS" ? "l" : "f";
    return {
      "@type": "Offer", availability: "https://schema.org/InStock", url: url(lang) + "#konstruktor",
      price: kit.price, priceCurrency: "UZS", areaServed: "UZ",
      itemOffered: {
        "@type": "Product", name: `${k.teams[club.kit360Id] ?? club.name} — ${k.variants[v]}`, sku: `formo-${kit.id}`,
        description: kit.includes, image: `${SITE_URL}/kits/${club.kit360Id}/${v}0.jpg`, brand: { "@type": "Brand", name: "Formo" },
      },
    };
  }));
}

// Alohida sahifa: WebPage va "Formo → sahifa" yo'li (qidiruv natijasida breadcrumb)
function pageLd(lang, page) {
  const m = pageMeta(lang, page);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": `${url(lang, page)}#page`, url: url(lang, page), name: m.title, description: m.description, inLanguage: lang, isPartOf: { "@id": `${SITE_URL}/#website` } },
      {
        "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Formo", item: url(lang) },
          { "@type": "ListItem", position: 2, name: DICT[lang][PAGES[page]].title, item: url(lang, page) },
        ],
      },
      // Jamoa sahifasi: shu jamoaning formalari mahsulot sifatida (narx bilan)
      ...(TEAM_PAGES[page] ? offers(lang).filter((o) => o.itemOffered.image.includes(`/kits/${TEAM_PAGES[page]}/`)).map((o) => ({ ...o.itemOffered, offers: { ...o, itemOffered: undefined, url: url(lang, page) } })) : []),
      // FAQ: savol-javoblar qidiruv natijasida ochiladigan ro'yxat bo'lib chiqishi mumkin
      ...(page === "faq" ? [{
        "@type": "FAQPage", "@id": `${url(lang, page)}#faq`, inLanguage: lang,
        mainEntity: DICT[lang].faq.sections.map((s) => ({ "@type": "Question", name: s.title, acceptedAnswer: { "@type": "Answer", text: s.text.join(" ") } })),
      }] : []),
    ],
  };
}

function jsonLd(lang) {
  const t = DICT[lang].meta;
  const allOffers = offers(lang);
  const org = {
    "@type": "Organization", "@id": `${SITE_URL}/#org`, name: "Formo",
    legalName: LEGAL_NAME, alternateName: ["Formo Uzbekistan", "Formo sport formasi", "Formo futbolka"],
    url: SITE_URL + "/", slogan: t.title,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
    image: OG_IMAGE, sameAs: [TELEGRAM_URL, INSTAGRAM_URL, PLAY_URL], telephone: PHONE,
    address: { "@type": "PostalAddress", addressLocality: "Toshkent", addressCountry: "UZ" },
    areaServed: { "@type": "Country", name: "Uzbekistan" },
    knowsAbout: ["Custom sportswear", "Football kits", "Dry-Fit jerseys", "Name and number printing"],
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", telephone: PHONE, url: TELEGRAM_URL, availableLanguage: LANGS },
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      org,
      { "@type": "Brand", "@id": `${SITE_URL}/#brand`, name: "Formo", url: SITE_URL + "/", logo: org.logo, owner: { "@id": org["@id"] } },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL + "/", name: "Formo", alternateName: ["Formo Uzbekistan", "Formo sport formasi"], inLanguage: LANGS, publisher: { "@id": org["@id"] } },
      {
        "@type": "MobileApplication", "@id": `${SITE_URL}/#android`, name: "Formo", operatingSystem: "Android",
        applicationCategory: "ShoppingApplication", installUrl: PLAY_URL, downloadUrl: PLAY_URL, url: PLAY_URL,
        offers: { "@type": "Offer", price: 0, priceCurrency: "UZS" }, publisher: { "@id": org["@id"] },
      },
      {
        "@type": "HowTo", "@id": `${url(lang)}#howto`, name: DICT[lang].howto.name, inLanguage: lang, totalTime: "P2D",
        step: DICT[lang].howto.steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, name: text, text, url: url(lang) + "#konstruktor" })),
      },
      { "@type": "WebApplication", "@id": `${SITE_URL}/#app`, name: "Formo", applicationCategory: "ShoppingApplication", operatingSystem: "Web browser", url: SITE_URL + "/#konstruktor", description: t.description, publisher: { "@id": org["@id"] }, image: OG_IMAGE },
      {
        "@type": "WebPage", "@id": `${url(lang)}#page`, url: url(lang), name: t.title, description: t.description,
        inLanguage: lang, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${url(lang)}#service` }, dateModified: new Date().toISOString().slice(0, 10), primaryImageOfPage: { "@type": "ImageObject", url: OG_IMAGE, width: 1200, height: 630 },
      },
      {
        "@type": "Service", "@id": `${url(lang)}#service`, name: t.service, serviceType: t.service, description: t.description,
        provider: { "@id": org["@id"] }, areaServed: { "@type": "Country", name: "Uzbekistan" }, inLanguage: lang,
        availableChannel: [
          { "@type": "ServiceChannel", serviceUrl: url(lang) + "#konstruktor", servicePhone: PHONE },
          { "@type": "ServiceChannel", serviceUrl: TELEGRAM_URL },
        ],
        image: OG_IMAGE, category: "Custom sportswear",
        hasOfferCatalog: { "@type": "OfferCatalog", name: t.service, itemListElement: allOffers },
      },
      {
        "@type": "FAQPage", "@id": `${url(lang)}#faq`, inLanguage: lang,
        mainEntity: DICT[lang].faq.sections.map((s) => ({
          "@type": "Question",
          name: s.title,
          acceptedAnswer: { "@type": "Answer", text: s.text.join(" ") },
        })),
      },
    ],
  };
}

function seoBlock(lang, page) {
  const t = { ...DICT[lang].meta, ...pageMeta(lang, page) };
  const others = LANGS.filter((l) => l !== lang);
  return [
    `<title>${esc(t.title)}</title>`,
    meta("name", "description", t.description),
    meta("name", "keywords", t.keywords),
    meta("name", "application-name", "Formo"),
    meta("name", "apple-mobile-web-app-title", "Formo"),
    meta("http-equiv", "content-language", lang),
    `<link rel="canonical" href="${url(lang, page)}">`,
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l, page)}">`),
    `<link rel="alternate" hreflang="x-default" href="${url("uz", page)}">`,
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", "Formo"),
    meta("property", "og:locale", t.locale),
    ...others.map((l) => meta("property", "og:locale:alternate", DICT[l].meta.locale)),
    meta("property", "og:url", url(lang, page)),
    meta("property", "og:title", t.title),
    meta("property", "og:description", t.description),
    meta("property", "og:image", OG_IMAGE),
    meta("property", "og:image:secure_url", OG_IMAGE),
    meta("property", "og:image:type", "image/png"),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("property", "og:image:alt", t.ogAlt),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", t.title),
    meta("name", "twitter:description", t.description),
    meta("name", "twitter:image", OG_IMAGE),
    meta("name", "twitter:image:alt", t.ogAlt),
    `<script type="application/ld+json">${JSON.stringify(page ? pageLd(lang, page) : jsonLd(lang)).replace(/</g, "\\u003c")}</script>`,
    fontPreloads(lang),
  ].filter(Boolean).join("\n");
}

// Bosh sahifa va alohida sahifalar (/privacy/, /delete-account/) har bir til uchun
for (const page of [null, ...Object.keys(PAGES)]) {
  for (const lang of LANGS) {
    const body = render(lang, page);
    let html = template
      .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
      .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => seoBlock(lang, page))
      .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
    const file = path.join(dist, pagePath(lang, page), "index.html");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    console.log(`prerendered ${pagePath(lang, page)}  (${(html.length / 1024).toFixed(0)} KB)`);
  }
}

const today = new Date().toISOString().slice(0, 10);
// Bosh sahifa rasmlari: OG va katalogdagi har bir formaning old tomoni
const SITEMAP_IMAGES = [OG_IMAGE, ...catalog.clubs.map((c) => `${SITE_URL}/kits/${c.kit360Id}/f0.jpg`)]
  .map((loc) => `    <image:image><image:loc>${loc}</image:loc></image:image>\n`).join("");
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[null, ...Object.keys(PAGES)].flatMap((page) => LANGS.map((l) => `  <url>
    <loc>${url(l, page)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page && !SECTION_PAGES.has(page) ? "monthly" : "weekly"}</changefreq>
${page ? "" : SITEMAP_IMAGES}    <priority>${!page ? (l === "uz" ? "1.0" : "0.9") : SECTION_PAGES.has(page) ? "0.8" : "0.3"}</priority>
${LANGS.map((o) => `    <xhtml:link rel="alternate" hreflang="${o}" href="${url(o, page)}"/>`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${url("uz", page)}"/>
  </url>`)).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(dist, "sitemap.xml"), sitemap);
// 404: qidiruv tizimi noindex ko'radi, foydalanuvchi bosh sahifaga qaytadi
fs.writeFileSync(path.join(dist, "404.html"), `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 — Formo</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070B1E;color:#F3F4F8;font-family:system-ui,sans-serif;text-align:center}a{color:#F2A33A;font-weight:700}</style></head><body><main><h1>404</h1><p><a href="/">Formo</a></p></main></body></html>`);
// AI qidiruv botlari (ChatGPT, Claude, Perplexity, Google AI) ham ochiq — javoblarda Formo manba sifatida chiqsin
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "YandexBot"];
fs.writeFileSync(
  path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\n\n${AI_BOTS.map((b) => `User-agent: ${b}\nAllow: /\n`).join("\n")}\nSitemap: ${SITE_URL}/sitemap.xml\n`,
);

// llms.txt (GEO/AEO): til modellari uchun saytning qisqa, faktlarga boy mazmuni — narxlar, buyurtma tartibi, aloqa, FAQ
const prices = catalog.clubs.flatMap((c) => c.kits.map((k) => k.price)).filter(Boolean);
const sum = (n) => n.toLocaleString("ru-RU").replace(/\s/g, " ");
const llms = [
  "# Formo",
  "",
  `> Formo (${SITE_URL}) — O'zbekistondagi sport formasi servisi: sevimli klub yoki terma jamoa formasiga ism va raqam bosib, 1–2 kunda tayyorlaydi va O'zbekiston bo'ylab yetkazadi. Formo is a custom football kit service in Uzbekistan: club and national team kits printed with your name and number, ready in 1–2 days, delivered nationwide.`,
  "",
  "## Asosiy faktlar / Key facts",
  `- Narx / Price: komplekt ${sum(Math.min(...prices))}–${sum(Math.max(...prices))} so'm, ism va raqam bosmasi bilan (name and number printing included)`,
  "- Komplekt: futbolka + shortik (yozgi) yoki uzun yengli futbolka + shalvar (qishki); o'lchamlar S–3XL",
  `- Formalar / Kits: ${catalog.clubs.map((c) => c.name).join(", ")}`,
  "- Tayyorlash 1–2 kun; Toshkent shahri — kuryer 2–3 kun, viloyatlar — pochta 2–5 ish kuni",
  "- To'lov: saytdan buyurtmada — yetkazishda (naqd yoki karta); ilovada — naqd, karta yoki balans",
  "- Buyurtma: formo.uz konstruktori (telefon va manzil kiritiladi, operator qo'ng'iroq qiladi), Telegram yoki Formo ilovasi (Google Play)",
  `- Aloqa / Contact: ${PHONE} · Telegram ${TELEGRAM_URL} · Instagram ${INSTAGRAM_URL} · ${LEGAL_NAME}`,
  "",
  "## Sahifalar / Pages",
  ...[null, ...Object.keys(PAGES)].map((page) => `- [${page ? DICT.uz[PAGES[page]].title : "Bosh sahifa — forma konstruktori"}](${url("uz", page)})`),
  "",
  ...LANGS.flatMap((l) => [`## FAQ (${l})`, "", ...DICT[l].faq.sections.flatMap((q) => [`### ${q.title}`, q.text.join(" "), ""])]),
].join("\n");
fs.writeFileSync(path.join(dist, "llms.txt"), llms + "\n");
console.log("sitemap.xml, robots.txt, llms.txt written for", SITE_URL);
