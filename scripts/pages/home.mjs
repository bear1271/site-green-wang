import { html, mdJoin } from "../lib/html.mjs";
import { LANGS } from "../lib/i18n.mjs";
import { mdNav, portrait } from "../lib/fragments.mjs";

// The whole profile is one page: summary, education, research and experience, all from content/profile.json.
const metaOf = (v, parts) => parts.filter(Boolean).map((part) => v.term(part));

const entry = (v, { id, title, url, meta, detail, links = [] }) =>
  html`<article class="entry"${id ? html` id="${id}"` : ""}><h3>${url ? html`<a href="${url}">${title}</a>` : title}</h3>${meta.length ? html`<p class="entry-meta">${meta.join(" · ")}</p>` : ""}<p>${detail}${links.map((link) => html` <a href="${link.url}">${link.label}</a>`)}</p></article>`;

const mdEntry = ({ title, url, meta, detail, links = [] }) => `### ${url ? `[${title}](${url})` : title}\n${meta.length ? `${meta.join(" · ")}\n\n` : "\n"}${detail}${links.map((link) => ` [${link.label}](${link.url})`).join("")}`;

const band = (id, title, content) =>
  html`<section class="band" aria-labelledby="${id}"><h2 id="${id}">${title}</h2><div>${content}</div></section>`;

function home(v) {
  const { p, t } = v;
  const studies = p.studies.join(t("list.and"));
  const education = { title: p.institution, meta: metaOf(v, [`${p.role}${v.comma}${studies}`, p.education.period]), detail: p.education.training };
  const research = p.research.map((x) => ({ id: x.id, title: x.title, meta: metaOf(v, [x.type, x.course, x.period]), detail: x.description }));
  const groups = p.experience.map((group) => ({
    ...group,
    entries: group.items.map((x) => ({ title: x.organization, url: x.url, meta: metaOf(v, [x.role, x.place, x.period]), detail: x.detail, links: x.links })),
  }));

  const body = html`
<section class="hero"><div><h1>${p.displayName} <span>${p.displayAlternate}</span></h1><p class="hero-meta">${p.institution} · ${studies}</p><p class="intro">${p.bio}</p><div class="hero-links"><a href="mailto:${p.email}">${p.email}</a><a href="${t("home.cvFile")}">${t("home.cv")}</a></div></div>${portrait(v, "portrait")}</section>
${band("education", t("home.education"), entry(v, education))}
${band("research", t("home.research"), research.map((x) => entry(v, x)))}
${groups.map((group) => band(group.id, group.title, group.entries.map((x) => entry(v, x))))}`;

  const md = mdJoin(
    `# ${p.fullName}`,
    p.bio,
    `${t("home.interests")}${v.colon}${p.interests.join(v.semi)}`,
    `## ${t("home.education")}`,
    mdEntry(education),
    `## ${t("home.research")}`,
    research.map(mdEntry),
    groups.flatMap((group) => [`## ${group.title}`, ...group.entries.map(mdEntry)]),
    `## ${t("home.contact")}\n${p.email}\n\n[${t("home.cv")}](${t("home.cvFile")})`,
    mdNav(v),
  );
  const schema = { "@type": "ProfilePage", "@id": v.url(v.r("/")), name: p.fullName, mainEntity: { "@id": v.url("/#person") }, dateModified: v.ctx.updated };
  return v.page({ base: "/", title: t("nav.home"), documentTitle: t("home.documentTitle", { name: p.shortName }), active: "home", body, md, description: p.bio, schema });
}

export const homePages = (ctx) => LANGS.map((lang) => home(ctx.view(lang)));
