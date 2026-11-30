// Generates the portfolio: /portfolio/ hub, one case-study page per project (EN + ID),
// and the featured project cards on the homepage.
// Input: content/projects/*.json (field reference: content/projects/README.md)
// Usage: node scripts/build-projects.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync } from "node:fs";
import { CONFIG } from "../assets/js/config.js";
import { translations } from "../assets/js/translations.js";
import { loadProjects } from "./lib/projects.mjs";
import {
    ORIGIN,
    escapeHtml,
    escapeAttr,
    toPublicImageHref,
    toAbsoluteImageUrl,
    renderSharedHead,
    renderNavbar,
    renderFooter,
} from "./lib/layout.mjs";

const root = new URL("../", import.meta.url);
const HOME_FEATURED_LIMIT = 6;

const STATUS_KEYS = {
    live: "work.status.production",
    "in-development": "work.status.dev",
    internal: "work.status.internal",
    prototype: "work.status.prototype",
};

// Page copy that only the generated pages use.
const UI = {
    en: {
        home: "Home",
        portfolio: "Portfolio",
        hubTitle: "Portfolio: All Projects & Case Studies | Fatih Roihan",
        hubHeading: "Every project, <span>from brief to build.</span>",
        hubDesc:
            "All projects I have built: client websites, enterprise internal platforms, SaaS products, and tools. Open one to see the problem, the solution, and the stack.",
        projects: (n) => `${n} projects`,
        filterLabel: "Filter projects",
        context: "Context",
        built: "What I built",
        features: "Key features",
        stack: "Tech stack",
        outcome: "Outcome",
        gallery: "Screens",
        role: "Role",
        year: "Year",
        status: "Status",
        type: "Type",
        visit: "Visit live site",
        repo: "View code",
        nda: "This system was built for a company under confidentiality. Screens, data, and client details are not shown here; I am happy to walk you through the approach and architecture in a call.",
        prev: "Previous",
        next: "Next",
        all: "All projects",
        ctaEyebrow: "Similar project in mind?",
        ctaTitle: "Let's build <span>yours next.</span>",
        caseStudy: "Case study",
    },
    id: {
        home: "Beranda",
        portfolio: "Portofolio",
        hubTitle: "Portofolio: Semua Proyek & Studi Kasus | Fatih Roihan",
        hubHeading: "Semua proyek, <span>dari brief hingga rilis.</span>",
        hubDesc:
            "Semua proyek yang pernah saya bangun: website klien, platform internal enterprise, produk SaaS, dan tools. Buka satu proyek untuk melihat masalah, solusi, dan stack-nya.",
        projects: (n) => `${n} proyek`,
        filterLabel: "Filter proyek",
        context: "Konteks",
        built: "Yang saya bangun",
        features: "Fitur utama",
        stack: "Tech stack",
        outcome: "Hasil",
        gallery: "Tampilan",
        role: "Peran",
        year: "Tahun",
        status: "Status",
        type: "Jenis",
        visit: "Kunjungi website",
        repo: "Lihat kode",
        nda: "Sistem ini dibangun untuk perusahaan dengan perjanjian kerahasiaan. Tampilan, data, dan detail klien tidak ditampilkan di sini; saya dengan senang hati menjelaskan pendekatan dan arsitekturnya lewat diskusi.",
        prev: "Sebelumnya",
        next: "Berikutnya",
        all: "Semua proyek",
        ctaEyebrow: "Punya proyek serupa?",
        ctaTitle: "Mari bangun <span>proyek Anda berikutnya.</span>",
        caseStudy: "Studi kasus",
    },
};

const pad2 = (n) => String(n).padStart(2, "0");
const projectPath = (slug, lang) => (lang === "id" ? `id/portfolio/${slug}/` : `portfolio/${slug}/`);
const projectUrl = (slug, lang) => `${ORIGIN}/${projectPath(slug, lang)}`;
const hubUrl = (lang) => (lang === "id" ? `${ORIGIN}/id/portfolio/` : `${ORIGIN}/portfolio/`);

function waHref(project, lang) {
    const dict = translations[lang];
    const message = dict[project.whatsappMessage] || dict["contact.whatsapp.project"];
    return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;
}

// Fit a sentence into the 70–175 character range the SEO check requires.
function metaDescription(loc) {
    let text = loc.summary.trim();
    if (text.length < 70) text = `${text} ${loc.problem.trim()}`;
    if (text.length > 170) text = `${text.slice(0, 167).replace(/\s+\S*$/, "")}…`;
    return text;
}

