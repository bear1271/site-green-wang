import { html, mdJoin } from "../lib/html.mjs";
import { LANGS } from "../lib/i18n.mjs";
import { band, entry, experienceEntries, mdEntry, metaOf } from "../lib/fragments.mjs";

// Education, all research, the experience groups whose `page` is "about", and the CV downloads.
function about(v) {
  const { p, t } = v;
  const studies = p.studies.join(t("list.and"));
  const education = { title: p.institution, meta: metaOf(v, [`${p.role}${v.comma}${studies}`, p.education.period]), detail: p.education.training };
  const research = p.research.map((x) => ({ id: x.id, title: x.title, meta: metaOf(v, [x.type, x.course, x.period]), detail: x.description }));
  const groups = p.experience.filter((group) => group.page === "about").map((group) => ({ ...group, entries: experienceEntries(v, group) }));
  const cvs = [
    { href: "/cv.pdf", label: t("about.cvEn") },
    { href: "/cv-zh.pdf", label: t("about.cvZh") },
  ];

  const body = html`
<div class="page-head"><h1>${t("nav.about")}</h1><p class="lead">${p.bio}</p><div class="hero-links">${cvs.map((cv) => html`<a href="${cv.href}">${cv.label}</a>`)}<a href="mailto:${p.email}">${p.email}</a></div></div>
${band("education", t("about.education"), entry(education))}
${band("research", t("about.research"), research.map(entry))}
${groups.map((group) => band(group.id, group.title, group.entries.map(entry)))}`;

  const md = mdJoin(
    `# ${t("nav.about")}${v.colon}${p.fullName}`,
    p.bio,
    `${t("about.interests")}${v.colon}${p.interests.join(v.semi)}`,
    `## ${t("about.education")}`,
    mdEntry(education),
    `## ${t("about.research")}`,
    research.map(mdEntry),
    groups.flatMap((group) => [`## ${group.title}`, ...group.entries.map(mdEntry)]),
    `## ${t("home.contact")}\n${p.email}\n\n${cvs.map((cv) => `[${cv.label}](${cv.href})`).join(" · ")}`,
  );
  const schema = { "@type": "ProfilePage", "@id": v.url(v.r("/about/")), name: p.fullName, mainEntity: { "@id": v.url("/#person") }, dateModified: v.ctx.updated };
  return v.page({ base: "/about/", title: t("nav.about"), active: "about", body, md, description: p.bio, schema });
}

export const aboutPages = (ctx) => LANGS.map((lang) => about(ctx.view(lang)));
