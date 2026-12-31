function getExt(mimeType) {
  const mime = mimeType.trim().toLowerCase();
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("svg")) return "svg";
  return "jpg";
}

export async function prepareChapter(article, pageUrl) {
  const doc = new DOMParser().parseFromString(article.content, "text/html");
  const images = [];
  let imgIdx = 0;

  // Process all images in the article content and prepare them for inclusion in the EPUB
  for (const img of doc.querySelectorAll("img")) {
    const rawSrc = img.getAttribute("src");
    if (!rawSrc) {
      img.remove();
      continue;
    }

    try {
      const absUrl = new URL(rawSrc, pageUrl).href;
      const res = await fetch(absUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const mimeType =
        res.headers.get("content-type")?.split(";")[0] || "image/jpeg";

      const ext = getExt(mimeType);
      const filename = `images-${imgIdx}.${ext}`;
      const data = await res.arrayBuffer();

      images.push({ id: `img-${imgIdx}`, href: filename, mimeType, data });
      imgIdx++;

      // Rewrite to local EPUB path and drop attributes that break e-readers
      img.setAttribute("src", filename);
      img.removeAttribute("srcset");
      img.removeAttribute("loading");
    } catch {
      // Remove broken/blocked images so the EPUB stays valid
      img.remove();
    }
  }

  // Serialize body children as valid XHTML
  const serializer = new XMLSerializer();
  const bodyXhtml = Array.from(doc.body.childNodes)
    .map((node) => serializer.serializeToString(node))
    .join("\n");

  return {
    title: article.title || "Untitled",
    author: article.byline || "Unknown",
    bodyXhtml,
    images,
    pageUrl,
  };
}
