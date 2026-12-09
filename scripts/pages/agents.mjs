import { html, mdJoin } from "../lib/html.mjs";
import { LANGS } from "../lib/i18n.mjs";
import { renderBlocks } from "../lib/blocks.mjs";

function agents(v) {
  const { p, t } = v;
  const content = v.ctx.agents[v.lang];

  const { html: parts, md: mdParts } = renderBlocks(content.blocks, {
    vars: { name: p.name, institution: p.institution, institutionShort: p.institutionShort, studies: p.studies.join(t("list.and")).toLowerCase() },
  });
  const body = html`
<div class="page-head"><p class="eyebrow">${content.eyebrow}</p><h1>${content.title}</h1><p class="lead">${content.lead}</p></div><article class="article">${parts}</article>`;
  const md = mdJoin(`# ${content.mdTitle}`, mdParts);
  return v.page({ base: "/for-agents/", title: content.title, active: null, body, md, description: content.description ?? p.bio });
}

export const agentsPages = (ctx) => LANGS.map((lang) => agents(ctx.view(lang)));
