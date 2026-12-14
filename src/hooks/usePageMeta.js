import { useEffect } from "react";

const BASE_TITLE = "ISKCON Bhusawal — Sri Sri Radha Murlidhar Mandir";
export const pageTitle = (title, fullTitle = false) => (fullTitle ? title : title ? `${title} | ${BASE_TITLE}` : BASE_TITLE);

function setMeta(property, content, isOg = false) {
  const attr = isOg ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${property}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, property);
    document.head.appendChild(el);
  }
  const previous = el.content;
  el.content = content;
  return () => (el.content = previous);
}

export function usePageMeta({ title, fullTitle: isFull = false, description, image, imageAlt, url }) {
  useEffect(() => {
    const fullTitle = pageTitle(title, isFull);
    document.title = fullTitle;

    if (description) {
      setMeta("description", description);
      setMeta("og:title", fullTitle, true);
      setMeta("og:description", description, true);
      setMeta("twitter:title", fullTitle);
      setMeta("twitter:description", description);
    }
    // Page-specific share image and URL are put back when leaving the page.
    const restore = [
      image && setMeta("og:image", image, true),
      image && setMeta("twitter:image", image),
      imageAlt && setMeta("og:image:alt", imageAlt, true),
      url && setMeta("og:url", url, true),
    ].filter(Boolean);
    return () => restore.forEach((fn) => fn());
  }, [title, isFull, description, image, imageAlt, url]);
}
