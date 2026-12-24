import type { ElementState } from "../element/element-state.js";
import { REGEX_ASCII_WHITESPACE } from "../shared/regex.js";

/**
 * The categories which are referred to by content models.
 *
 * @see https://html.spec.whatwg.org/multipage/dom.html#kinds-of-content
 */
export type Category =
  | "metadata"
  | "flow"
  | "sectioning"
  | "heading"
  | "phrasing"
  | "interactive"
  | "labelable"
  | "script-supporting";

type Condition = (element: ElementState<any>) => boolean;

const hasAttribute =
  (key: string): Condition =>
  (element) =>
    element.attributes.has(key);

export const inputType = (element: ElementState<any>): string =>
  element.attributes.get("type")?.toLowerCase() ?? "text";

const isNotHidden: Condition = (element) => inputType(element) !== "hidden";

/** @see https://html.spec.whatwg.org/multipage/links.html#body-ok */
const BODY_OK_LINK_TYPES = new Set([
  "dns-prefetch",
  "modulepreload",
  "pingback",
  "preconnect",
  "prefetch",
  "preload",
  "stylesheet",
]);

/** @see https://html.spec.whatwg.org/multipage/semantics.html#allowed-in-the-body */
const isLinkAllowedInBody: Condition = (element) => {
  if (element.attributes.has("itemprop")) {
    return true;
  }
  const rel = (element.attributes.get("rel") ?? "")
    .toLowerCase()
    .split(REGEX_ASCII_WHITESPACE)
    .filter(Boolean);
  return rel.length > 0 && rel.every((type) => BODY_OK_LINK_TYPES.has(type));
};

const mayBeInsideMap: Condition = (element) => {
  for (const { name } of element.ancestors()) {
    if (name === "map") {
      return true;
    }
    if (name === "html") {
      return false;
    }
  }
  return true;
};

const names = (value: string) => new Set(value.split(" "));

const PHRASING =
  "a abbr audio b bdi bdo br button canvas cite code data datalist del dfn em embed i iframe img input ins kbd label map mark math meter noscript object output picture progress q ruby s samp script select selectedcontent slot small span strong sub sup svg template textarea time u var video wbr";

const MEMBERS: Record<Category, Set<string>> = {
  metadata: names("base link meta noscript script style template title"),
  phrasing: names(PHRASING),
  flow: names(
    `${PHRASING} address article aside blockquote details dialog div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre search section style table ul`,
  ),
  sectioning: names("article aside nav section"),
  heading: names("h1 h2 h3 h4 h5 h6 hgroup"),
  interactive: names("button details embed iframe label select textarea"),
  labelable: names("button meter output progress select textarea"),
  "script-supporting": names("script template"),
};

const IN_BODY: Record<string, Condition> = {
  area: mayBeInsideMap,
  link: isLinkAllowedInBody,
  meta: hasAttribute("itemprop"),
};

const CONDITIONAL_MEMBERS: Partial<
  Record<Category, Record<string, Condition>>
> = {
  flow: IN_BODY,
  phrasing: IN_BODY,
  interactive: {
    a: hasAttribute("href"),
    audio: hasAttribute("controls"),
    img: (element) =>
      element.attributes.has("usemap") || element.attributes.has("controls"),
    input: isNotHidden,
    video: hasAttribute("controls"),
  },
  labelable: { input: isNotHidden },
};

const RESERVED_HYPHENATED_NAMES = names(
  "annotation-xml color-profile font-face font-face-src font-face-uri font-face-format font-face-name missing-glyph",
);

/** @see https://html.spec.whatwg.org/multipage/custom-elements.html#valid-custom-element-name */
export function isCustomElementName(name: string): boolean {
  return /^[a-z].*-/.test(name) && !RESERVED_HYPHENATED_NAMES.has(name);
}

export function isInCategory(
  element: ElementState<any>,
  category: Category,
): boolean {
  if (MEMBERS[category].has(element.name)) {
    return true;
  }
  if (isCustomElementName(element.name)) {
    return category === "flow" || category === "phrasing";
  }
  return CONDITIONAL_MEMBERS[category]?.[element.name]?.(element) ?? false;
}