function pageTitle(loc, lang) {
    const suffix = lang === "id" ? " | Studi Kasus | Fatih Roihan" : " | Case Study | Fatih Roihan";
    if (loc.title.length + suffix.length <= 75) return `${loc.title}${suffix}`;
    const short = " | Fatih Roihan";
    return `${loc.title.slice(0, 75 - short.length).trim()}${short}`;
}

// ---------- Labels (chips) ----------

function chips(project, lang, { bilingual = false } = {}) {
    const dict = translations[lang];
    const chip = (key, modifier) =>
        `<span class="project__kind project__kind--${modifier}"${bilingual ? ` data-i18n="${key}"` : ""}>${escapeHtml(dict[key])}</span>`;
    const parts = [chip(`work.kind.${project.kind}`, project.kind)];
    if (project.confidential) parts.push(chip("work.status.confidential", "muted"));
    else if (STATUS_KEYS[project.status]) parts.push(chip(STATUS_KEYS[project.status], "muted"));
    return parts.join("\n                            ");
}

// ---------- Cards ----------

// `home` cards live in the bilingual homepage (text swapped by i18n.js and build-id.mjs);
// hub cards are rendered in a single language.
function renderCard(project, lang, { home = false, headingTag = "h2" } = {}) {
    const loc = project[lang];
    const text = (tag, cls, en, id, attrs = "") =>
        home
            ? `<${tag} class="${cls}"${attrs} data-i18n-inline-en="${escapeAttr(en)}" data-i18n-inline-id="${escapeAttr(id)}">${escapeAttr(en)}</${tag}>`
            : `<${tag} class="${cls}"${attrs}>${escapeHtml(lang === "id" ? id : en)}</${tag}>`;

    const linkAttrs = home
        ? ` href="${projectPath(project.slug, "en")}" data-i18n-href-en="${projectPath(project.slug, "en")}" data-i18n-href-id="${projectPath(project.slug, "id")}"`
        : ` href="${project.slug}/"`;

    const tags = project.en.tags
        .map((tag, i) => text("span", "project__pill", tag, project.id.tags[i] ?? tag))
        .join("\n                            ");
    const view = home
        ? `<span class="project__cta" data-i18n="work.view">${escapeHtml(translations.en["work.view"])}</span>`
        : `<span class="project__cta">${escapeHtml(translations[lang]["work.view"])}</span>`;

    return `                    <article class="project" data-category="${project.category}">
                        <p class="project__tags">
                            ${chips(project, home ? "en" : lang, { bilingual: home })}
                        </p>
                        <${headingTag} class="project__title">${text("a", "project__link", project.en.title, project.id.title, linkAttrs)}</${headingTag}>
                        ${text("p", "project__summary", project.en.summary, project.id.summary)}
                        <div class="project__highlights">
                            ${tags}
                        </div>
                        <div class="project__action" aria-hidden="true">
                            ${view}
                        </div>
                    </article>`;
}

// ---------- Hub page ----------

