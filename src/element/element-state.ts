import type { ElementAdapter, ElementOptions } from "../types/index.js";
import { AttributesState } from "../attribute/attributes-state.js";

export class ElementState<N = unknown> {
  public readonly name: string;

  /**
   * @param knownParent - Overrides the ancestors in the options
   */
  constructor(
    name: string,
    public readonly options: ElementOptions<N>,
    private knownParent?: ElementState<N>,
  ) {
    this.name = name.toLowerCase();
  }

  static from<N>(
    adapter: ElementAdapter<N>,
    parent?: ElementState<N>,
  ): ElementState<N> {
    return new ElementState(adapter.name, adapter, parent);
  }

  get attributes(): AttributesState {
    return new AttributesState({
      get: (key) => this.options.attributes?.get(key.toLowerCase()) ?? null,
    });
  }

  parent(): ElementState<N> | null {
    if (this.knownParent) {
      return this.knownParent;
    }
    return (
      [...(this.options.ancestors?.() ?? [])].reduceRight<
        ElementState<N> | undefined
      >((parent, adapter) => ElementState.from(adapter, parent), undefined) ??
      null
    );
  }

  /**
   * Iterates over the ancestors, starting with the parent.
   */
  *ancestors(): Iterable<ElementState<N>> {
    for (let state = this.parent(); state; state = state.parent()) {
      yield state;
    }
  }
}
