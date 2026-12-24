import { ElementState } from "../element/element-state.js";
import {
  inputType,
  isCustomElementName,
  isInCategory,
  type Category,
} from "./categories.js";
import { hasAncestor, isDropDown } from "./content-models.js";

type State = ElementState<any>;

/** Returns whether `ancestor` disallows `element` as its descendant. */
type Rule = (element: State, ancestor: State) => boolean;

const elements =
  (...names: string[]): Rule =>
  (element) =>
    names.includes(element.name);

const categories =
  (...list: Category[]): Rule =>
  (element) =>
    list.some((category) => isInCategory(element, category));

const any =
  (...rules: Rule[]): Rule =>
  (element, ancestor) =>
    rules.some((rule) => rule(element, ancestor));

const interactive: Rule = any(categories("interactive"), (element) =>
  element.attributes.has("tabindex"),
);

const outline = any(
  elements("header", "footer"),
  categories("sectioning", "heading"),
);

/** @see https://html.spec.whatwg.org/multipage/forms.html#labeled-control */
function isLabeledControl(element: State, label: State): boolean {
  const id = label.attributes.get("for");
  if (id !== null) {
    return element.attributes.get("id") === id;
  }
  let hasUnknown = false;
  const findFirst = (parent: State): State | null => {
    for (const child of parent.options.children?.() ?? []) {
      if (child === null) {
        hasUnknown = true;
      }
      if (child === null || typeof child === "string") {
        continue;
      }
      const state = ElementState.from(child, parent);
      const found = isInCategory(state, "labelable") ? state : findFirst(state);
      if (found) {
        return found;
      }
    }
    return null;
  };
  const control = findFirst(label)?.options.node;
  const { node } = element.options;
  // Without the nodes there is no way to tell which descendant is the first.
  return (
    hasUnknown ||
    control === undefined ||
    node === undefined ||
    control === node
  );
}

const isAllowedInCanvas = (element: State): boolean => {
  switch (element.name) {
    case "a":
    case "button":
      return true;
    case "img":
      return element.attributes.has("usemap");
    case "input":
      return [
        "checkbox",
        "radio",
        "submit",
        "image",
        "reset",
        "button",
      ].includes(inputType(element));
    case "select":
      return !isDropDown(element);
    default:
      return false;
  }
};

/**
 * Restrictions which elements put on all of their descendants.
 */
const DISALLOWED_DESCENDANTS: Record<string, Rule> = {
  a: any(interactive, elements("a")),
  address: any(outline, elements("address")),
  audio: elements("audio", "video"),
  button: interactive,
  canvas: (element) =>
    isInCategory(element, "interactive") && !isAllowedInCanvas(element),
  caption: elements("table"),
  dfn: elements("dfn"),
  dt: outline,
  footer: elements("header", "footer"),
  form: elements("form"),
  header: elements("header", "footer"),
  label: any(
    elements("label"),
    (element, label) =>
      isInCategory(element, "labelable") && !isLabeledControl(element, label),
  ),
  legend: (element, legend) =>
    legend.parent()?.name === "optgroup" && interactive(element, legend),
  meter: elements("meter"),
  noscript: elements("noscript"),
  option: (element, option) =>
    !option.attributes.has("label") &&
    !hasAncestor(option, ["datalist"]) &&
    any(interactive, elements("datalist", "object"))(element, option),
  progress: elements("progress"),
  th: outline,
  video: elements("audio", "video"),
};

const MAIN_ANCESTORS = ["html", "body", "div", "form"];

/** @see https://html.spec.whatwg.org/multipage/grouping-content.html#hierarchically-correct-main-element */
const disallowsMain = (ancestor: State): boolean =>
  !MAIN_ANCESTORS.includes(ancestor.name) &&
  !isCustomElementName(ancestor.name);

export function isDisallowedBy(element: State, ancestor: State): boolean {
  if (element.name === "main" && disallowsMain(ancestor)) {
    return true;
  }
  const rule = Object.prototype.hasOwnProperty.call(
    DISALLOWED_DESCENDANTS,
    ancestor.name,
  )
    ? DISALLOWED_DESCENDANTS[ancestor.name]
    : null;
  return rule !== null && rule(element, ancestor);
}