function renderHub(projects, lang) {
    const ui = UI[lang];
    const dict = translations[lang];
    const isId = lang === "id";
    const prefixToRoot = isId ? "../../" : "../";
    const prefixToHome = "../";
    const canonicalUrl = hubUrl(lang);

    const head = renderSharedHead({
        lang,
        pageTitle: ui.hubTitle,
        description: ui.hubDesc,
        canonicalUrl,
        enUrl: hubUrl("en"),
        idUrl: hubUrl("id"),
        ogImage: `${ORIGIN}/assets/images/og-cover.png`,
        prefixToRoot,
        altTargetHref: isId ? "../../portfolio/" : "../id/portfolio/",
        jsonLdObject: {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "CollectionPage",
                    "@id": `${canonicalUrl}#collection`,
                    "url": canonicalUrl,
                    "name": ui.hubTitle,
                    "description": ui.hubDesc,
                    "inLanguage": lang,
                    "isPartOf": { "@id": `${ORIGIN}/#website` },
                    "mainEntity": {
                        "@type": "ItemList",
                        "itemListElement": projects.map((project, index) => ({
                            "@type": "ListItem",
                            "position": index + 1,
                            "url": projectUrl(project.slug, lang),
                            "name": project[lang].title,
                        })),
                    },
                },
                {
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        { "@type": "ListItem", "position": 1, "name": ui.home, "item": isId ? `${ORIGIN}/id/` : `${ORIGIN}/` },
                        { "@type": "ListItem", "position": 2, "name": ui.portfolio, "item": canonicalUrl },
                    ],
                },
            ],
        },
    });

    const counts = { all: projects.length };
    for (const project of projects) counts[project.category] = (counts[project.category] || 0) + 1;
    const filter = (key, label) =>
        counts[key] || key === "all"
            ? `<button type="button" class="project-filter__btn${key === "all" ? " is-active" : ""}" data-filter="${key}" aria-pressed="${key === "all"}">${escapeHtml(label)} <span class="project-filter__count">${counts[key] || 0}</span></button>`
            : "";

    return `${head}
${renderNavbar({ lang, prefixToRoot, prefixToHome })}

    <main id="main-content" tabindex="-1">
        <header class="article-hero">
            <div class="container">
                <nav class="breadcrumb" aria-label="Breadcrumb">
                    <a href="${prefixToHome}">${ui.home}</a>
                    <span class="breadcrumb__sep">/</span>
                    <span aria-current="page">${ui.portfolio}</span>
                </nav>
                <div class="article-header">
                    <p class="eyebrow">${ui.portfolio} · ${ui.projects(projects.length)}</p>
                    <h1 class="article-header__title">${ui.hubHeading}</h1>
                    <p class="article-header__desc">${escapeHtml(ui.hubDesc)}</p>
                </div>
            </div>
        </header>

        <section class="section section--flush-top" aria-label="${escapeAttr(ui.portfolio)}">
            <div class="container">
                <div class="project-filter" role="group" aria-label="${escapeAttr(ui.filterLabel)}">
                    ${[
                        filter("all", dict["work.filter.all"]),
                        filter("client", dict["work.filter.client"]),
                        filter("enterprise", dict["work.filter.enterprise"]),
                        filter("saas", dict["work.filter.saas"]),
                    ]
                        .filter(Boolean)
                        .join("\n                    ")}
                </div>
                <div class="projects">
${projects.map((project) => renderCard(project, lang)).join("\n")}
                </div>
            </div>
        </section>

${renderContact(lang, `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(dict["contact.whatsapp.project"])}`, "portfolio-hub")}
    </main>

${renderFooter({ lang, prefixToRoot, prefixToHome })}`;
}

function renderContact(lang, href, location) {
    const ui = UI[lang];
    const dict = translations[lang];
    return `        <section class="contact" aria-labelledby="case-contact-title">
            <div class="contact__glow" aria-hidden="true"></div>
            <div class="container contact__inner">
                <p class="eyebrow eyebrow--light">${escapeHtml(ui.ctaEyebrow)}</p>
                <h2 id="case-contact-title" class="contact__title">${ui.ctaTitle}</h2>
                <p class="contact__desc">${escapeHtml(dict["final.desc"])}</p>
                <div class="contact__actions">
                    <a href="${escapeAttr(href)}" class="button button--light button--lg" data-contact="whatsapp" data-track="whatsapp_click" data-track-location="${location}" target="_blank" rel="noopener noreferrer">${escapeHtml(dict["final.whatsapp"])}</a>
                </div>
            </div>
        </section>`;
}

// ---------- Case study page ----------

function renderImage(image, lang, prefixToRoot, { eager = false, sizes } = {}) {
    return `<img src="${escapeAttr(toPublicImageHref(image.src, prefixToRoot))}" width="${image.width}" height="${image.height}"${
        eager ? ' fetchpriority="high"' : ' loading="lazy"'
    } decoding="async"${sizes ? ` sizes="${sizes}"` : ""} alt="${escapeAttr(image.alt[lang])}">`;
}

