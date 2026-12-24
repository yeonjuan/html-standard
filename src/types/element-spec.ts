import type { AttributeSpecMap } from "./attribute-spec-map.js";
import type { ContentSpec } from "./content-model.js";

export interface ElementSpec<N = unknown> {
  implicitRole: () => string | null;
  attributes: AttributeSpecMap;
  content: ContentSpec<N>;
}
