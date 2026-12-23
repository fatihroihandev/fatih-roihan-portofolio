// Shared page layout for generated pages (articles, portfolio): <head>, navbar, footer,
// escaping and image helpers. Keep in sync with the hand-written index.html.
import { CONFIG } from "../../assets/js/config.js";
import { translations } from "../../assets/js/translations.js";

export const ORIGIN = "https://fatihroihan.site";

export const escapeHtml = (text) => String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const escapeAttr = (text) => escapeHtml(text).replace(/"/g, "&quot;");

export function toPublicImageHref(url, prefixToRoot) {
    if (/^https?:\/\//i.test(url)) return url;
    return `${prefixToRoot}${url.replace(/^\/+/, "")}`;
}

// Responsive srcset for remote images served by an on-the-fly resizer (Unsplash `w=` param).
// Local images are returned without srcset.
const SRCSET_WIDTHS = [480, 800, 1200];
export function responsiveAttrs(url, sizes) {
    let parsed;
    try {
        parsed = new URL(url);
    } catch (error) {
        return "";
    }
    if (parsed.hostname !== "images.unsplash.com") return "";
    const max = Number(parsed.searchParams.get("w")) || 1200;
    const widths = SRCSET_WIDTHS.filter((w) => w < max).concat(max);
    const srcset = widths
        .map((w) => {
            parsed.searchParams.set("w", String(w));
            return `${parsed.toString()} ${w}w`;
        })
        .join(", ");
    return ` srcset="${escapeAttr(srcset)}" sizes="${escapeAttr(sizes)}"`;
}

export const CARD_SIZES = "(max-width: 720px) 100vw, (max-width: 1180px) 50vw, 420px";
export const COVER_SIZES = "(max-width: 980px) 100vw, 860px";
export const FIGURE_SIZES = "(max-width: 980px) 100vw, 760px";

export function toAbsoluteImageUrl(url) {
    if (/^https?:\/\//i.test(url)) return url;
    return `${ORIGIN}/${url.replace(/^\/+/, "")}`;
}

export function renderSharedHead({
    lang,
    pageTitle,
    description,
    canonicalUrl,
    enUrl,
    idUrl,
    ogImage,
    ogType = "website",
    prefixToRoot,
    jsonLdObject,
    altTargetHref,
    publishedTime,
    modifiedTime,
}) {
    const locale = lang === "id" ? "id_ID" : "en_US";
    const altLocale = lang === "id" ? "en_US" : "id_ID";
    const staticLangAttr = lang === "id" ? ' data-static-lang="id"' : ' data-static-lang="en"';
    const altAttr = lang === "id"
        ? ` data-alt-url_en="${escapeAttr(altTargetHref)}"`
        : ` data-alt-url_id="${escapeAttr(altTargetHref)}"`;
    const titleAttr = ` data-title_${lang}="${escapeAttr(pageTitle)}"`;
    const articleMeta = ogType === "article" && publishedTime
        ? `\n    <meta property="article:published_time" content="${escapeAttr(publishedTime)}">\n    <meta property="article:modified_time" content="${escapeAttr(modifiedTime || publishedTime)}">`
        : "";

    return `<!DOCTYPE html>
<html lang="${lang}"${staticLangAttr}${altAttr}${titleAttr}>

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeAttr(description)}">
    <meta name="author" content="Fatih Roihan">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta name="theme-color" content="#07070A">

    <link rel="canonical" href="${escapeAttr(canonicalUrl)}">
    <link rel="alternate" hreflang="en" href="${escapeAttr(enUrl)}">
    <link rel="alternate" hreflang="id" href="${escapeAttr(idUrl)}">
    <link rel="alternate" hreflang="x-default" href="${escapeAttr(enUrl)}">

    <link rel="icon" type="image/png" href="${prefixToRoot}assets/images/favicon-besar.png">

    <meta property="og:title" content="${escapeAttr(pageTitle)}">
    <meta property="og:description" content="${escapeAttr(description)}">
    <meta property="og:image" content="${escapeAttr(ogImage)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:url" content="${escapeAttr(canonicalUrl)}">
    <meta property="og:type" content="${ogType}">
    <meta property="og:site_name" content="Fatih Roihan">
    <meta property="og:locale" content="${locale}">
    <meta property="og:locale:alternate" content="${altLocale}">${articleMeta}
    <meta name="twitter:card" content="summary_large_image">

    <!-- Google Analytics 4 (fatihroihan.site) + event klik WhatsApp sebagai prospek -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-7BKVRR6ZTV"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag() { dataLayer.push(arguments); }
        gtag('js', new Date());
        gtag('config', 'G-7BKVRR6ZTV');
        document.addEventListener('click', function (e) {
            var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"], a[href*="whatsapp.com"]') : null;
            if (a) gtag('event', 'klik_whatsapp', { link_url: a.href, page_path: location.pathname });
        });
    </script>

    <script>
        (function () {
            try {
                var stored = localStorage.getItem('fr-theme');
                var theme = stored === 'light' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', theme);
                document.documentElement.classList.add('js');
            } catch (e) {}
        })();
    </script>

    <script type="application/ld+json">
${JSON.stringify(jsonLdObject, null, 4)}
    </script>

    <link rel="preload" href="${prefixToRoot}assets/fonts/inter-tight-var.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="${prefixToRoot}assets/fonts/instrument-serif-italic.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${prefixToRoot}assets/css/fonts.css">
    <link rel="stylesheet" href="${prefixToRoot}assets/css/reset.css">
    <link rel="stylesheet" href="${prefixToRoot}assets/css/variables.css">
    <link rel="stylesheet" href="${prefixToRoot}assets/css/style.css">
    <link rel="stylesheet" href="${prefixToRoot}assets/css/responsive.css">
</head>`;
}

export function renderNavbar({ lang, prefixToRoot, prefixToHome }) {
    const dict = translations[lang];
    const waHref = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(dict["contact.whatsapp"])}`;
    const idPressed = lang === "id" ? "true" : "false";
    const enPressed = lang === "en" ? "true" : "false";
    const articlesHref = lang === "id" ? `${prefixToRoot}id/articles/` : `${prefixToRoot}articles/`;
    const portfolioHref = lang === "id" ? `${prefixToRoot}id/portfolio/` : `${prefixToRoot}portfolio/`;

    return `<body>
    <a class="skip-link" href="#main-content" data-i18n="skip">${escapeHtml(dict["skip"])}</a>

    <header class="site-header">
        <nav class="navbar container" aria-label="${escapeAttr(dict["nav.label"])}">
            <a href="${prefixToHome}" class="navbar__logo">Fatih Roihan</a>

            <div id="primary-navigation" class="navbar__menu">
                <ul class="navbar__links">
                    <li><a href="${prefixToHome}#services" data-i18n="nav.services">${escapeHtml(dict["nav.services"])}</a></li>
                    <li><a href="${portfolioHref}" data-i18n="nav.work">${escapeHtml(dict["nav.work"])}</a></li>
                    <li><a href="${prefixToHome}#process" data-i18n="nav.process">${escapeHtml(dict["nav.process"])}</a></li>
                    <li><a href="${prefixToHome}#about" data-i18n="nav.about">${escapeHtml(dict["nav.about"])}</a></li>
                    <li><a href="${articlesHref}" data-i18n="nav.articles">${escapeHtml(dict["nav.articles"])}</a></li>
                </ul>
            </div>

            <div class="navbar__actions">
                <div class="lang-switch" role="group" aria-label="${escapeAttr(dict["lang.label"])}">
                    <button type="button" class="lang-switch__option" data-lang-option="id" aria-pressed="${idPressed}" lang="id">ID</button>
                    <button type="button" class="lang-switch__option" data-lang-option="en" aria-pressed="${enPressed}" lang="en">EN</button>
                </div>

                <button type="button" class="theme-toggle" aria-label="${escapeAttr(dict["theme.label"])}" title="Toggle theme">
                    <svg class="theme-toggle__icon theme-toggle__icon--sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>
                    <svg class="theme-toggle__icon theme-toggle__icon--moon" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                </button>

                <a href="${waHref}"
                    class="button button--primary navbar__cta" data-contact="whatsapp" data-i18n="nav.cta"
                    data-track="whatsapp_click" data-track-location="navbar" target="_blank" rel="noopener noreferrer">${escapeHtml(dict["nav.cta"])}</a>

                <button class="navbar__toggle" type="button" aria-label="${escapeAttr(dict["nav.open"])}" aria-expanded="false"
                    aria-controls="primary-navigation">
                    <span></span><span></span><span></span>
                </button>
            </div>
        </nav>
    </header>`;
}

export function renderFooter({ lang, prefixToRoot, prefixToHome }) {
    const dict = translations[lang];
    const waHref = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(dict["contact.whatsapp"])}`;
    const emailHref = `mailto:${CONFIG.email}?subject=${encodeURIComponent(dict["contact.subject"])}&amp;body=${encodeURIComponent(dict["contact.body"])}`;
    const articlesHref = lang === "id" ? `${prefixToRoot}id/articles/` : `${prefixToRoot}articles/`;
    const portfolioHref = lang === "id" ? `${prefixToRoot}id/portfolio/` : `${prefixToRoot}portfolio/`;

    return `    <footer class="site-footer">
        <div class="container site-footer__inner">
            <div class="site-footer__brand">
                <a href="${prefixToHome}" class="navbar__logo">Fatih Roihan</a>
                <p data-i18n="footer.desc">${escapeHtml(dict["footer.desc"])}</p>
            </div>

            <nav class="site-footer__col" aria-label="${escapeAttr(dict["footer.nav"])}">
                <h2 class="site-footer__heading" data-i18n="footer.nav">${escapeHtml(dict["footer.nav"])}</h2>
                <ul>
                    <li><a href="${prefixToHome}#services" data-i18n="nav.services">${escapeHtml(dict["nav.services"])}</a></li>
                    <li><a href="${portfolioHref}" data-i18n="nav.work">${escapeHtml(dict["nav.work"])}</a></li>
                    <li><a href="${prefixToHome}#process" data-i18n="nav.process">${escapeHtml(dict["nav.process"])}</a></li>
                    <li><a href="${prefixToHome}#about" data-i18n="nav.about">${escapeHtml(dict["nav.about"])}</a></li>
                    <li><a href="${articlesHref}" data-i18n="nav.articles">${escapeHtml(dict["nav.articles"])}</a></li>
                </ul>
            </nav>

            <div class="site-footer__col">
                <h2 class="site-footer__heading" data-i18n="footer.contact">${escapeHtml(dict["footer.contact"])}</h2>
                <ul>
                    <li><a href="${waHref}"
                            data-contact="whatsapp" data-track="whatsapp_click" data-track-location="footer" target="_blank" rel="noopener noreferrer" data-i18n="footer.whatsapp">${escapeHtml(dict["footer.whatsapp"])}</a></li>
                    <li><a href="${emailHref}" data-contact="email" data-track="email_click" data-track-location="footer" data-i18n="footer.email">${escapeHtml(dict["footer.email"])}</a></li>
                    <li><a href="https://www.linkedin.com/in/fatih-roihan-909173308" data-track="linkedin_click" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
                    <li><a href="https://github.com/fatihroihandev" target="_blank" rel="noopener noreferrer">GitHub</a></li>
                </ul>
            </div>
        </div>
        <div class="container site-footer__bottom">
            <p>&copy; <span id="current-year">2026</span> Fatih Roihan. <span data-i18n="footer.rights">${escapeHtml(dict["footer.rights"])}</span></p>
        </div>
    </footer>

    <script type="module" src="${prefixToRoot}assets/js/main.js"></script>
</body>

</html>`;
}
