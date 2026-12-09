const fs = require("node:fs");
const path = require("node:path");
const convertHeic = require("heic-convert");
const sharp = require("sharp");

const sourceRoot = __dirname;
const outputRoot = path.join(sourceRoot, "dist");
const sourcePhotos = path.join(sourceRoot, "assets", "photos");
const outputPhotos = path.join(outputRoot, "assets", "photos");
const imageTypes = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".heic"]);

async function build() {
  fs.rmSync(outputRoot, { recursive: true, force: true });
  fs.mkdirSync(outputPhotos, { recursive: true });

  for (const fileName of ["index.html", "styles.css", "script.js"]) {
    fs.copyFileSync(path.join(sourceRoot, fileName), path.join(outputRoot, fileName));
  }

  const sourceEntries = fs.readdirSync(sourcePhotos, { withFileTypes: true });
  const heicStems = new Set(sourceEntries
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === ".heic")
    .map((entry) => path.parse(entry.name).name.toLowerCase()));
  const entries = sourceEntries.filter((entry) => {
    const extension = path.extname(entry.name).toLowerCase();
    const isPreviousHeicConversion = extension === ".jpg" && heicStems.has(path.parse(entry.name).name.toLowerCase());
    return entry.isFile()
      && imageTypes.has(extension)
      && !entry.name.toLowerCase().startsWith(".converted-")
      && !entry.name.toLowerCase().startsWith("_converted-")
      && !entry.name.toLowerCase().startsWith("_thumb-")
      && !isPreviousHeicConversion;
  });
  const photos = [];
  let reusedThumbnailCount = 0;

  for (const entry of entries) {
    const extension = path.extname(entry.name).toLowerCase();
    const sourcePath = path.join(sourcePhotos, entry.name);
    let photoName = entry.name;
    let fullImagePath = sourcePath;
    let imageBuffer;
    const sourceModifiedAt = fs.statSync(sourcePath).mtimeMs;

    if (extension === ".heic") {
      photoName = `_converted-${entry.name.replace(/\.heic$/i, ".jpg")}`;
      fullImagePath = path.join(sourcePhotos, photoName);
      const conversionIsCurrent = fs.existsSync(fullImagePath)
        && fs.statSync(fullImagePath).mtimeMs >= sourceModifiedAt;

      if (!conversionIsCurrent) {
        imageBuffer = await convertHeic({
          buffer: fs.readFileSync(sourcePath),
          format: "JPEG",
          quality: 0.88,
        });
        fs.writeFileSync(fullImagePath, imageBuffer);
      }
    }

    if (!imageBuffer) imageBuffer = fs.readFileSync(fullImagePath);
    const thumbnailName = `_thumb-${photoName.replace(/\.[^.]+$/, ".jpg")}`;
    const thumbnailPath = path.join(sourcePhotos, thumbnailName);
    const thumbnailIsCurrent = fs.existsSync(thumbnailPath)
      && fs.statSync(thumbnailPath).mtimeMs >= sourceModifiedAt;

    if (thumbnailIsCurrent) {
      reusedThumbnailCount += 1;
    } else {
      const thumbnailBuffer = await sharp(imageBuffer)
        .rotate()
        .resize({ width: 800, height: 600, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 76 })
        .toBuffer();
      fs.writeFileSync(thumbnailPath, thumbnailBuffer);
    }

    fs.copyFileSync(fullImagePath, path.join(outputPhotos, photoName));
    fs.copyFileSync(thumbnailPath, path.join(outputPhotos, thumbnailName));

    photos.push({ name: photoName, thumbnail: thumbnailName });
  }

  photos.sort((first, second) => first.name.localeCompare(second.name, "es"));
  const manifest = `${JSON.stringify(photos, null, 2)}\n`;
  fs.writeFileSync(path.join(sourcePhotos, "photos.json"), manifest);
  fs.writeFileSync(path.join(outputPhotos, "photos.json"), manifest);
  console.log(`Sitio generado en dist/ con ${photos.length} foto(s); se reutilizaron ${reusedThumbnailCount} miniaturas.`);
}

build().catch((error) => {
  console.error("No se pudo generar el sitio:", error);
  process.exitCode = 1;
});