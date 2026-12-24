import type { ChildAdapter, ElementAdapter } from "../../types/index.js";

export interface TestNode {
  name: string;
  attributes: Record<string, string>;
  /** `null` is unknown content. */
  children: (TestNode | string | null)[];
  parent: TestNode | null;
}

/** `h("a[href=x]", h("b"), "text")` */
export function h(
  selector: string,
  ...children: TestNode["children"]
): TestNode {
  const attributes: Record<string, string> = {};
  const name = selector.replace(
    /\[([^=\]]+)=?([^\]]*)\]/g,
    (_, key: string, value: string) => {
      attributes[key] = value;
      return "";
    },
  );
  const node: TestNode = { name, attributes, children, parent: null };
  for (const child of children) {
    if (child && typeof child !== "string") {
      child.parent = node;
    }
  }
  return node;
}

/** Creates new adapters on every access, as wrappers of a host tree would. */
export function adapt(node: TestNode): ElementAdapter<TestNode> {
  return {
    node,
    name: node.name,
    attributes: { get: (key) => node.attributes[key] ?? null },
    children: () =>
      node.children.map((child): ChildAdapter<TestNode> =>
        child && typeof child !== "string" ? adapt(child) : child,
      ),
    *ancestors() {
      for (let parent = node.parent; parent; parent = parent.parent) {
        yield adapt(parent);
      }
    },
  };
}

export const firstChild = (node: TestNode): TestNode =>
  node.children[0] as TestNode;
