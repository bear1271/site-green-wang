// Machine-readable companions of the site: profile.json, llms.txt,
// sitemap.xml and robots.txt. Public JSON keeps its long-standing English-only shape.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { esc, json } from "./html.mjs";

export async function discoveryFiles(ctx, sitemapPages) {
  const v = ctx.view("en");
  const { p } = v;
  const url = ctx.url;

  const profile = {
    schemaVersion: 2,
    updated: p.updated,
    name: p.name,
    alternateNames: p.alternateNames,
    role: p.role,
    institution: p.institution,
    studies: p.studies,
    bio: p.bio,
    interests: p.interests,
    education: p.education,
    research: p.research,
    experience: p.experience,
    email: p.email,
    url: url("/"),
    cv: url("/cv.pdf"),
  };

  const template = await readFile(path.join(ctx.root, "content/pages/llms.template.txt"), "utf8");
  const values = {
    name: p.name,
    tagline: `${p.institutionShort} ${p.role.toLowerCase()} studying ${p.studies.join(" and ").toLowerCase()}.`,
    bio: p.bio,
    updated: p.updated,
    research: p.research.map((x) => `- ${x.title}: ${x.type}, ${x.course}, ${x.period}. ${x.description}`).join("\n"),
  };
  const llms = template
    .replace(/\{url:([^}]+)\}/g, (_, route) => url(route))
    .replace(/\{(\w+)\}/g, (_, key) => {
      if (!(key in values)) throw new Error(`Unknown placeholder {${key}} in llms.template.txt`);
      return values[key];
    });

  const urls = [...sitemapPages].sort((a, b) => a.route.localeCompare(b.route)).map((page) => `<url><loc>${esc(url(page.route))}</loc><lastmod>${ctx.updated}</lastmod></url>`);
  return {
    "profile.json": json(profile),
    "llms.txt": llms,
    "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`,
    "robots.txt": `User-agent: *\nAllow: /\nSitemap: ${url("/sitemap.xml")}\n`,
  };
}
