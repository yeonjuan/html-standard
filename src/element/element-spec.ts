import { IMPLICIT_ROLE } from "../accessibility/implicit-role.js";
import { AttributeSpecMap } from "../attribute/attribute-spec-map.js";
import { ContentSpec } from "../content-model/content-spec.js";
import type { ElementState } from "./element-state.js";
import * as types from "../types/index.js";

export class ElementSpec<N> implements types.ElementSpec<N> {
  constructor(private state: ElementState<N>) {}

  implicitRole = () => {
    const role = IMPLICIT_ROLE[this.state.name];
    if (role) {
      return role(this.state);
    }
    return null;
  };

  get attributes() {
    return new AttributeSpecMap(this.state);
  }

  get content() {
    return new ContentSpec(this.state);
  }
}
