import type { ElementState } from "../element/element-state.js";
import {
  cat,
  choice,
  el,
  opt,
  plus,
  seq,
  star,
  text,
  transparent,
  type ContentModel,
  type Model,
} from "./model.js";
import { isCustomElementName } from "./categories.js";

type Definition = ContentModel | ((element: ElementState<any>) => ContentModel);

const flowItem = cat("flow");
const phrasingItem = cat("phrasing");
const scripts = cat("script-supporting");

const only = (model: Model): ContentModel => ({ model });
const withScripts = (model: Model): ContentModel => ({
  model,
  intermixScripts: true,
});

const nothing = only(seq());
const textOnly = only(star(text));
const flow = only(star(flowItem));
const phrasing = only(star(phrasingItem));
const transparentOnly = only(star(transparent));
const list = only(star(choice(el("li"), scripts)));
const rows = only(star(choice(el("tr"), scripts)));
const phrasingAndHeadings = only(star(choice(phrasingItem, cat("heading"))));

export function hasAncestor(
  element: ElementState<any>,
  names: string[],
): boolean {
  for (const ancestor of element.ancestors()) {
    // The contents of a template belong to another document.
    if (ancestor.name === "template") {
      return false;
    }
    if (names.includes(ancestor.name)) {
      return true;
    }
  }
  return false;
}

const media: Definition = (element) =>
  only(
    seq(
      element.attributes.has("src") ? seq() : star(el("source")),
      star(el("track")),
      star(transparent),
    ),
  );

/**
 * The model of a `<div>` depends on what it is in. If the ancestors are only
 * known up to some `<div>`, everything which may be allowed is.
 */
const div: Definition = (element) => {
  if (element.parent()?.name === "dl") {
    return withScripts(seq(plus(el("dt")), plus(el("dd"))));
  }
  if (hasAncestor(element, ["option", "optgroup", "select"])) {
    return transparentOnly;
  }
  for (const { name } of element.ancestors()) {
    if (name === "template") {
      break;
    }
    if (name !== "div") {
      return flow;
    }
  }
  return only(
    star(
      choice(
        flowItem,
        el("option"),
        el("optgroup"),
        el("legend"),
        ...(element.parent() ? [] : [el("dt"), el("dd")]),
      ),
    ),
  );
};

/** Whether the element is a drop-down box rather than a list box. */
export function isDropDown(select: ElementState<any>): boolean {
  const size = parseInt(select.attributes.get("size") ?? "", 10);
  return !select.attributes.has("multiple") && !(size > 1);
}

/**
 * Content models by element name.
 *
 * `<template>` is left out on purpose: its contents belong to another document.
 *
 * @see https://html.spec.whatwg.org/multipage/indices.html#elements-3
 */
