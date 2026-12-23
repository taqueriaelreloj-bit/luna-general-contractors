window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}

// Local visual reviews must not count as customer traffic in production Analytics.
const isLocalPreview = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
if (!isLocalPreview) {
  const googleTag = document.createElement("script");
  googleTag.async = true;
  googleTag.src = "https://www.googletagmanager.com/gtag/js?id=G-3MGPLXSG14";
  document.head.appendChild(googleTag);
  gtag("js", new Date());
  gtag("config", "G-3MGPLXSG14");
}

// Send one count for each link activation, including links added by the gallery.
function countLunaLinkClick(link) {
  if (isLocalPreview) return;

  const isWeb = link.protocol === "https:" || link.protocol === "http:";
  // Query strings and contact-link payloads can contain personal information.
  const destination = isWeb ? link.origin + link.pathname + link.hash : link.protocol;
  const region = link.closest("nav, header, footer, aside, section");
  const regionName = region?.id || region?.getAttribute("aria-label") ||
    region?.classList[0] || region?.localName || "página";
  const position = Array.prototype.indexOf.call(document.links, link) + 1;
  const cardTitle = link.closest(".service-card")?.querySelector("h3")?.textContent;
  let label = link.getAttribute("aria-label") || link.textContent.trim() ||
    link.querySelector("img")?.alt || (isWeb ? link.pathname : link.protocol);
  if (link.protocol === "mailto:") label = "Correo";
  if (link.protocol === "tel:") label = "Llamar";
  if (link.protocol === "sms:") label = "Mensaje";
  if (cardTitle) label = cardTitle + " · " + label;
  label = label.replace(/\s+/g, " ").trim();

  gtag("event", "luna_link_click", {
    send_to: "G-3MGPLXSG14",
    luna_link: (position + " · " + regionName + " · " + label).slice(0, 100),
    link_id: link.id || "link-" + position,
    link_text: label.slice(0, 100),
    link_url: destination,
    transport_type: "beacon"
  });
}

function countLunaAnchorEvent(event) {
  const link = event.target.closest?.("a[href], area[href]");
  if (link) countLunaLinkClick(link);
}

document.addEventListener("click", countLunaAnchorEvent, true);
document.addEventListener("auxclick", (event) => {
  if (event.button === 1) countLunaAnchorEvent(event);
}, true);

const isSpanishPage = document.documentElement.lang.toLowerCase().startsWith("es");
const isPrivacyPage = window.location.pathname.endsWith("/privacy.html");
const formCopy = isSpanishPage
  ? {
      photoLabel: "Suba fotos del proyecto",
      optional: "(Opcional)",
      photoHelp: "Elija fotos de cualquier tamaño · Se reducirán automáticamente",
      optimizing: "Optimizando fotos...",
      optimizingOne: (current, total) => `Optimizando foto ${current} de ${total}...`,
      preparing: "Preparando sus fotos y solicitud...",
      sending: "Enviando...",
      sendingRequest: "Enviando su solicitud...",
      success: "¡Gracias! Su solicitud se envió correctamente. Nos comunicaremos pronto.",
      error: "No pudimos enviar su solicitud. Intente con menos fotos o llame al (817) 784-5998."
    }
  : {
      photoLabel: "Upload Project Photos",
      optional: "(Optional)",
      photoHelp: "Choose photos of any size · They will be resized automatically",
      optimizing: "Optimizing photos...",
      optimizingOne: (current, total) => `Optimizing photo ${current} of ${total}...`,
      preparing: "Preparing your photos and request...",
      sending: "Sending...",
      sendingRequest: "Sending your request...",
      success: "Thank you! Your estimate request was sent successfully. We will contact you soon.",
      error: "We could not send your request. Try fewer photos, or call (817) 784-5998."
    };
const isHomePage =
  window.location.pathname.endsWith("/") ||
  window.location.pathname.endsWith("/index.html") ||
  window.location.pathname.endsWith("/es.html");


// Use one consistent, realistic hero image on every Insurance Claims page.
if (window.location.pathname.toLowerCase().includes("insurance-claims")) {
  const insuranceHero = document.querySelector(".local-hero, .trade-hero");
  if (insuranceHero) {
    insuranceHero.style.setProperty(
      "background",
      "linear-gradient(90deg, rgba(3,5,7,.94) 0%, rgba(3,5,7,.79) 42%, rgba(3,5,7,.25) 72%, rgba(3,5,7,.18) 100%), url('/insurance-claims-hero.webp') center center / cover no-repeat",
      "important"
    );
  }
}

// Prevent browsers from restoring an old scroll position halfway down a page.
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