function renderCase(project, projects, lang) {
    const ui = UI[lang];
    const dict = translations[lang];
    const loc = project[lang];
    const isId = lang === "id";
    const prefixToRoot = isId ? "../../../" : "../../";
    const prefixToHome = isId ? "../../" : "../../";
    const canonicalUrl = projectUrl(project.slug, lang);
    const index = projects.indexOf(project);
    const description = metaDescription(loc);
    const title = pageTitle(loc, lang);

    const head = renderSharedHead({
        lang,
        pageTitle: title,
        description,
        canonicalUrl,
        enUrl: projectUrl(project.slug, "en"),
        idUrl: projectUrl(project.slug, "id"),
        ogImage: project.cover ? toAbsoluteImageUrl(project.cover.src) : `${ORIGIN}/assets/images/og-cover.png`,
        prefixToRoot,
        altTargetHref: isId ? `../../../portfolio/${project.slug}/` : `../../id/portfolio/${project.slug}/`,
        jsonLdObject: {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "CreativeWork",
                    "@id": `${canonicalUrl}#project`,
                    "url": canonicalUrl,
                    "name": loc.title,
                    "headline": loc.title,
                    "description": description,
                    "inLanguage": lang,
                    "genre": dict[`work.kind.${project.kind}`],
                    "keywords": [...loc.tags, ...project.stack].join(", "),
                    "creator": { "@id": `${ORIGIN}/#person` },
                    "author": { "@id": `${ORIGIN}/#person` },
                    ...(project.year ? { "dateCreated": project.year } : {}),
                    ...(project.updatedAt ? { "dateModified": project.updatedAt } : {}),
                    ...(project.cover ? { "image": toAbsoluteImageUrl(project.cover.src) } : {}),
                    "isPartOf": { "@id": `${hubUrl(lang)}#collection` },
                },
                {
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        { "@type": "ListItem", "position": 1, "name": ui.home, "item": isId ? `${ORIGIN}/id/` : `${ORIGIN}/` },
                        { "@type": "ListItem", "position": 2, "name": ui.portfolio, "item": hubUrl(lang) },
                        { "@type": "ListItem", "position": 3, "name": loc.title, "item": canonicalUrl },
                    ],
                },
            ],
        },
    });

    // Meta row
    const status = project.confidential ? dict["work.status.confidential"] : dict[STATUS_KEYS[project.status]] || "";
    const meta = [
        [ui.type, escapeHtml(dict[`work.kind.${project.kind}`])],
        [ui.role, escapeHtml(loc.role.replace(/\.$/, ""))],
        project.year && [ui.year, escapeHtml(project.year)],
        status && [ui.status, escapeHtml(status)],
    ]
        .filter(Boolean)
        .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
        .join("\n                        ");

    const links = [
        project.links?.live &&
            `<a class="button button--primary" href="${escapeAttr(project.links.live)}" target="_blank" rel="noopener noreferrer">${ui.visit} ↗</a>`,
        project.links?.repo &&
            `<a class="button button--outline" href="${escapeAttr(project.links.repo)}" target="_blank" rel="noopener noreferrer">${ui.repo} ↗</a>`,
    ].filter(Boolean);

    // Cover: real image when provided, otherwise a typographic plate (no fake screenshots).
    const cover = project.cover
        ? `<figure class="case-cover">${renderImage(project.cover, lang, prefixToRoot, { eager: true, sizes: "(max-width: 1320px) 100vw, 1320px" })}</figure>`
        : `<div class="case-cover case-cover--plate" aria-hidden="true">
                    <span class="case-cover__index">${pad2(index + 1)} / ${pad2(projects.length)}</span>
                    <span class="case-cover__title">${escapeHtml(loc.title)}</span>
                    <span class="case-cover__tags">${loc.tags.map(escapeHtml).join("<i></i>")}</span>
                </div>`;

    // Body blocks, numbered; empty ones are left out.
    const blocks = [
        [ui.context, `<p>${escapeHtml(loc.problem)}</p>`],
        // The hero lead already shows the summary; repeat "what I built" only when it says more.
        loc.built.trim() !== loc.summary.trim() && [ui.built, `<p>${escapeHtml(loc.built)}</p>`],
        loc.features.length && [ui.features, `<ul class="case-list">${loc.features.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`],
        project.stack.length && [ui.stack, `<ul class="case-stack">${project.stack.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>`],
        loc.outcome && [ui.outcome, `<p>${escapeHtml(loc.outcome)}</p>`],
        project.gallery.length && [
            ui.gallery,
            `<div class="case-gallery">${project.gallery
                .map(
                    (image) =>
                        `<figure>${renderImage(image, lang, prefixToRoot, { sizes: "(max-width: 980px) 100vw, 860px" })}${
                            image.caption?.[lang] ? `<figcaption>${escapeHtml(image.caption[lang])}</figcaption>` : ""
                        }</figure>`
                )
                .join("")}</div>`,
        ],
    ]
        .filter(Boolean)
        .map(
            ([label, html], i) => `                <section class="case-block">
                    <h2 class="case-block__label"><span>${pad2(i + 1)}</span>${label}</h2>
                    <div class="case-block__content">${html}</div>
                </section>`
        )
        .join("\n");

    const nda = project.confidential
        ? `                <aside class="case-note">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>
                    <p>${escapeHtml(ui.nda)}</p>
                </aside>`
        : "";

    const prev = projects[(index - 1 + projects.length) % projects.length];
    const next = projects[(index + 1) % projects.length];
    const navLink = (target, label, cls) =>
        `<a class="case-nav__link ${cls}" href="../${target.slug}/"><span>${label}</span><strong>${escapeHtml(target[lang].title)}</strong></a>`;

    return `${head}
${renderNavbar({ lang, prefixToRoot, prefixToHome })}

    <main id="main-content" tabindex="-1">
        <header class="case-hero">
            <div class="container">
                <nav class="breadcrumb" aria-label="Breadcrumb">
                    <a href="${prefixToHome}">${ui.home}</a>
                    <span class="breadcrumb__sep">/</span>
                    <a href="../">${ui.portfolio}</a>
                    <span class="breadcrumb__sep">/</span>
                    <span aria-current="page">${escapeHtml(loc.title)}</span>
                </nav>
                <p class="project__tags">
                    ${chips(project, lang)}
                </p>
                <h1 class="case-hero__title">${escapeHtml(loc.title)}</h1>
                <p class="case-hero__lead">${escapeHtml(loc.summary)}</p>
                <div class="case-hero__foot">
                    <dl class="case-meta">
                        ${meta}
                    </dl>
                    ${links.length ? `<div class="case-hero__links">${links.join("")}</div>` : ""}
                </div>
            </div>
        </header>

        <div class="container">
            ${cover}
        </div>

        <article class="section case-body" aria-label="${escapeAttr(ui.caseStudy)}">
            <div class="container case-body__inner">
${blocks}
${nda}
            </div>
        </article>

        <nav class="container case-nav" aria-label="${escapeAttr(ui.portfolio)}">
            ${navLink(prev, `← ${ui.prev}`, "case-nav__link--prev")}
            <a class="case-nav__all" href="../">${ui.all}</a>
            ${navLink(next, `${ui.next} →`, "case-nav__link--next")}
        </nav>

${renderContact(lang, waHref(project, lang), `case-${project.slug}`)}
    </main>

${renderFooter({ lang, prefixToRoot, prefixToHome })}`;
}

