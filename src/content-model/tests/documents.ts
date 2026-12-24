import { h, type TestNode } from "./tree.js";

/**
 * The body content of whole documents, with every error expected in them.
 * The expectations are derived from the HTML Standard.
 */
export const documents: [string, TestNode, string[]][] = [
  [
    "article page",
    h(
      "div",
      h("header", h("nav", h("ul", h("li", h("a[href=x]", "Home"))))),
      "\n",
      null,
      h(
        "main",
        h(
          "article",
          h("hgroup", h("p", "Kicker"), h("h1", "Title"), h("p", "Sub")),
          h("a[href=x]", h("figure", h("img"), h("figcaption", h("p", "x")))),
          h("details", h("summary", h("h2", "More")), "text", h("p")),
        ),
      ),
      h("footer", h("address", h("a[href=x]", "Mail"))),
    ),
    [],
  ],
  [
    "independent errors at several depths",
    h(
      "section",
      h("ul", h("li", h("p", h("div", "x"))), "text", h("div", h("li"))),
      h("header", h("div", h("footer", h("h2", h("p"))))),
    ),
    [
      "Text is not allowed in <ul>",
      "<div> is not allowed in <ul>",
      "<div> is not allowed in <p>",
      "<li> is not allowed in <div>",
      "<footer> is not allowed inside <header>",
      "<p> is not allowed in <h2>",
    ],
  ],
  [
    "transparent chain ending in flow content",
    h("td-wrapper", h("ins", h("a[href=x]", h("object", h("map", h("div")))))),
    [],
  ],
  [
    "transparent chain ending in phrasing content",
    h("p", h("ins", h("a[href=x]", h("object", h("canvas", h("div")))))),
    ["<div> is not allowed in <canvas>"],
  ],
  [
    "transparent content is resolved again below a flow element",
    h("a[href=x]", h("span", h("del", h("section", h("ins", h("p")))))),
    ["<section> is not allowed in <del>"],
  ],
  [
    "nested tables with every part",
    h(
      "table",
      h("caption", h("p", "x")),
      h("colgroup[span=2]"),
      h("colgroup", h("col"), h("template"), h("col")),
      h("thead", h("tr", h("th", h("a[href=x]", "x")), h("script"))),
      h("script"),
      h(
        "tbody",
        h("tr", h("td", h("table", h("tr", h("td", h("ul", h("li"))))))),
      ),
      h("tbody", h("tr", h("td"))),
      h("tfoot", h("tr", h("td"))),
    ),
    [],
  ],
  [
    "table with mistakes in every part",
    h(
      "table",
      h("caption", h("div", h("table", h("tr", h("td"))))),
      h("colgroup[span=2]", h("col")),
      h("thead", h("tr", h("th", h("div", h("h2"))), h("p"))),
      h("tbody", h("td")),
      h("tr", h("td")),
    ),
    [
      "<tr> is not allowed at this position in <table>, expected <tbody> or <tfoot>",
      "<table> is not allowed inside <caption>",
      "<col> is not allowed in <colgroup>",
      "<p> is not allowed in <tr>",
      "<h2> is not allowed inside <th>",
      "<td> is not allowed in <tbody>",
    ],
  ],
  [
    "description list with grouping divs",
    h(
      "dl",
      h(
        "div",
        h("dt"),
        h("dt"),
        h("script"),
        h("dd", h("dl", h("dt"), h("dd"))),
      ),
      h("template"),
      h("div", h("dt"), h("dd"), h("dd")),
    ),
    [],
  ],
  [
    "description list mixing groups and divs",
    h("dl", h("div", h("dt")), h("dt"), h("dd", h("div", h("p")))),
    [
      "<dt> is not allowed at this position in <dl>, expected <div>",
      "<div> is missing <dt> or <dd>",
    ],
  ],
  [
    "customizable select",
    h(
      "select",
      h("button", h("selectedcontent")),
      h(
        "div",
        h(
          "optgroup",
          h("legend", h("b", "x")),
          h("div", h("option", h("div", h("img"), h("span", "x")))),
        ),
        h("hr"),
      ),
      h("option[label=x]", "x"),
    ),
    [],
  ],
  [
    "select with content of other elements",
    h(
      "select",
      h("div", h("p"), h("option", h("div", h("a[href=x]", "x"), h("p")))),
      h("optgroup", h("option"), h("legend")),
      h("option[label=x][value=x]", "x"),
    ),
    [
      "<p> is not allowed in <div>",
      "<p> is not allowed in <div>",
      "<a> is not allowed inside <option>",
      "<legend> is not allowed at this position in <optgroup>, expected <option> or script-supporting content or <noscript> or <div>",
      "Text is not allowed in <option>",
    ],
  ],
  [
    "one error for each ancestor which disallows the element",
    h(
      "a[href=x]",
      h("button", h("label", h("input"), h("span", h("textarea")))),
    ),
    [
      "<button> is not allowed inside <a>",
      "<label> is not allowed inside <button>",
      "<label> is not allowed inside <a>",
      "<input> is not allowed inside <button>",
      "<input> is not allowed inside <a>",
      "<textarea> is not allowed inside <label>",
      "<textarea> is not allowed inside <button>",
      "<textarea> is not allowed inside <a>",
    ],
  ],
  [
    "form with labels",
    h(
      "form",
      h(
        "fieldset",
        h("legend", h("h2", h("label[for=b]", "x"))),
        h("label", h("input[type=hidden]"), h("b", h("input"))),
        h("label[for=a]", h("input[id=a]"), h("output")),
        h("input[id=b]"),
        h("datalist", h("option", "x"), h("script")),
      ),
      h("div", h("legend")),
    ),
    [
      "<legend> is not allowed in <div>",
      "<output> is not allowed inside <label>",
    ],
  ],
  [
    "media with fallback",
    h(
      "div",
      h(
        "video",
        h("source"),
        h("source"),
        h("track"),
        h("p", h("a[href=x]", h("picture", h("source"), h("img")))),
      ),
      h("audio[src=x]", h("track"), h("div")),
    ),
    [],
  ],
  [
    "media with children out of order",
    h(
      "p",
      h("video", h("track"), h("source"), h("span", h("audio"))),
      h("picture", h("source"), h("script"), h("img"), h("img")),
    ),
    [
      "<source> is not allowed at this position in <video>, expected <track> or content allowed by the parent",
      "<audio> is not allowed inside <video>",
      "<img> is not allowed at this position in <picture>",
    ],
  ],
  [
    "ruby with several bases",
    h(
      "ruby",
      "漢",
      h("rp", "("),
      h("rt", "kan"),
      h("rp", ")"),
      h("b", "字"),
      h("rt", "ji"),
      h("rt", "x"),
    ),
    [],
  ],
  [
    "ruby with an unclosed parenthesis",
    h("ruby", "x", h("rp", "("), h("rt")),
    ["<ruby> is missing <rp>"],
  ],
  [
    "template contents are separate from the document",
    h("button", h("template", h("tr", h("td", h("a[href=x]", h("div")))))),
    [],
  ],
  [
    "SVG and MathML with embedded HTML",
    h(
      "p",
      h(
        "svg",
        h("title", h("p")),
        h("a[href=x]", h("foreignObject", h("div", h("a[href=x]"), h("li")))),
      ),
      h("math", h("mtext", h("span", h("div")))),
    ),
    ["<li> is not allowed in <div>", "<div> is not allowed in <span>"],
  ],
  [
    "custom elements between the elements which are checked",
    h(
      "ul",
      h("li", h("x-a", h("x-b", h("p", h("x-c", h("div")))))),
      h("x-item", h("li")),
    ),
    ["<x-item> is not allowed in <ul>", "<div> is not allowed in <x-c>"],
  ],
];