// Every internal page uses the same complete header and navigation.
if (!isHomePage) {
  const existingHeader = document.querySelector("header.site-header, body > header");
  const standardHeader = `
    <header class="site-header" id="page-top">
      <div class="topbar container">
        <a class="brand" href="index.html" aria-label="Luna General Contractors home">
          <span class="brand-moon" aria-hidden="true"></span>
          <span class="brand-copy">
            <strong>LUNA</strong>
            <small>GENERAL CONTRACTORS</small>
            <em>Roofing • Remodeling • Restoration</em>
          </span>
        </a>

        <button class="menu-toggle" aria-label="Open navigation menu" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>

        <nav class="main-nav" aria-label="Main navigation">
          <a href="index.html">Home</a>
          <a href="index.html#services">Services</a>
          <a href="projects.html">Projects</a>
          <a href="reviews.html">Reviews</a>
          <a href="index.html#about">About</a>
          <a href="service-areas.html">Service Areas</a>
          <a href="articles.html">Resources</a>
          <a class="language-link" href="es.html" lang="es">Español</a>
          <a href="index.html#estimate-form">Contact</a>
        </nav>

        <div class="header-call">
          <small>Call Now for a Free Estimate</small>
          <a href="tel:+18177845998">☎ (817) 784-5998</a>
          <span>English · <a class="language-inline" href="es.html" lang="es">Español</a></span>
        </div>
      </div>
      <nav class="trade-bar" aria-label="Trade pages">
        <div class="trade-bar-inner">
          <a href="roofing.html">Roofing</a>
          <a href="mitigation.html">Mitigation</a>
          <a href="insurance-claims.html">Insurance Claims</a>
          <a href="kitchens.html">Kitchen</a>
          <a href="bathrooms.html">Bathroom</a>
          <a href="flooring.html">Flooring</a>
          <a href="painting.html">Painting</a>
          <a href="drywall.html">Drywall</a>
          <a href="siding.html">Siding</a>
          <a href="carpentry.html">Carpentry</a>
          <a href="fencing.html">Fencing</a>
          <a href="commercial.html">Commercial</a>
        </div>
      </nav>
    </header>
  `;

  if (existingHeader) {
    existingHeader.outerHTML = standardHeader;
  } else {
    document.body.insertAdjacentHTML("afterbegin", standardHeader);
  }
}

// Keep anchor destinations below the actual fixed header at every breakpoint.
const anchorHeader = document.querySelector('header.site-header');
function updateAnchorOffset() {
  const height = anchorHeader ? Math.ceil(anchorHeader.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty('--header-scroll-offset', `${height + 16}px`);
}
updateAnchorOffset();
if (anchorHeader && typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(updateAnchorOffset).observe(anchorHeader);
}
window.addEventListener('resize', updateAnchorOffset, { passive: true });

// Links to another HTML page always open at that page's beginning.
document.querySelectorAll('a[href*=".html#"]').forEach((link) => {
  const rawHref = link.getAttribute("href");
  if (!rawHref) return;
  const [page, fragment] = rawHref.split("#");

  // Keep intentional homepage section links, but never attach a gallery/photo fragment
  // to a separate service, city, article or project page.
  if (page && page !== "index.html" && ["gallery", "photos", "projects-gallery"].includes(fragment)) {
    link.setAttribute("href", page);
  } else if (page === "index.html" && ["gallery", "photos", "projects-gallery"].includes(fragment)) {
    link.setAttribute("href", "index.html");
  }
});

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const navLinks = document.querySelectorAll(".main-nav a");

document.querySelectorAll('a[href="index.html#contact"]').forEach((link) => {
  link.setAttribute("href", "index.html#estimate-form");
});


// Keep email calls-to-action inside the website instead of opening Outlook.
document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
  link.setAttribute("href", isPrivacyPage ? "index.html#estimate-form" : "#estimate-form");
  link.removeAttribute("target");
  if (/send email|email|lunabestcontractors/i.test(link.textContent)) {
    link.textContent = isSpanishPage ? "Solicitar en línea" : "Request Online";
  }
  link.setAttribute("aria-label", isSpanishPage ? "Abrir el formulario de estimado" : "Open the online estimate form");
});

menuToggle?.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
});

document.querySelectorAll(".service-card").forEach((card) => {
  const destination = card.querySelector('a[href$=".html"]');
  if (!destination) return;

  card.classList.add("clickable-card");
  card.setAttribute("role", "link");
  card.setAttribute("tabindex", "0");
  const service = card.querySelector("h3")?.textContent;
  card.setAttribute("aria-label", isSpanishPage ? `Abrir ${service || "servicio"}` : `Open ${service || "service"} page`);

  const openServicePage = () => {
    countLunaLinkClick(destination);
    window.location.href = destination.href.split("#")[0];
  };

  card.addEventListener("click", (event) => {
    if (event.target.closest("a")) return;
    openServicePage();
  });

  card.addEventListener("keydown", (event) => {
    if (event.target === card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openServicePage();
    }
  });
});

// Page-specific concept galleries are rendered in HTML; do not inject archived work photos.

// The five page-owned scenes are present in the HTML for a meaningful no-JS
// fallback. JavaScript only adds compact thumbnail navigation; it never adds
// a shared image or changes page ownership.
document.querySelectorAll("[data-page-owned-gallery]").forEach((gallery) => {
  const track = gallery.querySelector("[data-page-owned-gallery-track]");
  const items = [...gallery.querySelectorAll("[data-page-owned-slot]")];
  const thumbnails = [...gallery.querySelectorAll("[data-page-owned-gallery-thumbnail]")];
  const controls = gallery.querySelector("[data-page-owned-gallery-controls]");
  const previousButton = gallery.querySelector("[data-page-owned-gallery-previous]");
  const nextButton = gallery.querySelector("[data-page-owned-gallery-next]");
  const status = gallery.querySelector("[data-page-owned-gallery-status]");
  const expectedCount = Number(gallery.getAttribute("data-page-owned-gallery-count") || 5);
  if (!track || !Number.isInteger(expectedCount) || expectedCount < 2 || items.length !== expectedCount || thumbnails.length !== expectedCount || !previousButton || !nextButton) return;

  const galleryIsSpanish = document.documentElement.lang.toLowerCase().startsWith("es");
  let activeIndex = 0;
  if (controls) controls.hidden = false;

  const selectThumbnail = (index, shouldScroll = false) => {
    activeIndex = Math.max(0, Math.min(items.length - 1, index));
    thumbnails.forEach((thumbnail, thumbnailIndex) => {
      const isActive = thumbnailIndex === activeIndex;
      thumbnail.setAttribute("aria-current", String(isActive));
      thumbnail.closest("[data-page-owned-slot]")?.classList.toggle("is-active", isActive);
    });
    previousButton.disabled = activeIndex === 0;
    nextButton.disabled = activeIndex === items.length - 1;
    if (status) status.textContent = galleryIsSpanish
      ? `Imagen ${activeIndex + 1} de ${items.length}`
      : `Image ${activeIndex + 1} of ${items.length}`;
    if (shouldScroll) thumbnails[activeIndex].scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "nearest", inline: "center"
    });
  };

  thumbnails.forEach((thumbnail, index) => {
    thumbnail.addEventListener("focus", () => selectThumbnail(index));
    thumbnail.addEventListener("click", () => selectThumbnail(index, true));
  });
  previousButton.addEventListener("click", () => selectThumbnail(activeIndex - 1, true));
  nextButton.addEventListener("click", () => selectThumbnail(activeIndex + 1, true));
  gallery.addEventListener("keydown", (event) => {
    if (!event.target.closest("[data-page-owned-gallery-thumbnail], [data-page-owned-gallery-previous], [data-page-owned-gallery-next]")) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectThumbnail(activeIndex - 1, true);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectThumbnail(activeIndex + 1, true);
    }
    if (event.key === "Home") {
      event.preventDefault();
      selectThumbnail(0, true);
    }
    if (event.key === "End") {
      event.preventDefault();
      selectThumbnail(items.length - 1, true);
    }
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      thumbnails[activeIndex].focus({ preventScroll: true });
    }
  });
  selectThumbnail(0);
});

