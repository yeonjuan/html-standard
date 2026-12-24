import { describe, it, expect } from "vitest";
import { element } from "../../element/element.js";
import { elementSpecDefinitionMap } from "../../element/element-definitions.js";
import { isKnownElement } from "../content-models.js";
import { adapt, firstChild, h, type TestNode } from "./tree.js";

const validate = (node: TestNode) => element(adapt(node)).content.validate();
const reasons = (node: TestNode) =>
  validate(node).errors.map((error) => error.reason);

/** Validates the innermost first child instead of the root. */
const deepest = (node: TestNode): TestNode => {
  const [first] = node.children;
  return first && typeof first !== "string" ? deepest(first) : node;
};

describe("content.validate", () => {
  it.each<[string, TestNode]>([
    ["p > phrasing", h("p", "text", h("span"), h("a"))],
    ["ul > li, script", h("ul", h("li"), h("script"), h("li"))],
    ["whitespace in ul", h("ul", "\n  ", h("li"), "\n")],
    ["whitespace in br", h("br", " ")],
    ["comment in ul", h("ul", "")],
    ["custom element in p", h("p", h("my-element"))],
    ["empty dl", h("dl")],
    ["dl > groups", h("dl", h("dt"), h("dt"), h("dd"), h("dt"), h("dd"))],
    ["dl > div", h("dl", h("div"), h("script"), h("div"))],
    [
      "table in order",
      h(
        "table",
        h("caption"),
        h("colgroup"),
        h("thead"),
        h("tbody"),
        h("script"),
        h("tbody"),
        h("tfoot"),
      ),
    ],
    ["table > tr", h("table", h("tr"), h("tr"))],
    ["head", h("head", h("meta"), h("title"), h("base"))],
    ["html", h("html", h("head"), h("body"))],
    ["figcaption first", h("figure", h("figcaption"), h("img"))],
    ["figcaption last", h("figure", h("img"), h("figcaption"))],
    ["picture", h("picture", h("source"), h("img"))],
    ["ruby > rt", h("ruby", "x", h("rt"))],
    ["ruby > rp", h("ruby", "x", h("rp"), h("rt"), h("rp"))],
    ["hgroup", h("hgroup", h("p"), h("h1"), h("p"))],
    ["select", h("select", h("button"), h("option"), h("hr"))],
    ["link allowed in body", h("p", h("link[rel=stylesheet]"))],
    ["meta with itemprop", h("p", h("meta[itemprop=x]"))],
    ["area inside map", firstChild(h("map", h("p", h("area"))))],
    ["video without src", h("video", h("source"), h("track"), h("p"))],
  ])("accepts %s", (_, node) => {
    expect(validate(node)).toEqual({ valid: true, errors: [] });
  });

  it.each<[TestNode, string[]]>([
    [h("p", h("div")), ["<div> is not allowed in <p>"]],
    [h("ul", "text"), ["Text is not allowed in <ul>"]],
    [h("br", h("b")), ["<b> is not allowed in <br>"]],
    [h("div", h("li")), ["<li> is not allowed in <div>"]],
    [h("p", h("link[rel=icon]")), ["<link> is not allowed in <p>"]],
    [
      firstChild(h("html", h("p", h("area")))),
      ["<area> is not allowed in <p>"],
    ],
    [h("dl", h("dt")), ["<dl> is missing <dd>"]],
    [
      h("details", "x"),
      ["Text is not allowed at this position in <details>, expected <summary>"],
    ],
    [h("details"), ["<details> is missing <summary>"]],
    [h("title"), ["<title> is missing text"]],
    [h("picture"), ["<picture> is missing <img>"]],
    [h("head"), ["<head> is missing <title>"]],
    [
      h("head", h("title"), h("title")),
      ["<head> must not have more than 1 <title>"],
    ],
    [
      h("html", h("head"), h("body"), h("body")),
      ["<body> is not allowed at this position in <html>"],
    ],
    [
      h("picture", h("img"), h("source")),
      ["<source> is not allowed at this position in <picture>"],
    ],
    [
      firstChild(h("div", h("video[src=x]", h("source")))),
      ["<source> is not allowed in <video>"],
    ],
    [
      h("select[multiple]", h("button")),
      ["<button> is not allowed in <select>"],
    ],
    [h("option[label=x][value=y]", "x"), ["Text is not allowed in <option>"]],
  ])("rejects %#", (node, expected) => {
    expect(reasons(node)).toEqual(expected);
  });

  it("reports every disallowed child with its index and adapter", () => {
    const ul = h("ul", "\n", h("p"), h("li"), "text");
    expect(validate(ul).errors).toEqual([
      {
        index: 1,
        child: expect.objectContaining({ node: ul.children[1] }),
        reason: expect.any(String),
      },
      { index: 3, child: "text", reason: expect.any(String) },
    ]);
  });

  it("reports the table child which is out of order", () => {
    const table = h("table", h("tbody"), h("caption"));
    expect(validate(table).errors).toMatchObject([{ index: 1 }]);
  });

  it("reports missing content without a child", () => {
    expect(validate(h("picture")).errors).toMatchObject([
      { index: null, child: null },
    ]);
  });

  describe("transparent", () => {
    it.each<[string, TestNode, boolean]>([
      ["div > a > div", h("div", h("a", h("div"))), true],
      ["p > a > div", h("p", h("a", h("div"))), false],
      ["p > ins > a > div", h("p", h("ins", h("a", h("div")))), false],
      ["p > video > div", h("p", h("video", h("div"))), false],
      ["p > my-element > div", h("p", h("my-element", h("div"))), false],
      ["template > a > div", h("template", h("a", h("div"))), true],
      ["a > div without a parent", h("a", h("div")), true],
    ])("%s", (_, root, valid) => {
      expect(validate(deepest(root).parent!).valid).toBe(valid);
    });
  });

  it("depends on the context for div", () => {
    expect(validate(firstChild(h("dl", h("div", h("p"))))).valid).toBe(false);
    expect(validate(firstChild(h("select", h("div", h("option"))))).valid).toBe(
      true,
    );
    expect(validate(firstChild(h("body", h("div", h("option"))))).valid).toBe(
      false,
    );
  });

  it("depends on the context for noscript", () => {
    const inHead = firstChild(h("head", h("noscript", h("p"))));
    const inBody = firstChild(h("body", h("noscript", h("p"))));
    expect(validate(inHead).valid).toBe(false);
    expect(validate(inBody).valid).toBe(true);
  });

  describe("unknown content", () => {
    it.each<[string, TestNode]>([
      ["missing content", h("details", null)],
      ["required count", h("head", null)],
      ["order", h("table", h("tbody"), null, h("caption"))],
      ["alternatives", h("head", null, h("title"), h("title"))],
      ["div which may be in dl", h("div", h("dt"), h("dd"))],
      ["div which may be in select", h("div", h("div", h("option")))],
      ["area which may be in map", h("p", h("area"))],
    ])("hides errors about %s", (_, node) => {
      expect(validate(node)).toEqual({ valid: true, errors: [] });
    });

    it.each<[TestNode, string[]]>([
      [h("ul", null, h("div")), ["<div> is not allowed in <ul>"]],
      [h("table", null, "text"), ["Text is not allowed in <table>"]],
      [h("div", h("li")), ["<li> is not allowed in <div>"]],
      [
        firstChild(h("div", h("div", h("dt")))),
        ["<dt> is not allowed in <div>"],
      ],
    ])(
      "does not hide children which are never allowed %#",
      (node, expected) => {
        expect(reasons(node)).toEqual(expected);
      },
    );

    it("hides which control of a label is the first", () => {
      const label = h("label", null, h("input"), h("select"));
      for (const child of label.children.slice(1)) {
        const { content } = element(adapt(child as TestNode));
        expect(content.validateInContext().valid).toBe(true);
      }
    });
  });

  it("does not check unknown elements", () => {
    const unknown = { valid: true, errors: [], unknown: true };
    expect(validate(h("foo", h("li")))).toEqual(unknown);
    expect(validate(h("template", h("li")))).toEqual(unknown);
    expect(validate(firstChild(h("svg", h("title"))))).toEqual(unknown);
    expect(validate(h("constructor"))).toEqual(unknown);
    expect(validate(h("ul", h("foo")))).toEqual({ valid: true, errors: [] });
  });

  it("knows every element which has an attribute definition", () => {
    const names = Object.keys(elementSpecDefinitionMap);
    expect(names.filter((name) => !isKnownElement(name))).toEqual([]);
  });

  it("stays fast for long ambiguous content", () => {
    const children = Array.from({ length: 3000 }, () => h("dt"));
    expect(validate(h("dl", ...children)).valid).toBe(false);
  });
});

