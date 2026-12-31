const JSZip = require("jszip");

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

export async function buildEpub({ title, author, chapters, language = "en" }) {
  const zip = new JSZip();
  const bookId = `urn:uuid:${crypto.randomUUID()}`;
  const allImages = chapters.flatMap((c) => c.images);

  // 1. mimetype MUST be first and uncompressed
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });

  // 2. META-INF/container.xml
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
    <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
      <rootfiles>
        <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
      </rootfiles>
    </container>`,
  );

  // 3. Basic CSS
  zip.file(
    "OEBPS/style.css",
    `body { font-family: Georgia, serif; line-height: 1.6; margin: 1em; }
    img { max-width: 100%; height: auto; }
    pre, code { white-space: pre-wrap; }`,
  );

  // 4. Chapters (XHTML)
  chapters.forEach((ch, i) => {
    const file = `chapter-${i + 1}.xhtml`;
    zip.file(
      `OEBPS/${file}`,
      `<?xml version="1.0" encoding="UTF-8"?>
      <!DOCTYPE html>
      <html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${escapeXml(language)}">
        <head>
          <title>${escapeXml(ch.title)}</title>
          <link rel="stylesheet" type="text/css" href="style.css"/>
        </head>
        <body>
          <h1>${escapeXml(ch.title)}</h1>
          <hr/>
          <h3>${escapeXml(ch.author || "")}</h3>
          ${ch.bodyXhtml}
          <hr/>
          <p>${escapeXml(ch.pageUrl || "")}</p>
        </body>
      </html>`,
    );
  });

  // 5. Images
  for (const img of allImages) {
    zip.file(`OEBPS/${img.href}`, img.data);
  }

  // 6. Table of Contents (nav.xhtml)
  const navItems = chapters
    .map(
      (ch, i) =>
        `<li><a href="chapter-${i + 1}.xhtml">${escapeXml(ch.title)}</a></li>`,
    )
    .join("\n");

  zip.file(
    "OEBPS/nav.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
    <!DOCTYPE html>
    <html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
    <head><title>Table of Contents</title></head>
    <body>
      <nav epub:type="toc" id="toc">
        <h1>Contents</h1>
        <ol>
          ${navItems}
        </ol>
      </nav>
    </body>
    </html>`,
  );

  // 7. Package document (content.opf)
  const chapterManifest = chapters
    .map(
      (_, i) =>
        `<item id="ch-${i + 1}" href="chapter-${i + 1}.xhtml" media-type="application/xhtml+xml"/>`,
    )
    .join("\n");

  const imageManifest = allImages
    .map(
      (img) =>
        `<item id="${img.id}" href="${img.href}" media-type="${img.mimeType}"/>`,
    )
    .join("\n");

  const spineItems = chapters
    .map((_, i) => `<itemref idref="ch-${i + 1}"/>`)
    .join("\n");

  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="UTF-8"?>
    <package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
      <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
        <dc:identifier id="bookid">${escapeXml(bookId)}</dc:identifier>
        <dc:title>${escapeXml(title)}</dc:title>
        <dc:creator>${escapeXml(author || "Unknown")}</dc:creator>
        <dc:language>${escapeXml(language)}</dc:language>
        <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>
      </metadata>
      <manifest>
        <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
        <item id="css" href="style.css" media-type="text/css"/>
        ${chapterManifest}
        ${imageManifest}
      </manifest>
      <spine>
        ${spineItems}
      </spine>
    </package>`,
  );

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/epub+zip",
  });
}