// The dedicated gallery is a browse-only view of the page-owned manifest. It
// fetches lightweight metadata only and creates no more than one 24-card page
// of lazy images at a time. Individual service pages remain each scene's owner.
const generalGallery = document.querySelector("[data-general-gallery]");
if (generalGallery) {
  const source = generalGallery.getAttribute("data-general-gallery-source");
  const form = generalGallery.querySelector("[data-general-gallery-filters]");
  const serviceSelect = generalGallery.querySelector("[data-general-gallery-service]");
  const citySelect = generalGallery.querySelector("[data-general-gallery-city]");
  const typeSelect = generalGallery.querySelector("[data-general-gallery-type]");
  const summary = generalGallery.querySelector("[data-general-gallery-summary]");
  const results = generalGallery.querySelector("[data-general-gallery-results]");
  const pagination = generalGallery.querySelector("[data-general-gallery-pagination]");
  const previousButton = generalGallery.querySelector("[data-general-gallery-previous]");
  const nextButton = generalGallery.querySelector("[data-general-gallery-next]");
  const status = generalGallery.querySelector("[data-general-gallery-status]");
  const lightbox = generalGallery.querySelector("[data-general-gallery-lightbox]");
  const lightboxImage = generalGallery.querySelector("[data-general-gallery-lightbox-image]");
  const lightboxCaption = generalGallery.querySelector("[data-general-gallery-lightbox-caption]");
  const lightboxOwner = generalGallery.querySelector("[data-general-gallery-lightbox-owner]");
  const lightboxClose = generalGallery.querySelector("[data-general-gallery-lightbox-close]");
  const lightboxPrevious = generalGallery.querySelector("[data-general-gallery-lightbox-previous]");
  const lightboxNext = generalGallery.querySelector("[data-general-gallery-lightbox-next]");
  const pageSize = 24;
  const supportsLightbox = Boolean(
    lightbox && typeof lightbox.showModal === "function"
    && lightboxImage && lightboxCaption && lightboxOwner
    && lightboxClose && lightboxPrevious && lightboxNext,
  );

  const valueText = (value) => String(value || "").trim();
  const cityLabel = (value) => valueText(value).replace(/,\s*(?:Texas|TX)$/i, '').trim();
  const validRecord = (record) => record
    && typeof record === "object"
    && /^assets\/images\//.test(valueText(record.src))
    && /^[^/]+\.html$/.test(valueText(record.ownerPage))
    && /^[a-z0-9-]+$/.test(valueText(record.category))
    && /^[a-z0-9-]+$/.test(valueText(record.serviceKey))
    && Boolean(valueText(record.service))
    && Boolean(valueText(record.city))
    && Number.isInteger(record.slot)
    && Number(record.width) > 0
    && Number(record.height) > 0
    && (!typeSelect || (
      ["page-owned-scene", "component-card"].includes(valueText(record.kind))
      && ["service-design", "materials-equipment"].includes(valueText(record.mediaType))
      && Boolean(valueText(record.typeLabel))
    ));

  const makeOption = (value, label) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  };

  const makeCard = (record, recordIndex) => {
    const article = document.createElement("article");
    article.className = "general-gallery__card";
    article.dataset.generalGalleryCard = "true";
    const visual = document.createElement(supportsLightbox ? "button" : "a");
    visual.className = "general-gallery__visual";
    visual.setAttribute("aria-label", supportsLightbox
      ? `Open ${record.caption} in the gallery`
      : `View ${record.caption} service page`);
    if (supportsLightbox) {
      visual.type = "button";
      visual.dataset.generalGalleryOpen = String(recordIndex);
    } else {
      visual.href = record.ownerPage;
    }
    const image = document.createElement("img");
    image.className = "general-gallery__image";
    image.src = record.src;
    image.alt = record.alt;
    image.width = Number(record.width);
    image.height = Number(record.height);
    image.loading = "lazy";
    image.decoding = "async";
    const meta = document.createElement("span");
    meta.className = "general-gallery__meta";
    const caption = document.createElement("span");
    caption.className = "general-gallery__caption";
    caption.textContent = record.caption;
    if (valueText(record.typeLabel)) {
      const type = document.createElement("span");
      type.className = "general-gallery__type";
      type.textContent = record.typeLabel;
      meta.append(caption, type);
    } else {
      meta.append(caption);
    }
    const owner = document.createElement("a");
    owner.className = "general-gallery__owner";
    owner.href = record.ownerPage;
    owner.textContent = "View service page";
    meta.append(owner);
    visual.append(image);
    article.append(visual, meta);
    return article;
  };

  const showLoadFailure = () => {
    if (summary) summary.textContent = "The full gallery could not load. Please browse an individual service page.";
    if (pagination) pagination.hidden = true;
  };

  if (!source || !form || !serviceSelect || !citySelect || !summary || !results || !pagination || !previousButton || !nextButton || !status) {
    showLoadFailure();
  } else {
    fetch(source, { credentials: "same-origin" })
      .then((response) => {
        if (!response.ok) throw new Error(`Gallery data request failed: ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        if (!Array.isArray(payload) || !payload.length || !payload.every(validRecord)) {
          throw new Error("Gallery data is malformed");
        }
        const records = payload.slice();
        const services = [...new Map(records.map((record) => [valueText(record.serviceKey), valueText(record.service)])).entries()]
          .filter(([serviceKey, service]) => serviceKey && service)
          .sort((left, right) => left[1].localeCompare(right[1]) || left[0].localeCompare(right[0]));
        const cities = [...new Set(records.map((record) => cityLabel(record.city)))].filter(Boolean).sort((left, right) => left.localeCompare(right));
        services.forEach(([serviceKey, service]) => serviceSelect.append(makeOption(serviceKey, service)));
        cities.forEach((city) => citySelect.append(makeOption(city, city)));

        let page = 1;
        let filteredRecords = records;
        let lightboxIndex = -1;
        const closeLightbox = () => {
          if (supportsLightbox && lightbox.open) lightbox.close();
        };
        const updateLightbox = () => {
          if (!supportsLightbox || lightboxIndex < 0 || lightboxIndex >= filteredRecords.length) return;
          const record = filteredRecords[lightboxIndex];
          lightboxImage.src = record.src;
          lightboxImage.alt = record.alt;
          lightboxImage.width = Number(record.width);
          lightboxImage.height = Number(record.height);
          lightboxCaption.textContent = record.typeLabel
            ? `${record.caption} — ${record.typeLabel}`
            : record.caption;
          lightboxOwner.href = record.ownerPage;
          lightboxPrevious.disabled = lightboxIndex === 0;
          lightboxNext.disabled = lightboxIndex === filteredRecords.length - 1;
        };
        const openLightbox = (index) => {
          if (!supportsLightbox || index < 0 || index >= filteredRecords.length) return;
          lightboxIndex = index;
          updateLightbox();
          if (!lightbox.open) lightbox.showModal();
          lightboxClose.focus();
        };
        const moveLightbox = (delta) => {
          if (!supportsLightbox || lightboxIndex < 0) return;
          const nextIndex = Math.min(Math.max(lightboxIndex + delta, 0), filteredRecords.length - 1);
          if (nextIndex === lightboxIndex) return;
          lightboxIndex = nextIndex;
          const nextPage = Math.floor(nextIndex / pageSize) + 1;
          if (nextPage !== page) {
            page = nextPage;
            render(true);
          }
          updateLightbox();
        };
        const render = (preserveLightbox = false) => {
          const serviceKey = valueText(serviceSelect.value);
          const city = valueText(citySelect.value);
          const mediaType = valueText(typeSelect?.value);
          const filtered = records.filter((record) => (
            (!serviceKey || record.serviceKey === serviceKey)
            && (!city || cityLabel(record.city) === city)
            && (!mediaType || record.mediaType === mediaType)
          ));
          filteredRecords = filtered;
          if (!preserveLightbox) closeLightbox();
          const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
          page = Math.min(Math.max(page, 1), pageCount);
          const start = (page - 1) * pageSize;
          const visible = filtered.slice(start, start + pageSize);
          results.replaceChildren(...visible.map((record, index) => makeCard(record, start + index)));
          const first = visible.length ? start + 1 : 0;
          const last = start + visible.length;
          summary.textContent = filtered.length
            ? `Showing ${first}–${last} of ${filtered.length} images.`
            : "No images match these filters.";
          status.textContent = filtered.length ? `Page ${page} of ${pageCount}` : "No pages";
          previousButton.disabled = page === 1 || !filtered.length;
          nextButton.disabled = page === pageCount || !filtered.length;
          pagination.hidden = false;
        };

        form.addEventListener("submit", (event) => {
          event.preventDefault();
          page = 1;
          render();
        });
        serviceSelect.addEventListener("change", () => { page = 1; render(); });
        citySelect.addEventListener("change", () => { page = 1; render(); });
        if (typeSelect) typeSelect.addEventListener("change", () => { page = 1; render(); });
        previousButton.addEventListener("click", () => { page -= 1; render(); });
        nextButton.addEventListener("click", () => { page += 1; render(); });
        results.addEventListener("click", (event) => {
          const control = event.target.closest("[data-general-gallery-open]");
          if (!control) return;
          const index = Number(control.dataset.generalGalleryOpen);
          if (Number.isInteger(index)) openLightbox(index);
        });
        if (supportsLightbox) {
          lightboxClose.addEventListener("click", closeLightbox);
          lightbox.addEventListener("close", () => {
            if (lightbox.open) return;
            const current = results.querySelector(`[data-general-gallery-open="${lightboxIndex}"]`);
            lightboxIndex = -1;
            current?.focus({ preventScroll: true });
            current?.scrollIntoView({ block: "nearest", inline: "nearest" });
          });
          lightboxPrevious.addEventListener("click", () => moveLightbox(-1));
          lightboxNext.addEventListener("click", () => moveLightbox(1));
          lightbox.addEventListener("click", (event) => {
            if (event.target === lightbox) closeLightbox();
          });
          lightbox.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") { event.preventDefault(); moveLightbox(-1); }
            else if (event.key === "ArrowRight") { event.preventDefault(); moveLightbox(1); }
            else if (event.key === "Home") { event.preventDefault(); moveLightbox(-lightboxIndex); }
            else if (event.key === "End") { event.preventDefault(); moveLightbox(filteredRecords.length - 1 - lightboxIndex); }
          });
        }
        render();
      })
      .catch(showLoadFailure);
  }
}

document.querySelectorAll("[data-gallery]").forEach((gallery) => {
  const slides = [...gallery.querySelectorAll(".gallery-slot")];
  const previousButton = gallery.querySelector(".showcase-prev");
  const nextButton = gallery.querySelector(".showcase-next");
  const thumbnailRow = gallery.querySelector(".showcase-thumbnails");
  const currentLabel = gallery.querySelector("[data-current]");
  const totalLabel = gallery.querySelector("[data-total]");
  let activeIndex = 0;
  let autoplayTimer;

  if (!slides.length || !thumbnailRow) return;
  if (totalLabel) totalLabel.textContent = String(slides.length);

  const thumbnails = slides.map((slide, index) => {
    const sourceImage = slide.querySelector("img");
    const button = document.createElement("button");
    const image = document.createElement("img");
    button.type = "button";
    button.className = "showcase-thumbnail";
    button.setAttribute("role", "tab");
    button.setAttribute("aria-label", `View project ${index + 1}: ${sourceImage?.alt || "project image"}`);
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    const sourceWidth = sourceImage?.getAttribute("width");
    const sourceHeight = sourceImage?.getAttribute("height");
    if (sourceWidth && sourceHeight) {
      image.width = Number(sourceWidth);
      image.height = Number(sourceHeight);
    }
    image.src = sourceImage?.currentSrc || sourceImage?.src || "";
    button.appendChild(image);
    button.addEventListener("click", () => showSlide(index, true));
    thumbnailRow.appendChild(button);
    return button;
  });

  function showSlide(index, restartAutoplay = false) {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const isActive = slideIndex === activeIndex;
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-hidden", String(!isActive));
    });
    thumbnails.forEach((thumbnail, thumbnailIndex) => {
      const isActive = thumbnailIndex === activeIndex;
      thumbnail.classList.toggle("is-active", isActive);
      thumbnail.setAttribute("aria-selected", String(isActive));
      thumbnail.tabIndex = isActive ? 0 : -1;
    });
    if (currentLabel) currentLabel.textContent = String(activeIndex + 1);
    // Only a visitor's gallery action may move the page; autoplay must not
    // pull someone away from product information or the estimate form.
    if (restartAutoplay) thumbnails[activeIndex].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    if (restartAutoplay) startAutoplay();
  }

  function startAutoplay() {
    window.clearInterval(autoplayTimer);
    if (isLocalPreview) return;
    autoplayTimer = window.setInterval(() => showSlide(activeIndex + 1), 6500);
  }

  previousButton?.addEventListener("click", () => showSlide(activeIndex - 1, true));
  nextButton?.addEventListener("click", () => showSlide(activeIndex + 1, true));
  gallery.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showSlide(activeIndex - 1, true);
    if (event.key === "ArrowRight") showSlide(activeIndex + 1, true);
  });
  gallery.addEventListener("mouseenter", () => window.clearInterval(autoplayTimer));
  gallery.addEventListener("mouseleave", startAutoplay);
  gallery.addEventListener("focusin", () => window.clearInterval(autoplayTimer));
  gallery.addEventListener("focusout", startAutoplay);

  showSlide(0);
  startAutoplay();
});

const sections = [...document.querySelectorAll("main section[id], header[id]")];

function updateActiveNav() {
  const scrollPosition = window.scrollY + 130;
  let currentId = "home";

  sections.forEach((section) => {
    if (section.offsetTop <= scrollPosition) {
      currentId = section.id;
    }
  });

  navLinks.forEach((link) => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === `#${currentId}`
    );
  });
}