// ---------- Homepage featured block ----------

function injectHomepage(projects) {
    const file = new URL("index.html", root);
    const html = readFileSync(file, "utf8");
    const start = "<!-- PROJECTS_FEATURED_START -->";
    const end = "<!-- PROJECTS_FEATURED_END -->";
    if (!html.includes(start)) {
        console.log("Homepage has no featured projects block; skipping injection");
        return;
    }

    const featured = projects.filter((p) => p.featured).slice(0, HOME_FEATURED_LIMIT);
    const allEn = `${translations.en["work.all"]} (${projects.length})`;
    const allId = `${translations.id["work.all"]} (${projects.length})`;
    const block = `${start}
                <div class="projects">
${featured.map((p) => renderCard(p, "en", { home: true, headingTag: "h3" })).join("\n")}
                </div>
                <div class="projects__more">
                    <a href="portfolio/" data-i18n-href-en="portfolio/" data-i18n-href-id="id/portfolio/" class="button button--secondary button--lg" data-i18n-inline-en="${escapeAttr(allEn)}" data-i18n-inline-id="${escapeAttr(allId)}">${escapeAttr(allEn)}</a>
                </div>
                ${end}`;

    const updated = html.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
    if (updated !== html) {
        writeFileSync(file, updated);
        console.log(`Updated index.html with ${featured.length} featured project(s)`);
    }
}

// ---------- Main ----------

function write(path, html) {
    const url = new URL(path, root);
    mkdirSync(new URL("./", url), { recursive: true });
    writeFileSync(url, html);
}

// Remove case-study folders whose project JSON was deleted or renamed.
function pruneStale(projects) {
    const slugs = new Set(projects.map((p) => p.slug));
    for (const base of ["portfolio/", "id/portfolio/"]) {
        const dir = new URL(base, root);
        if (!existsSync(dir)) continue;
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            if (entry.isDirectory() && !slugs.has(entry.name)) {
                rmSync(new URL(`${entry.name}/`, dir), { recursive: true });
                console.log(`Removed stale ${base}${entry.name}/`);
            }
        }
    }
}

const projects = loadProjects();
console.log(`Loaded ${projects.length} project(s) from content/projects`);
pruneStale(projects);
for (const lang of ["en", "id"]) {
    const base = lang === "id" ? "id/portfolio/" : "portfolio/";
    write(`${base}index.html`, renderHub(projects, lang));
    for (const project of projects) write(`${base}${project.slug}/index.html`, renderCase(project, projects, lang));
}
console.log(`Wrote portfolio hub + ${projects.length} case studies (en, id)`);
injectHomepage(projects);
