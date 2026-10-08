/**
 * Keep only `<mark>` highlight tags from server snippets; everything else
 * (elements and all attributes) is stripped or unwrapped. Snippets come
 * from our own `ts_headline`, but defense in depth: this is rendered with
 * `dangerouslySetInnerHTML`.
 */
export function sanitizeSnippet(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
  const elements: Element[] = [];
  let node = walker.nextNode();
  while (node) {
    elements.push(node as Element);
    node = walker.nextNode();
  }
  for (const element of elements) {
    if (element.tagName.toLowerCase() !== "mark") {
      element.replaceWith(...Array.from(element.childNodes));
    } else {
      for (const attribute of Array.from(element.attributes)) {
        element.removeAttribute(attribute.name);
      }
    }
  }
  return doc.body.innerHTML;
}
