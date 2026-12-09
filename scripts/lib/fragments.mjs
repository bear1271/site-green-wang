// Small pieces of markup and Markdown shared by several pages.
import { html } from "./html.mjs";

export const portrait = (v, className) =>
  html`<span class="${className}"><img src="/portrait.jpg" alt="${v.p.portraitAlt}" width="640" height="915"></span>`;

/** "[Notes](/notes/index.md) · [Resources](…) …" for the end of Markdown pages. */
export function mdNav(v) {
  const links = v.ctx.site.nav
    .filter((item) => item.id !== "home")
    .map((item) => `[${v.t(`nav.${item.id}`)}](${v.r(item.route)}index.md)`);
  links.push(`[${v.t("md.agents")}](${v.r("/for-agents/")}index.md)`);
  return links.join(" · ");
}

export const unique = (items) => [...new Set(items)];

// ---- profile entries: one record renders to HTML and to Markdown -------------------------------
// record: { id?, title, url?, meta: [text], detail, links?: [{ label, url }] }

/** Meta line parts with dates localized; empty parts are dropped. */
export const metaOf = (v, parts) => parts.filter(Boolean).map((part) => v.term(part));

export const entry = ({ id, title, url, meta, detail, links = [] }) =>
  html`<article class="entry"${id ? html` id="${id}"` : ""}><h3>${url ? html`<a href="${url}">${title}</a>` : title}</h3>${meta.length ? html`<p class="entry-meta">${meta.join(" · ")}</p>` : ""}<p>${detail}${links.map((link) => html` <a href="${link.url}">${link.label}</a>`)}</p></article>`;

export const mdEntry = ({ title, url, meta, detail, links = [] }) =>
  `### ${url ? `[${title}](${url})` : title}\n${meta.length ? `${meta.join(" · ")}\n\n` : "\n"}${detail}${links.map((link) => ` [${link.label}](${link.url})`).join("")}`;

/** A labelled band: heading on the left, entries on the right. */
export const band = (id, title, content) =>
  html`<section class="band" aria-labelledby="${id}"><h2 id="${id}">${title}</h2><div>${content}</div></section>`;

export const experienceEntries = (v, group) =>
  group.items.map((x) => ({ title: x.organization, url: x.url, meta: metaOf(v, [x.role, x.place, x.period]), detail: x.detail, links: x.links }));
