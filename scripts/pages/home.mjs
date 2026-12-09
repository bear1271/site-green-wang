import { html, mdJoin } from "../lib/html.mjs";
import { LANGS } from "../lib/i18n.mjs";
import { band, entry, experienceEntries, mdEntry, mdNav, metaOf, portrait } from "../lib/fragments.mjs";

// Home is a short introduction: who, current research, and the experience groups whose `page` is "home"
// in content/profile.json. Leadership and the fuller record (education, earlier work, CV) have their own pages.
function home(v) {
  const { p, t, r } = v;
  const studies = p.studies.join(t("list.and"));
  const research = p.research.filter((x) => x.current).map((x) => ({ title: x.title, meta: metaOf(v, [x.type, x.period]), detail: x.question }));
  const groups = p.experience.filter((group) => group.page === "home").map((group) => ({ ...group, entries: experienceEntries(v, group) }));

  const body = html`
<section class="hero"><div><h1>${p.displayName} <span>${p.displayAlternate}</span></h1><p class="hero-meta">${p.institution} · ${studies}</p><p class="intro">${p.bio}</p><p class="intro-more">${p.approach}</p><div class="hero-links"><a href="${r("/about/")}">${t("home.about")}</a><a href="mailto:${p.email}">${p.email}</a></div></div>${portrait(v, "portrait")}</section>
${band("research", t("home.research"), research.map(entry))}
${groups.map((group) => band(group.id, group.title, group.entries.map(entry)))}`;

  const md = mdJoin(
    `# ${p.fullName}`,
    p.bio,
    p.approach,
    `## ${t("home.research")}`,
    research.map(mdEntry),
    groups.flatMap((group) => [`## ${group.title}`, ...group.entries.map(mdEntry)]),
    `## ${t("home.contact")}\n${p.email}`,
    mdNav(v),
  );
  return v.page({ base: "/", title: t("nav.home"), documentTitle: t("home.documentTitle", { name: p.shortName }), active: "home", body, md, description: p.bio });
}

export const homePages = (ctx) => LANGS.map((lang) => home(ctx.view(lang)));