window.addEventListener("scroll", updateActiveNav, { passive: true });
updateActiveNav();

const filterButtons = document.querySelectorAll(".project-filters button");
const projectCards = document.querySelectorAll(".project-card");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    projectCards.forEach((card) => {
      const match = selected === "all" || card.dataset.category === selected;
      card.classList.toggle("hidden", !match);
    });
  });
});

// Make the complete lead form available on every internal page.
if (!isHomePage && !isPrivacyPage && !document.querySelector("#estimate-form")) {
  const globalEstimateSection = document.createElement("section");
  globalEstimateSection.className = "global-estimate-section";
  globalEstimateSection.id = "contact";
  globalEstimateSection.innerHTML = `
    <div class="container global-estimate-wrap">
      <aside class="estimate-card" aria-label="Free estimate form">
        <h2>Get Your Free Estimate</h2>
        <p>Fast, Easy & No Obligation</p>
        <form id="estimate-form" action="https://formspree.io/f/maqrzbol" method="POST">
          <label><span class="sr-only">Full name</span><input type="text" name="name" placeholder="Full Name*" autocomplete="name" required /></label>
          <label><span class="sr-only">Phone number</span><input type="tel" name="phone" placeholder="Phone Number*" autocomplete="tel" inputmode="tel" required /></label>
          <label><span class="sr-only">Email</span><input type="email" name="email" placeholder="Email*" autocomplete="email" required /></label>
          <label>
            <span class="sr-only">Service needed</span>
            <select name="service" required>
              <option value="">Service Needed*</option>
              <option>Roofing</option><option>Remodeling</option><option>Kitchen Remodeling</option>
              <option>Bathroom Remodeling</option><option>Water Damage Mitigation</option>
              <option>Insurance Claims</option><option>Flooring</option><option>Painting</option>
              <option>Drywall</option><option>Siding</option><option>Carpentry</option>
              <option>Fencing</option><option>Concrete</option><option>Commercial</option><option>Other</option>
            </select>
          </label>
          <label><span class="sr-only">Project address</span><input type="text" name="address" placeholder="Project Address (Optional)" autocomplete="street-address" /></label>
          <button class="btn btn-gold btn-full" type="submit">Get Free Estimate →</button>
          <small class="privacy">🔒 We respect your privacy. <a href="privacy.html">Privacy notice</a>.</small>
          <p class="form-message" role="status" aria-live="polite"></p>
        </form>
      </aside>
    </div>
  `;
  const main = document.querySelector("main");
  if (main) main.appendChild(globalEstimateSection);
}

