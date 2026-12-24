import type { Category } from "./categories.js";

/** A model which matches a single child. */
export type Leaf =
  | { type: "element"; name: string }
  | { type: "category"; category: Category }
  | { type: "text" }
  /** Whatever the parent of the element allows. */
  | { type: "transparent" };

export type Model =
  | Leaf
  | { type: "seq"; items: Model[] }
  | { type: "choice"; items: Model[] }
  | { type: "repeat"; item: Model; min: number; max: number };

export interface ContentModel {
  model: Model;
  /** Script-supporting elements may appear anywhere between the children. */
  intermixScripts?: boolean;
  /** Number of times an element may appear, for models without an order. */
  counts?: Record<string, { min: number; max: number }>;
}

export const text: Leaf = { type: "text" };
export const transparent: Leaf = { type: "transparent" };

export const el = (name: string): Leaf => ({ type: "element", name });
export const cat = (category: Category): Leaf => ({
  type: "category",
  category,
});
export const seq = (...items: Model[]): Model => ({ type: "seq", items });
export const choice = (...items: Model[]): Model => ({ type: "choice", items });
export const opt = (item: Model): Model => ({
  type: "repeat",
  item,
  min: 0,
  max: 1,
});
export const star = (item: Model): Model => ({
  type: "repeat",
  item,
  min: 0,
  max: Infinity,
});
export const plus = (item: Model): Model => ({
  type: "repeat",
  item,
  min: 1,
  max: Infinity,
});

export function leavesOf(model: Model): Leaf[] {
  switch (model.type) {
    case "seq":
    case "choice":
      return model.items.reduce<Leaf[]>(
        (leaves, item) => leaves.concat(leavesOf(item)),
        [],
      );
    case "repeat":
      return leavesOf(model.item);
    default:
      return [model];
  }
}