const CONTENT_MODELS: Record<string, Definition> = {
  // The document element and metadata
  html: only(seq(el("head"), el("body"))),
  head: {
    model: star(cat("metadata")),
    counts: { title: { min: 1, max: 1 }, base: { min: 0, max: 1 } },
  },
  title: only(plus(text)),
  base: nothing,
  link: nothing,
  meta: nothing,
  style: textOnly,

  // Sections
  body: flow,
  article: flow,
  section: flow,
  nav: flow,
  aside: flow,
  h1: phrasing,
  h2: phrasing,
  h3: phrasing,
  h4: phrasing,
  h5: phrasing,
  h6: phrasing,
  hgroup: withScripts(
    seq(
      star(el("p")),
      choice(el("h1"), el("h2"), el("h3"), el("h4"), el("h5"), el("h6")),
      star(el("p")),
    ),
  ),
  header: flow,
  footer: flow,
  address: flow,

  // Grouping content
  p: phrasing,
  hr: nothing,
  pre: phrasing,
  blockquote: flow,
  ol: list,
  ul: list,
  menu: list,
  li: flow,
  dl: withScripts(
    choice(star(seq(plus(el("dt")), plus(el("dd")))), plus(el("div"))),
  ),
  dt: flow,
  dd: flow,
  figure: only(
    choice(
      seq(el("figcaption"), star(flowItem)),
      seq(star(flowItem), opt(el("figcaption"))),
    ),
  ),
  figcaption: flow,
  main: flow,
  search: flow,
  div,

  // Text-level semantics
  a: transparentOnly,
  em: phrasing,
  strong: phrasing,
  small: phrasing,
  s: phrasing,
  cite: phrasing,
  q: phrasing,
  dfn: phrasing,
  abbr: phrasing,
  ruby: only(
    plus(
      seq(
        plus(phrasingItem),
        choice(plus(el("rt")), seq(el("rp"), plus(seq(el("rt"), el("rp"))))),
      ),
    ),
  ),
  rt: phrasing,
  rp: textOnly,
  data: phrasing,
  time: (element) => (element.attributes.has("datetime") ? phrasing : textOnly),
  code: phrasing,
  var: phrasing,
  samp: phrasing,
  kbd: phrasing,
  sub: phrasing,
  sup: phrasing,
  i: phrasing,
  b: phrasing,
  u: phrasing,
  mark: phrasing,
  bdi: phrasing,
  bdo: phrasing,
  span: phrasing,
  br: nothing,
  wbr: nothing,

  // Edits
  ins: transparentOnly,
  del: transparentOnly,

  // Embedded content
  picture: withScripts(seq(star(el("source")), el("img"))),
  source: nothing,
  img: nothing,
  iframe: nothing,
  embed: nothing,
  object: transparentOnly,
  video: media,
  audio: media,
  track: nothing,
  map: transparentOnly,
  area: nothing,

  // Tabular data
  table: withScripts(
    seq(
      opt(el("caption")),
      star(el("colgroup")),
      opt(el("thead")),
      choice(star(el("tbody")), plus(el("tr"))),
      opt(el("tfoot")),
    ),
  ),
  caption: flow,
  colgroup: (element) =>
    element.attributes.has("span")
      ? nothing
      : only(star(choice(el("col"), el("template")))),
  col: nothing,
  tbody: rows,
  thead: rows,
  tfoot: rows,
  tr: only(star(choice(el("td"), el("th"), scripts))),
  td: flow,
  th: flow,

  // Forms
  form: flow,
  label: phrasing,
  input: nothing,
  button: phrasing,
  select: (element) =>
    only(
      seq(
        isDropDown(element) ? opt(el("button")) : seq(),
        star(
          choice(
            el("option"),
            el("optgroup"),
            el("hr"),
            scripts,
            el("noscript"),
            el("div"),
          ),
        ),
      ),
    ),
  datalist: only(
    choice(star(phrasingItem), star(choice(el("option"), scripts))),
  ),
  optgroup: only(
    seq(
      opt(el("legend")),
      star(choice(el("option"), scripts, el("noscript"), el("div"))),
    ),
  ),
  option: (element) => {
    if (element.attributes.has("label")) {
      return element.attributes.has("value") ? nothing : textOnly;
    }
    return hasAncestor(element, ["datalist"])
      ? textOnly
      : only(star(choice(el("div"), phrasingItem)));
  },
  textarea: textOnly,
  output: phrasing,
  progress: phrasing,
  meter: phrasing,
  fieldset: only(seq(opt(el("legend")), star(flowItem))),
  legend: (element) =>
    element.parent()?.name === "optgroup" ? phrasing : phrasingAndHeadings,
  selectedcontent: nothing,

  // Interactive elements
  details: only(seq(el("summary"), star(flowItem))),
  summary: phrasingAndHeadings,
  dialog: flow,

  // Scripting
  script: textOnly,
  noscript: (element) =>
    element.parent()?.name === "head"
      ? only(star(choice(el("link"), el("style"), el("meta"))))
      : transparentOnly,
  slot: transparentOnly,
  canvas: transparentOnly,
};

/** Whether the library knows what the element is, even without a model. */
export function isKnownElement(name: string): boolean {
  return (
    Object.prototype.hasOwnProperty.call(CONTENT_MODELS, name) ||
    name === "template" ||
    name === "svg" ||
    name === "math" ||
    isCustomElementName(name)
  );
}

/** Returns `null` if there is no content model for the element. */
export function getContentModel(
  element: ElementState<any>,
): ContentModel | null {
  if (isCustomElementName(element.name)) {
    return transparentOnly;
  }
  if (!Object.prototype.hasOwnProperty.call(CONTENT_MODELS, element.name)) {
    return null;
  }
  const definition = CONTENT_MODELS[element.name];
  return typeof definition === "function" ? definition(element) : definition;
}
