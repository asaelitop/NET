const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const host = "127.0.0.1";
const port = Number(process.env.PORT) || 4173;
const root = path.join(__dirname, "dist");
const imageTypes = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

function sendText(response, status, message) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(message);
}

const server = http.createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    sendText(response, 405, "Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
  } catch {
    sendText(response, 400, "Bad request");
    return;
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^[/\\]+/, "");
  const filePath = path.resolve(root, relativePath);
  const relativeToRoot = path.relative(root, filePath);
  const normalizedRelativePath = relativeToRoot.replace(/\\/g, "/");
  const isSiteFile = ["index.html", "styles.css", "script.js"].includes(normalizedRelativePath);
  const isPhotoManifest = normalizedRelativePath === "assets/photos/photos.json";
  const isPhoto = normalizedRelativePath.startsWith("assets/photos/")
    && imageTypes.has(path.extname(normalizedRelativePath).toLowerCase());

  if (relativeToRoot.startsWith("..") || path.isAbsolute(relativeToRoot) || (!isSiteFile && !isPhotoManifest && !isPhoto)) {
    sendText(response, 404, "Not found");
    return;
  }

  try {
    const file = await fs.promises.stat(filePath);
    if (!file.isFile()) {
      sendText(response, 404, "Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": contentTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": file.size,
    });
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(filePath).pipe(response);
  } catch {
    sendText(response, 404, "Not found");
  }
});

server.listen(port, host, () => {
  console.log(`Nuestra página está lista en http://${host}:${port}`);
});