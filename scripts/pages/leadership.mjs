import { html, mdJoin } from "../lib/html.mjs";
import { LANGS } from "../lib/i18n.mjs";
import { band, entry, experienceEntries, mdEntry } from "../lib/fragments.mjs";

// Experience groups whose `page` is "leadership" in content/profile.json.
function leadership(v) {
  const { p, t } = v;
  const groups = p.experience.filter((group) => group.page === "leadership").map((group) => ({ ...group, entries: experienceEntries(v, group) }));
  const body = html`
<div class="page-head"><h1>${t("nav.leadership")}</h1><p class="lead">${t("leadership.lead")}</p></div>
${groups.map((group) => band(group.id, group.title, group.entries.map(entry)))}`;
  const md = mdJoin(
    `# ${t("nav.leadership")}`,
    t("leadership.lead"),
    groups.flatMap((group) => [`## ${group.title}`, ...group.entries.map(mdEntry)]),
  );
  return v.page({ base: "/leadership/", title: t("nav.leadership"), active: "leadership", body, md, description: t("leadership.lead") });
}

export const leadershipPages = (ctx) => LANGS.map((lang) => leadership(ctx.view(lang)));
