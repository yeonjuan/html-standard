import { AttributeSpec } from "./attribute-spec.js";
import type { AnyAttribute } from "./validators/any-attribute.js";
import { globalAttributes } from "./global-attributes.js";
import { elementSpecDefinitionMap } from "../element/element-definitions.js";
import * as types from "../types/index.js";

export class AttributeSpecMap implements types.AttributeSpecMap {
  constructor(private state: { name: string }) {}

  private getSpecDefinition(): types.ElementSpecDefinition | null {
    const spec = elementSpecDefinitionMap[this.state.name];
    return spec ?? null;
  }

  get = (name: string): types.AttributeSpec | null => {
    const key = name.toLowerCase();
    const def = this.getSpecDefinition();
    if (!def) {
      return null;
    }
    let spec: AnyAttribute | null = null;
    if (def.globalAttributes) {
      spec = globalAttributes.get(key) ?? null;
      if (spec) {
        return new AttributeSpec(key, spec);
      }
    }
    spec = def?.attributes.find(([k]) => key === k)?.[1] ?? null;
    if (spec) {
      return new AttributeSpec(key, spec);
    }
    return null;
  };
  has = (name: string): boolean => {
    const key = name.toLowerCase();
    const def = this.getSpecDefinition();
    if (def?.globalAttributes) {
      const has = globalAttributes.has(key);
      if (has) {
        return true;
      }
    }
    const found = def?.attributes.find(([k]) => key === k);
    return !!found;
  };
}
