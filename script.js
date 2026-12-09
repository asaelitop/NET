const relationship = {
  startDate: "2024-09-24",
};

const counterIds = ["years", "months", "days", "hours", "minutes", "seconds"];
const counterMessage = document.querySelector("#counter-message");
const startDateLabel = document.querySelector("#start-date-label");
const lightbox = document.querySelector("#photo-lightbox");
const lightboxImage = lightbox.querySelector(".lightbox-image");
const lightboxBlur = lightbox.querySelector(".lightbox-blur");
const lightboxEmpty = lightbox.querySelector(".lightbox-empty");
const lightboxCaption = lightbox.querySelector(".lightbox-caption");
const albumDialog = document.querySelector("#album-dialog");
const catalogGrid = document.querySelector("#catalog-grid");
const albumCount = document.querySelector("#album-count");
const galleryStatus = document.querySelector("#gallery-status");
const photoSlots = [...document.querySelectorAll(".photo-slot")];
let photoCatalog = [];
let photoCatalogPromise;

document.querySelectorAll(".memory-photo img").forEach((image) => {
  const photoFrame = image.closest(".memory-photo");
  image.addEventListener("load", () => photoFrame.classList.add("has-photo"));
  if (image.complete && image.naturalWidth > 0) photoFrame.classList.add("has-photo");
});

function pad(value) {
  return String(value).padStart(2, "0");
}

function getElapsedTime(start, now) {
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const previousMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += previousMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const elapsedToday = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const startToday = start.getHours() * 3600 + start.getMinutes() * 60 + start.getSeconds();
  let seconds = elapsedToday - startToday;
  if (seconds < 0) {
    days -= 1;
    seconds += 86400;
  }
  if (days < 0) {
    months -= 1;
    const previousMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += previousMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months, days, hours: Math.floor(seconds / 3600), minutes: Math.floor((seconds % 3600) / 60), seconds: seconds % 60 };
}

function updateCounter() {
  const start = new Date(`${relationship.startDate}T00:00:00`);
  const hasValidDate = relationship.startDate && !Number.isNaN(start.getTime()) && start <= new Date();

  if (!hasValidDate) {
    counterMessage.textContent = relationship.startDate ? "Revisa la fecha de inicio en script.js." : "Agrega su fecha especial en script.js para empezar a contar.";
    return;
  }

  const now = new Date();
  const elapsed = getElapsedTime(start, now);
  for (const id of counterIds) {
    document.querySelector(`#${id}`).textContent = pad(elapsed[id]);
  }
  startDateLabel.textContent = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" }).format(start);
  counterMessage.textContent = "Cada día contigo merece quedarse, Nett.";
}

function photoTitle(photo) {
  return photo.name.replace(/^_converted-/, "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

function randomPhotos(photos, count) {
  const shuffled = [...photos];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, count);
}

function renderFeaturedPhotos() {
  const selectedPhotos = randomPhotos(photoCatalog, photoSlots.length);

  photoSlots.forEach((slot, index) => {
    const photo = selectedPhotos[index];
    const blur = slot.querySelector(".photo-blur");
    const image = slot.querySelector(".photo-main");

    slot.classList.remove("has-image");
    if (!photo) {
      slot.removeAttribute("data-photo-src");
      slot.removeAttribute("data-photo-name");
      blur.removeAttribute("src");
      image.removeAttribute("src");
      slot.setAttribute("aria-label", "Foto pendiente");
      return;
    }

    slot.dataset.photoSrc = photo.src;
    slot.dataset.photoName = photo.name;
    slot.setAttribute("aria-label", `Abrir foto: ${photoTitle(photo)}`);
    image.alt = photoTitle(photo);
    image.onload = () => slot.classList.add("has-image");
    image.onerror = () => slot.classList.remove("has-image");
    blur.src = photo.src;
    image.src = photo.src;
  });

  galleryStatus.textContent = photoCatalog.length
    ? `${photoCatalog.length} ${photoCatalog.length === 1 ? "foto guardada" : "fotos guardadas"} en nuestra carpeta.`
    : "Aún no hay fotos. Agrégalas a assets/photos para llenar el álbum.";
}

async function refreshPhotoCatalog() {
  try {
    const manifestUrl = new URL("assets/photos/photos.json", document.baseURI);
    const response = await fetch(manifestUrl, { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudo leer la carpeta de fotos.");
    const photos = await response.json();
    photoCatalog = photos.map(({ name, thumbnail }) => ({
      name,
      src: new URL(`assets/photos/${encodeURIComponent(name)}`, document.baseURI).href,
      thumbnail: new URL(`assets/photos/${encodeURIComponent(thumbnail)}`, document.baseURI).href,
    }));
    renderFeaturedPhotos();
    return true;
  } catch {
    galleryStatus.textContent = "No se pudo cargar el álbum. Ejecuta npm run build y recarga la página.";
    photoCatalog = [];
    renderFeaturedPhotos();
    return false;
  }
}

function openPhoto(photo) {
  if (photo) {
    lightboxBlur.src = photo.src;
    lightboxImage.src = photo.src;
    lightboxImage.alt = photoTitle(photo);
    lightboxImage.hidden = false;
    lightboxEmpty.classList.remove("is-visible");
    lightboxCaption.textContent = photoTitle(photo);
  } else {
    lightboxBlur.removeAttribute("src");
    lightboxImage.hidden = true;
    lightboxImage.removeAttribute("src");
    lightboxEmpty.querySelector("p").textContent = "Tus fotos aparecerán aquí";
    lightboxEmpty.classList.add("is-visible");
    lightboxCaption.textContent = "Un recuerdo por agregar";
  }
  lightbox.showModal();
}

document.querySelectorAll(".photo-slot").forEach((slot) => {
  slot.addEventListener("click", () => {
    const photo = slot.dataset.photoSrc ? { src: slot.dataset.photoSrc, name: slot.dataset.photoName } : null;
    openPhoto(photo);
  });
  slot.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const photo = slot.dataset.photoSrc ? { src: slot.dataset.photoSrc, name: slot.dataset.photoName } : null;
      openPhoto(photo);
    }
  });
});

lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});

function renderCatalog() {
  catalogGrid.replaceChildren();
  albumCount.textContent = `${photoCatalog.length} ${photoCatalog.length === 1 ? "FOTO" : "FOTOS"}`;

  if (!photoCatalog.length) {
    const empty = document.createElement("p");
    empty.className = "catalog-empty";
    empty.textContent = "Cuando agregues fotos a la carpeta, aquí aparecerán todas.";
    catalogGrid.append(empty);
    return;
  }

  photoCatalog.forEach((photo) => {
    const card = document.createElement("button");
    const image = document.createElement("img");
    card.className = "catalog-card";
    card.type = "button";
    card.setAttribute("aria-label", `Ampliar foto: ${photoTitle(photo)}`);
    image.className = "photo-main";
    image.alt = photoTitle(photo);
    image.loading = "lazy";
    image.decoding = "async";
    image.src = photo.thumbnail;
    card.append(image);
    card.addEventListener("click", () => {
      albumDialog.close();
      openPhoto(photo);
    });
    catalogGrid.append(card);
  });
}

document.querySelector("#open-album").addEventListener("click", async () => {
  await photoCatalogPromise;
  renderCatalog();
  albumDialog.showModal();
});

albumDialog.querySelector(".album-close").addEventListener("click", () => albumDialog.close());
albumDialog.addEventListener("click", (event) => {
  if (event.target === albumDialog) albumDialog.close();
});

document.querySelector(".heart-trigger").addEventListener("click", (event) => {
  const burst = document.querySelector(".heart-burst");
  const bounds = event.currentTarget.getBoundingClientRect();
  const colors = ["#f1c5b6", "#e7b9aa", "#fff8f1"];

  for (let index = 0; index < 7; index += 1) {
    const heart = document.createElement("span");
    heart.className = "floating-heart";
    heart.textContent = "♥";
    heart.style.setProperty("--x", `${bounds.left + bounds.width / 2 + (Math.random() - 0.5) * 55}px`);
    heart.style.setProperty("--y", `${bounds.top + bounds.height / 2}px`);
    heart.style.setProperty("--drift", `${(Math.random() - 0.5) * 55}px`);
    heart.style.setProperty("--size", `${10 + Math.random() * 9}px`);
    heart.style.setProperty("--heart-color", colors[index % colors.length]);
    heart.addEventListener("animationend", () => heart.remove());
    burst.append(heart);
  }
});

const revealItems = document.querySelectorAll(".counter-intro, .counter-wrap, .section-heading, .memory, .gallery-heading, .photo-slot, .letter-inner");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if ("IntersectionObserver" in window && !reduceMotion) {
  document.documentElement.classList.add("js-ready");
  revealItems.forEach((item, index) => {
    item.dataset.reveal = "";
    item.style.setProperty("--reveal-delay", `${index % 3 * 80}ms`);
  });

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14 });

  revealItems.forEach((item) => revealObserver.observe(item));
}

updateCounter();
photoCatalogPromise = refreshPhotoCatalog();
window.setInterval(updateCounter, 1000);