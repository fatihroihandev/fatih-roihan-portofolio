// Portfolio project data: content/projects/*.json -> validated, sorted project list.
// Field reference: content/projects/README.md
import { readFileSync, readdirSync, existsSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const PROJECTS_DIR = new URL("content/projects/", root);

export const CATEGORIES = ["client", "enterprise", "saas"];
export const KINDS = ["client", "enterprise", "saas", "personal"];
export const STATUSES = ["live", "in-development", "internal", "prototype", ""];
const LANGS = ["en", "id"];

function fail(file, message) {
    throw new Error(`content/projects/${file}: ${message}`);
}

function validate(project, file) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug || "")) fail(file, "slug must be kebab-case");
    if (`${project.slug}.json` !== file) fail(file, `file name must be ${project.slug}.json`);
    if (!Number.isFinite(project.order)) fail(file, "order must be a number");
    if (!CATEGORIES.includes(project.category)) fail(file, `category must be one of ${CATEGORIES.join(", ")}`);
    if (!KINDS.includes(project.kind)) fail(file, `kind must be one of ${KINDS.join(", ")}`);
    if (!STATUSES.includes(project.status ?? "")) fail(file, `status must be one of ${STATUSES.filter(Boolean).join(", ")} or ""`);
    if (project.updatedAt && !/^\d{4}-\d{2}-\d{2}$/.test(project.updatedAt)) fail(file, "updatedAt must be YYYY-MM-DD");
    if (!Array.isArray(project.stack)) fail(file, "stack must be an array");

    for (const lang of LANGS) {
        const loc = project[lang];
        if (!loc) fail(file, `missing "${lang}" block`);
        for (const key of ["title", "summary", "problem", "built", "role"]) {
            if (typeof loc[key] !== "string" || !loc[key].trim()) fail(file, `${lang}.${key} is required`);
        }
        for (const key of ["tags", "features"]) {
            if (!Array.isArray(loc[key])) fail(file, `${lang}.${key} must be an array`);
        }
    }
    if (project.en.features.length !== project.id.features.length) fail(file, "en.features and id.features must have the same length");

    for (const image of [project.cover, ...(project.gallery || [])].filter(Boolean)) {
        if (!image.src || !image.width || !image.height) fail(file, "images need src, width and height");
        if (!image.alt?.en || !image.alt?.id) fail(file, "images need alt.en and alt.id");
        if (!/^https?:/.test(image.src) && !existsSync(new URL(image.src, root))) fail(file, `image not found: ${image.src}`);
    }
}

export function loadProjects() {
    if (!existsSync(PROJECTS_DIR)) return [];
    const projects = readdirSync(PROJECTS_DIR)
        .filter((file) => file.endsWith(".json"))
        .map((file) => {
            const project = JSON.parse(readFileSync(new URL(file, PROJECTS_DIR), "utf8"));
            validate(project, file);
            return {
                featured: false,
                confidential: false,
                status: "",
                year: "",
                links: {},
                gallery: [],
                cover: null,
                whatsappMessage: "contact.whatsapp",
                ...project,
            };
        })
        .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

    const slugs = new Set();
    for (const project of projects) {
        if (slugs.has(project.slug)) throw new Error(`duplicate project slug: ${project.slug}`);
        slugs.add(project.slug);
    }
    return projects;
}