// Complete static pages keep their form at its authored position.
// Moving it leaves an empty lower section and can duplicate the estimate ID.
const pageMain = document.querySelector("main");
const pageHero = pageMain?.querySelector(".city-hero, .local-hero, .seo-hero, .trade-hero, .service-hero, .hero");
const heroContainer = pageHero?.querySelector(".container");
const estimateAnchor = document.querySelector("#estimate-form");
const pageEstimateForm = estimateAnchor?.matches("form") ? estimateAnchor : estimateAnchor?.querySelector("form");
const hasLeadEstimateReviewsLayout = Boolean(document.querySelector("[data-estimate-reviews-layout='true']"));
// The final page-owned imagery pass owns a post-hero lead layout. Retain the
// legacy conversion only for an older page that lacks that durable wrapper;
// otherwise moving the form back into the hero would split it from reviews.
if (!hasLeadEstimateReviewsLayout && !document.body.classList.contains("complete-page") && !document.body.classList.contains("roofing-location-page") && heroContainer && !pageHero.querySelector(".estimate-card") && pageEstimateForm) {
  const existingCard = pageEstimateForm.closest(".estimate-card");
  const card = existingCard || document.createElement("aside");
  if (!existingCard) {
    card.className = "estimate-card";
    card.setAttribute("aria-label", "Free estimate form");
    card.innerHTML = "<h2>Get Your Free Estimate</h2><p>Fast, Easy &amp; No Obligation</p>";
    pageEstimateForm.id = "estimate-form";
    pageEstimateForm.classList.remove("estimate-form");
    card.appendChild(pageEstimateForm);
    const oldEstimateSection = pageEstimateForm.closest(".local-form");
    if (oldEstimateSection?.id === "estimate-form") oldEstimateSection.removeAttribute("id");
  }
  const globalSection = card.closest(".global-estimate-section");
  const heroCopy = document.createElement("div");
  heroCopy.className = "global-hero-copy";
  while (heroContainer.firstChild) heroCopy.appendChild(heroContainer.firstChild);
  heroContainer.classList.add("global-estimate-hero");
  heroContainer.appendChild(heroCopy);
  heroContainer.appendChild(card);
  if (globalSection) globalSection.remove();
  if (!document.querySelector("#contact")) card.id = "contact";
}

