import { describe, it, expect } from "vitest";
import { element } from "../../element/element.js";
import { documents } from "./documents.js";
import { adapt, h, type TestNode } from "./tree.js";

/** Validates all of the elements in tree order. */
function validateTree(node: TestNode): string[] {
  const { content } = element(adapt(node));
  const errors = [
    ...content.validateInContext().errors,
    ...content.validate().errors,
  ].map((error) => error.reason);
  for (const child of node.children) {
    if (child && typeof child !== "string") {
      errors.push(...validateTree(child));
    }
  }
  return errors;
}

const inDocument = (content: TestNode) =>
  h("html", h("head", h("title", "x")), h("body", content));

describe("whole documents", () => {
  it.each(documents)("%s", (_, content, expected) => {
    expect(validateTree(inDocument(content)).sort()).toEqual(
      [...expected].sort(),
    );
  });
});
