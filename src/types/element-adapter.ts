import type { AttributesOptions } from "./attributes-options.js";

/**
 * Describes an element. Everything except the name is optional, and what is
 * left out is not checked.
 *
 * `N` is the type of the host's own nodes (DOM, parse5, an ESTree-like AST, ...).
 */
export interface ElementAdapter<N = unknown> {
  /** The element name. */
  name: string;

  /**
   * The host node the adapter was created from. It is not read, only compared
   * by identity to tell whether two adapters describe the same element.
   */
  node?: N;

  /** Attributes accessor of the element. */
  attributes?: AttributesOptions;

  /**
   * Returns the ancestor elements, with the first one being the direct parent.
   * Unless they end with `<html>`, there may be further ancestors which are not
   * known, and only what is wrong regardless of them is reported.
   */
  ancestors?: () => Iterable<ElementAdapter<N>>;

  /**
   * Returns the child nodes in tree order. Their `ancestors` may be left out.
   */
  children?: () => Iterable<ChildAdapter<N>>;
}

/**
 * An element, the data of a text node, or `null` for content which is not known,
 * such as a template expression. Use an empty string for a comment.
 *
 * As `null` stands for any number of nodes, neither the order of the other
 * children nor missing content is reported next to it.
 */
export type ChildAdapter<N = unknown> = ElementAdapter<N> | string | null;

/** An adapter without the name, for `element(name, options)`. */
export type ElementOptions<N = unknown> = Omit<ElementAdapter<N>, "name">;
