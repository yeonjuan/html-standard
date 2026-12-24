import { ElementState } from "../element/element-state.js";
import type * as types from "../types/index.js";
import type { ElementAdapter } from "../types/index.js";
import { isInCategory } from "./categories.js";
import { getContentModel, isKnownElement } from "./content-models.js";
import { isDisallowedBy } from "./context-rules.js";
import { match } from "./matcher.js";
import { leavesOf, cat, type ContentModel, type Leaf } from "./model.js";

interface Token<N> {
  index: number;
  child: ElementAdapter<N> | string;
  /** `null` for text. */
  element: ElementState<N> | null;
}

const NON_WHITESPACE = /[^\t\n\f\r ]/;
const scripts = cat("script-supporting");

/** Elements inside SVG or MathML whose children are HTML again. */
const INTEGRATION_POINTS = new Set([
  "foreignobject",
  "desc",
  "annotation-xml",
  "mi",
  "mo",
  "mn",
  "ms",
  "mtext",
]);

function isForeign(element: ElementState<any>): boolean {
  for (const { name } of element.ancestors()) {
    if (name === "svg" || name === "math") {
      return true;
    }
    if (INTEGRATION_POINTS.has(name)) {
      return false;
    }
  }
  return false;
}

const allowedLeaves = ({ model, intermixScripts }: ContentModel): Leaf[] =>
  intermixScripts ? [...leavesOf(model), scripts] : leavesOf(model);

function matchesLeaf<N>(
  leaf: Leaf,
  token: Token<N>,
  parent: ElementState<N>,
): boolean {
  switch (leaf.type) {
    case "text":
      return token.element === null;
    case "element":
      return token.element?.name === leaf.name;
    case "category":
      return token.element === null
        ? leaf.category === "flow" || leaf.category === "phrasing"
        : isInCategory(token.element, leaf.category);
    case "transparent": {
      const grandparent = parent.parent();
      const content = grandparent && getContentModel(grandparent);
      // Without a known parent there is nothing to check against.
      if (!grandparent || !content || isForeign(grandparent)) {
        return true;
      }
      return allowedLeaves(content).some((item) =>
        matchesLeaf(item, token, grandparent),
      );
    }
  }
}

const describeToken = <N>(token: Token<N>): string =>
  token.element ? `<${token.element.name}>` : "Text";

function describeLeaf(leaf: Leaf): string {
  switch (leaf.type) {
    case "text":
      return "text";
    case "element":
      return `<${leaf.name}>`;
    case "category":
      return `${leaf.category} content`;
    case "transparent":
      return "content allowed by the parent";
  }
}

const describeExpected = (leaves: Leaf[]): string =>
  [...new Set(leaves.map(describeLeaf))].join(" or ");

export class ContentSpec<N> implements types.ContentSpec<N> {
  constructor(private state: ElementState<N>) {}

  validate = (): types.ContentModelResult<types.ContentError<N>> => {
    const content = getContentModel(this.state);
    const children = this.state.options.children?.();
    if (!content || !children || isForeign(this.state)) {
      return { valid: true, errors: [], unknown: true };
    }

    const errors: types.ContentError<N>[] = [];
    const report = (token: Token<N> | null, reason: string) =>
      errors.push({
        index: token?.index ?? null,
        child: token?.child ?? null,
        reason,
      });
    const parentName = `<${this.state.name}>`;
    const matches = (leaf: Leaf, token: Token<N>) =>
      matchesLeaf(leaf, token, this.state);

    // Report the children which are not allowed at any position first, so that
    // they do not hide problems with the order of the others.
    const leaves = allowedLeaves(content);
    const tokens = this.tokenize(children).filter((token) => {
      if (leaves.some((leaf) => matches(leaf, token))) {
        return true;
      }
      report(token, `${describeToken(token)} is not allowed in ${parentName}`);
      return false;
    });

    const ordered = content.intermixScripts
      ? tokens.filter((token) => !matches(scripts, token))
      : tokens;
    const result = match(content.model, ordered, matches);
    if (!result.matched) {
      const token = ordered[result.position];
      const expected = describeExpected(result.expected);
      if (token) {
        report(
          token,
          `${describeToken(token)} is not allowed at this position in ${parentName}` +
            (expected && `, expected ${expected}`),
        );
      } else {
        report(null, `${parentName} is missing ${expected}`);
      }
    }

    const counts = content.counts ?? {};
    for (const name of Object.keys(counts)) {
      const { min, max } = counts[name];
      const found = tokens.filter((token) => token.element?.name === name);
      if (found.length < min) {
        report(null, `${parentName} is missing <${name}>`);
      }
      for (const token of found.slice(max)) {
        report(token, `${parentName} must not have more than ${max} <${name}>`);
      }
    }

    return { valid: errors.length === 0, errors };
  };

  validateInContext = (): types.ContentModelResult<types.ContextError<N>> => {
    if (!isKnownElement(this.state.name) || isForeign(this.state)) {
      return { valid: true, errors: [], unknown: true };
    }

    const errors: types.ContextError<N>[] = [];
    for (const ancestor of this.state.ancestors()) {
      // The contents of a template belong to another document.
      if (ancestor.name === "template") {
        break;
      }
      if (isDisallowedBy(this.state, ancestor) && !isForeign(ancestor)) {
        errors.push({
          // Ancestors are always created from a whole adapter.
          ancestor: ancestor.options as ElementAdapter<N>,
          reason: `<${this.state.name}> is not allowed inside <${ancestor.name}>`,
        });
      }
    }
    return { valid: errors.length === 0, errors };
  };

  /**
   * Leaves out ignored nodes, inter-element whitespace and unknown elements.
   */
  private tokenize(children: Iterable<types.ChildAdapter<N>>): Token<N>[] {
    const tokens: Token<N>[] = [];
    let index = -1;
    for (const child of children) {
      index++;
      if (typeof child === "string") {
        if (NON_WHITESPACE.test(child)) {
          tokens.push({ index, child, element: null });
        }
      } else if (child) {
        const element = ElementState.from(child, this.state);
        if (isKnownElement(element.name)) {
          tokens.push({ index, child, element });
        }
      }
    }
    return tokens;
  }
}