describe("content.validateInContext", () => {
  const check = (root: TestNode) =>
    element(adapt(deepest(root))).content.validateInContext();

  it.each<[string, TestNode]>([
    ["button > span > a[href]", h("button", h("span", h("a[href=x]")))],
    ["button > span[tabindex]", h("button", h("span[tabindex=0]"))],
    ["a > a", h("a", h("a"))],
    ["form > div > form", h("form", h("div", h("form")))],
    ["header > footer", h("header", h("footer"))],
    ["address > h1", h("address", h("h1"))],
    ["th > section", h("th", h("section"))],
    ["caption > table", h("caption", h("table"))],
    ["label > label", h("label", h("label"))],
    ["label[for] > input", h("label[for=x]", h("input"))],
    ["article > main", h("article", h("main"))],
    ["video > audio", h("video", h("audio"))],
    ["canvas > textarea", h("canvas", h("textarea"))],
    ["option > object", h("option", h("object"))],
  ])("rejects %s", (_, root) => {
    expect(check(root).errors).toMatchObject([{ ancestor: { node: root } }]);
  });

  it.each<[string, TestNode]>([
    ["button > a without href", h("button", h("a"))],
    ["a > input[type=hidden]", h("a", h("input[type=hidden]"))],
    ["label > input", h("label", h("input"))],
    ["label[for] > input[id]", h("label[for=x]", h("input[id=x]"))],
    ["body > div > main", h("body", h("div", h("main")))],
    ["canvas > button", h("canvas", h("button"))],
    ["a > template > a", h("a", h("template", h("a")))],
  ])("accepts %s", (_, root) => {
    expect(check(root)).toEqual({ valid: true, errors: [] });
  });

  it("allows only the first labelable descendant in a label", () => {
    const label = h("label", h("span", h("input")), h("select"));
    const context = (node: TestNode) =>
      element(adapt(node)).content.validateInContext().valid;
    expect(context(firstChild(firstChild(label)))).toBe(true);
    expect(context(label.children[1] as TestNode)).toBe(false);
  });

  it("does not guess the labeled control without nodes", () => {
    const input = element("input", { ancestors: () => [label] });
    const label = {
      name: "label",
      children: () => [{ name: "input" }],
    };
    expect(input.content.validateInContext().valid).toBe(true);
  });
});

describe("element(name, options)", () => {
  it("validates the children in the options", () => {
    const ul = element("ul", {
      children: () => [{ name: "li" }, "\n", { name: "p" }, "text"],
    });
    expect(ul.content.validate().errors).toEqual([
      { index: 2, child: { name: "p" }, reason: "<p> is not allowed in <ul>" },
      { index: 3, child: "text", reason: "Text is not allowed in <ul>" },
    ]);
  });

  it("gives the children their parent", () => {
    const map = element("map", { children: () => [{ name: "area" }] });
    expect(map.content.validate().valid).toBe(true);
  });

  it("does not report missing content without children", () => {
    expect(element("details").content.validate()).toEqual({
      valid: true,
      errors: [],
      unknown: true,
    });
  });
});
