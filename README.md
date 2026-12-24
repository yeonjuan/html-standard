# html-standard

A TypeScript library for working with the HTML Living Standard specification.

> ⚠️ **Experimental**: This project may introduce breaking changes frequently.

## Installation

```bash
npm install html-standard
```

## Usage

### Get Implicit ARIA Roles

```typescript
import { element } from "html-standard";

// Basic elements
element("button").implicitRole(); // 'button'
element("nav").implicitRole(); // 'navigation'

// Attribute-dependent roles
element("a", {
  attributes: { get: (key) => (key === "href" ? "https://example.com" : null) },
}).implicitRole(); // 'link'

element("a").implicitRole(); // 'generic' (no href)

element("input", {
  attributes: { get: (key) => (key === "type" ? "checkbox" : null) },
}).implicitRole(); // 'checkbox'
```

### Validate Attributes

```typescript
import { element } from "html-standard";

const link = element("link");

// Validate 'rel' attribute
link.attributes.get("rel")?.validateValue("stylesheet"); // { valid: true, ... }
link.attributes.get("rel")?.validateValue("invalid-value"); // { valid: false, ... }
```

### Validate Content Models

```typescript
import { element } from "html-standard";

element("ul", {
  children: () => [{ name: "li" }, "\n", { name: "p" }],
}).content.validate();
// {
//   valid: false,
//   errors: [
//     { index: 2, child: { name: "p" }, reason: "<p> is not allowed in <ul>" },
//   ],
// }

element("a", {
  attributes: { get: (key) => (key === "href" ? "/" : null) },
  ancestors: () => [{ name: "span" }, { name: "button" }],
}).content.validateInContext();
// {
//   valid: false,
//   errors: [
//     {
//       ancestor: { name: "button" },
//       reason: "<a> is not allowed inside <button>",
//     },
//   ],
// }
```

To validate your own tree, write a function which turns a node into an adapter and pass the adapter alone.

```typescript
import { element, type ElementAdapter } from "html-standard";

const adapt = (node: Element): ElementAdapter<Element> => ({
  node,
  name: node.localName,
  attributes: { get: (key) => node.getAttribute(key) },
  children: () =>
    Array.from(node.childNodes, (child) => {
      if (child instanceof Element) return adapt(child);
      return child instanceof Text ? child.data : "";
    }),
  *ancestors() {
    for (let parent = node.parentElement; parent; parent = parent.parentElement)
      yield adapt(parent);
  },
});

element(adapt(ul)).content.validate();
```

- A child is an adapter, a string for text (empty for a comment), or `null` for content which is not known, such as a template expression.
- What is not known is not reported. Next to `null`, only children which are never allowed are errors, not their order or missing content. Unless `ancestors` ends with `<html>`, there may be further ancestors.
- `node` is your own node. Get it back from `error.child.node` and `error.ancestor.node`. It is also needed to check which control a `<label>` belongs to.
- `validate()` checks only the direct children, and `validateInContext()` checks one element against its ancestors. Call both for each element to validate a whole tree.
- The tree is expected to be what an HTML parser would produce. If your tree leaves out implied elements such as `<head>`, they are reported as missing.
- Unknown elements, SVG, MathML and the contents of `<template>` are not checked. The result has `unknown: true` for them, and also if there is no `children`.

## Features

- Implicit ARIA roles per [HTML-ARIA spec](https://www.w3.org/TR/html-aria/)
- Attribute validation based on HTML Standard
- Content model validation based on HTML Standard
- Case-insensitive element and attribute names
- TypeScript support

## License

MIT