// On the homepage, present the existing reviews beside the existing estimate form.
// Moving the node preserves its wording, source links, rating, and interaction behavior.
if (isHomePage) {
  const homepageReviewsMount = document.querySelector("[data-homepage-reviews]");
  const homepageReviewsSection = document.querySelector(".reviews-section");
  if (homepageReviewsMount && homepageReviewsSection && !homepageReviewsMount.contains(homepageReviewsSection)) {
    const gallery = homepageReviewsMount.querySelector("[data-page-owned-gallery]");
    if (gallery) homepageReviewsMount.insertBefore(homepageReviewsSection, gallery);
    else homepageReviewsMount.append(homepageReviewsSection);
  }
}

// Archived portfolio photos are not inserted into current concept galleries.
// Track high-intent lead actions across every page.
document.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || typeof gtag !== "function") return;

  const href = link.getAttribute("href") || "";
  const eventDetails = {
    link_text: link.textContent.trim().replace(/\s+/g, " ").slice(0, 100),
    link_url: link.href,
    page_path: window.location.pathname
  };

  if (href.startsWith("tel:")) {
    event.preventDefault();
    let callOpened = false;
    const openCallLink = () => {
      if (callOpened) return;
      callOpened = true;
      window.location.href = link.href;
    };

    gtag("event", "click_phone", {
      ...eventDetails,
      transport_type: "beacon",
      event_callback: openCallLink
    });

    window.setTimeout(openCallLink, 350);
    return;
  }

  if (
    href === "#estimate-form" ||
    href === "#contact" ||
    href.includes("index.html#estimate-form") ||
    link.closest(".hero-actions, .contact-actions, .trade-cta")
  ) {
    gtag("event", "begin_lead", {
      ...eventDetails,
      event_category: "Lead CTA"
    });
  }
});

