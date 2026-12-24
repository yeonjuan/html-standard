import { describe, it, expect } from "vitest";
import { element } from "../element.js";
import { adapt, h } from "../../content-model/tests/tree.js";

describe("element", () => {
  describe("attributes", () => {
    it("should validate attribute value using error message constants", () => {
      // Create an input element with accept attribute
      const input = element("input", {
        attributes: {
          get: (key: string) => {
            if (key === "accept") {
              return "image/png, image/jpeg";
            }
            return null;
          },
        },
      });

      const acceptAttribute = input.attributes.get("accept");
      expect(acceptAttribute).not.toBeNull();

      // Validate with valid string value
      const validResult = acceptAttribute!.validateValue("image/png");
      expect(validResult.valid).toBe(true);
    });
  });

  it("looks up attributes case-insensitively", () => {
    const input = element("INPUT");
    expect(input.attributes.get("TITLE")).not.toBeNull();
    expect(input.attributes.has("TabIndex")).toBe(true);
    expect(
      input.attributes.get("DISABLED")!.validateValue("disabled").valid,
    ).toBe(true);
  });

  it("supports ancestors in options", () => {
    const footer = (...names: string[]) =>
      element("footer", {
        ancestors: () => names.map((name) => ({ name })),
      }).implicitRole();
    expect(footer("div", "body")).toBe("contentinfo");
    expect(footer("div", "ARTICLE", "body")).toBe("generic");
  });

  it("accepts a whole adapter", () => {
    const link = h("a[href=x]");
    const footer = h("footer", link);
    h("article", footer);
    expect(element(adapt(footer)).implicitRole()).toBe("generic");
    expect(element(adapt(link)).implicitRole()).toBe("link");
    expect(element(adapt(footer)).attributes.has("title")).toBe(true);
  });
});
