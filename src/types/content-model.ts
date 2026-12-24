import type { ChildAdapter, ElementAdapter } from "./element-adapter.js";

export interface ContentError<N> {
  /**
   * Index into `children()` of the offending child, or `null` if
   * the error is about missing content.
   */
  index: number | null;
  /** The offending child, or `null` if the error is about missing content. */
  child: ChildAdapter<N>;
  reason: string;
}

export interface ContextError<N> {
  /** The ancestor which disallows the element. */
  ancestor: ElementAdapter<N>;
  reason: string;
}

export interface ContentModelResult<E> {
  valid: boolean;
  errors: E[];
  /**
   * `true` if the element was not checked because this library has no content
   * model for it (unknown elements, SVG, MathML and `<template>`), or because
   * the adapter has no `children`.
   */
  unknown?: true;
}

export interface ContentSpec<N> {
  /**
   * Validates the child nodes of the element against its content model.
   * Only direct children are checked.
   */
  validate(): ContentModelResult<ContentError<N>>;

  /**
   * Validates the element against the restrictions its ancestors put on their
   * descendants (e.g. no interactive content inside `<button>`).
   */
  validateInContext(): ContentModelResult<ContextError<N>>;
}