// Resize and compress project photos in the browser before upload.
async function optimizeProjectPhoto(file) {
  if (!file.type.startsWith("image/")) return file;

  let source;
  let sourceUrl;
  try {
    if ("createImageBitmap" in window) {
      source = await createImageBitmap(file, { imageOrientation: "from-image" });
    } else {
      sourceUrl = URL.createObjectURL(file);
      source = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = sourceUrl;
      });
    }

    const maxDimension = 2000;
    const scale = Math.min(1, maxDimension / Math.max(source.width, source.height));
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.round(source.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d", { alpha: false }).drawImage(source, 0, 0, width, height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error("Image conversion failed")),
        "image/jpeg",
        0.82
      );
    });

    const baseName = file.name.replace(/\.[^.]+$/, "") || "project-photo";
    return new File([blob], `${baseName}-optimized.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now()
    });
  } catch (error) {
    // Keep the original when a browser cannot decode a newer image format.
    return file;
  } finally {
    if (source?.close) source.close();
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  }
}

document.querySelectorAll('form[action*="formspree.io"]').forEach((form) => {
  form.enctype = "multipart/form-data";

  if (!form.querySelector('input[type="file"]')) {
    const photoField = document.createElement("label");
    photoField.className = "photo-upload-field";
    photoField.innerHTML = `
      <span>${formCopy.photoLabel} <small>${formCopy.optional}</small></span>
      <input type="file" name="project_photos" accept="image/*" multiple />
      <small class="photo-upload-help">${formCopy.photoHelp}</small>
    `;

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) form.insertBefore(photoField, submitButton);
    else form.appendChild(photoField);
  }

  // Lead-layout pages already reuse the full factual review section beside the
  // form. Do not add a second compact review card there.
  if (!isHomePage && !form.closest("[data-estimate-reviews-layout='true']")) {
    const reviewCard = document.createElement("aside");
    reviewCard.className = "form-review-card";
    reviewCard.setAttribute("aria-label", "Customer review");
    reviewCard.innerHTML = `
      <p class="eyebrow gold">Real Customer Review</p>
      <div class="form-review-rating"><strong>5.0</strong><span>★★★★★</span></div>
      <p class="form-review-count">Google rating · 39 reviews · Checked Nov. 10, 2026</p>
      <blockquote>“Fair price for great work. Definitely recommend them for general repairs and maintenance.”</blockquote>
      <p class="form-review-author">— Nextdoor Neighbor, Grand Prairie, TX</p>
      <a class="btn btn-outline-light" href="reviews.html">Read More Reviews →</a>
    `;

    const localGrid = form.closest(".local-grid");
    const globalWrap = form.closest(".global-estimate-wrap");

    if (localGrid && !localGrid.querySelector(".form-review-card")) {
      const reviewColumn = localGrid.firstElementChild;
      reviewColumn?.appendChild(reviewCard);
      reviewColumn?.classList.add("form-review-column");
    } else if (globalWrap && !globalWrap.querySelector(".form-review-card")) {
      globalWrap.insertBefore(reviewCard, form.closest(".estimate-card") || form);
    }
  }

  let formMessage = form.querySelector(".form-message");
  if (!formMessage) {
    formMessage = document.createElement("p");
    formMessage.className = "form-message";
    formMessage.setAttribute("role", "status");
    formMessage.setAttribute("aria-live", "polite");
    form.appendChild(formMessage);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const originalText = submitButton?.textContent || "Submit";
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = formCopy.optimizing;
    }
    formMessage.textContent = formCopy.preparing;

    try {
      const formData = new FormData(form);
      const photoInput = form.querySelector('input[type="file"]');
      const photos = [...(photoInput?.files || [])];
      formData.delete("project_photos");

      if (photos.length) {
        const optimizedPhotos = [];
        for (let index = 0; index < photos.length; index += 1) {
          if (submitButton) {
            submitButton.textContent = formCopy.optimizingOne(index + 1, photos.length);
          }
          optimizedPhotos.push(await optimizeProjectPhoto(photos[index]));
        }
        optimizedPhotos.forEach((photo) => formData.append("project_photos", photo, photo.name));
      }

      if (submitButton) submitButton.textContent = formCopy.sending;
      formMessage.textContent = formCopy.sendingRequest;

      const response = await fetch(form.action, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" }
      });

      if (!response.ok) throw new Error("Submission failed");

      formMessage.textContent = formCopy.success;
      form.reset();

      if (typeof gtag === "function") {
        gtag("event", "generate_lead", {
          event_category: "Estimate Form",
          event_label: "Website Estimate Request"
        });
      }
    } catch (error) {
      formMessage.textContent = formCopy.error;
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    }
  });
});

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

// Add the complete footer to every service page
if (!isHomePage) {
  const existingFooter = document.querySelector("footer");

  if (existingFooter && !existingFooter.hasAttribute("data-complete-footer")) {
    existingFooter.outerHTML = `
      <footer class="site-footer">
        <div class="container footer-grid">
          <div class="footer-brand">
            <a class="brand" href="index.html">
              <span class="brand-moon" aria-hidden="true"></span>
              <span class="brand-copy">
                <strong>LUNA</strong>
                <small>GENERAL CONTRACTORS</small>
                <em>Roofing • Remodeling • Restoration</em>
              </span>
            </a>

            <p>
              Quality construction and restoration for homes and
              businesses across Dallas–Fort Worth.
            </p>

            <small>
              © <span id="footer-year"></span> Luna General Contractors.
              All rights reserved.
            </small>
          </div>

          <div>
            <h3>Services</h3>
            <a href="roofing.html">Roofing</a>
            <a href="kitchens.html">Kitchens</a>
            <a href="bathrooms.html">Bathrooms</a>
            <a href="flooring.html">Flooring</a>
            <a href="mitigation.html">Mitigation</a>
            <a href="insurance-claims.html">Insurance Claims</a>
            <a href="painting.html">Painting</a>
            <a href="drywall.html">Drywall</a>
            <a href="siding.html">Siding</a>
            <a href="carpentry.html">Carpentry</a>
            <a href="fencing.html">Fencing</a>
            <a href="commercial.html">Commercial</a>
          </div>

          <div>
            <h3>Company</h3>
            <a href="index.html#about">About Us</a>
            <a href="projects.html">Projects</a>
            <a href="reviews.html">Reviews</a>
            <a href="es.html" lang="es">Español</a>
            <a href="index.html#estimate-form">Contact</a>
          </div>

          <div>
            <h3>Service Areas</h3>
            <a href="service-areas.html">View All Service Areas</a>
            <a href="articles.html">Resources</a>
            <a href="dallas.html">Dallas, TX</a>
            <a href="fort-worth.html">Fort Worth, TX</a>
            <a href="midlothian.html">Midlothian, TX</a>
            <a href="mansfield.html">Mansfield, TX</a>
            <a href="arlington.html">Arlington, TX</a>
            <a href="grand-prairie.html">Grand Prairie, TX</a>
            <a href="keller.html">Keller, TX</a>
            <a href="irving.html">Irving, TX</a>
            <a href="lewisville.html">Lewisville, TX</a>
          </div>

          <div>
            <h3>Contact</h3>
            <a href="tel:+18177845998">☎ (817) 784-5998</a>
            <a href="#estimate-form" aria-label="Open the online estimate form">
              Request Online
            </a>
            <a href="https://www.google.com/maps/search/?api=1&amp;query=Luna%20General%20Contractors%2C%204906%20Red%20River%20Trail%2C%20Grand%20Prairie%2C%20TX%2075052" target="_blank" rel="noopener noreferrer">View Our Google Profile</a>
            <span>⌖ Dallas–Fort Worth, TX</span>
            <span>English · <a href="es.html" lang="es">Español</a></span>
          </div>
        </div>
      </footer>
    `;

    const footerYear = document.querySelector("#footer-year");
    if (footerYear) {
      footerYear.textContent = new Date().getFullYear();
    }
  }
}

document.querySelectorAll("[data-footer-year]").forEach((node) => {
  node.textContent = new Date().getFullYear();
});

// Load offscreen photographs in local full-page reviews; production keeps lazy loading.
if (isLocalPreview) {
  const reviewImages = [...document.images];
  reviewImages.forEach((img) => {
    img.loading = "eager";
    img.decoding = "sync";
  });
  document.body.dataset.localReview = "true";
  Promise.all([document.fonts.ready, ...reviewImages.map((img) => img.decode().catch(() => {}))])
    .then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      document.body.dataset.reviewReady = "true";
    })));
}

// Make the mobile phone action explicit instead of relying on an icon alone.
const floatingCall = document.querySelector(".floating-call");
if (floatingCall) {
  floatingCall.dataset.label = isSpanishPage ? "Llamar ahora" : "Call now";

  // On narrow screens, lift the fixed call action only while it would cover
  // the per-page gallery controls. This keeps both controls operable without
  // reserving blank space throughout every page.
  let floatingCallFrame = 0;
  const placeFloatingCall = () => {
    floatingCallFrame = 0;
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    // Audit Dec. 7, 2026: the hero already shows full-width call and estimate
    // buttons, so keep the floating call hidden while they are on screen instead
    // of covering "Get My Free Estimate".
    const heroActions = mobile ? [...document.querySelectorAll(".hero-actions")] : [];
    if (heroActions.some(actions => {
      const bounds = actions.getBoundingClientRect();
      return bounds.height > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight;
    })) {
      floatingCall.style.removeProperty("--gallery-controls-clearance");
      floatingCall.style.visibility = "hidden";
      floatingCall.setAttribute("aria-hidden", "true");
      return;
    }
    const controls = [...document.querySelectorAll("[data-page-owned-gallery-controls]")];
    const galleries = [...document.querySelectorAll("[data-page-owned-gallery]")];
    const blockers = [...controls, ...galleries];
    if (!mobile || !blockers.length) {
      floatingCall.style.removeProperty("--gallery-controls-clearance");
      floatingCall.style.removeProperty("visibility");
      floatingCall.removeAttribute("aria-hidden");
      return;
    }
    const rect = floatingCall.getBoundingClientRect();
    const baseBottom = 18;
    const baseTop = window.innerHeight - baseBottom - rect.height;
    const baseRight = window.innerWidth - 18;
    let clearance = 0;
    for (const blocker of blockers) {
      const bounds = blocker.getBoundingClientRect();
      const overlapsHorizontally = bounds.left < baseRight && bounds.right > baseRight - rect.width;
      const overlapsVertically = bounds.bottom > baseTop && bounds.top < window.innerHeight - baseBottom;
      if (overlapsHorizontally && overlapsVertically) {
        clearance = Math.max(clearance, Math.ceil(window.innerHeight - bounds.top + 12 - baseBottom));
      }
    }
    const maxVisibleClearance = Math.max(0, Math.floor(window.innerHeight - baseBottom - rect.height));
    if (clearance > maxVisibleClearance) {
      // If a gallery reaches the top of the viewport there is no safe place for
      // a fixed call action. Hide it temporarily rather than covering a photo.
      floatingCall.style.setProperty("--gallery-controls-clearance", `${maxVisibleClearance}px`);
      floatingCall.style.visibility = "hidden";
      floatingCall.setAttribute("aria-hidden", "true");
    } else {
      floatingCall.style.removeProperty("visibility");
      floatingCall.removeAttribute("aria-hidden");
      if (clearance > 0) floatingCall.style.setProperty("--gallery-controls-clearance", `${clearance}px`);
      else floatingCall.style.removeProperty("--gallery-controls-clearance");
    }
  };
  const scheduleFloatingCall = () => {
    if (!floatingCallFrame) floatingCallFrame = window.requestAnimationFrame(placeFloatingCall);
  };
  window.addEventListener("resize", scheduleFloatingCall);
  window.addEventListener("scroll", scheduleFloatingCall, { passive: true });
  window.addEventListener("load", scheduleFloatingCall, { once: true });
  scheduleFloatingCall();
}

// Respect links to existing sections, including product and estimate anchors.
window.addEventListener("load", () => {
  updateAnchorOffset();
  const hash = window.location.hash;
  const intentionalSection = hash && document.getElementById(hash.slice(1));
  if (intentionalSection) {
    intentionalSection.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
});

