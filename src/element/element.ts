import { ElementSpec } from "./element-spec.js";
import { ElementState } from "./element-state.js";
import type * as types from "../types/index.js";

/**
 * Creates a spec from an element name and the rest of the adapter.
 */
export function element<N = unknown>(
  name: string,
  options?: types.ElementOptions<N>,
): types.ElementSpec<N>;
/**
 * Creates a spec from an adapter.
 */
export function element<N = unknown>(
  adapter: types.ElementAdapter<N>,
): types.ElementSpec<N>;
export function element<N>(
  nameOrAdapter: string | types.ElementAdapter<N>,
  options: types.ElementOptions<N> = {},
): types.ElementSpec<N> {
  return new ElementSpec(
    typeof nameOrAdapter === "string"
      ? new ElementState(nameOrAdapter, options)
      : ElementState.from(nameOrAdapter),
  );
}
