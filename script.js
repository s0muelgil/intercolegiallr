(async () => {
  "use strict";

  const siteContent = await fetch("/content.json", { cache: "no-store" }).then((response) => { if (!response.ok) throw new Error("content.json unavailable"); return response.json(); }).catch(() => ({ pages: {}, contacts: {}, heroSlides: [], faqs: [] }));
  const body = document.body;
  const menuBtn = document.getElementById("menuBtn");
  const navPanel = document.getElementById("navPanel");
  const navBackdrop = document.getElementById("navBackdrop");
  const navClose = document.getElementById("navClose");
  const backButton = document.getElementById("backBtn");
  const toTopButton = document.getElementById("toTopBtn");
  const pageViews = [...document.querySelectorAll("[data-page]")];
  const pageLinks = [...document.querySelectorAll("[data-page-link]")];
  let lastFocusedElement = null;

  function setMenuState(open) {
    if (!menuBtn || !navPanel || !navBackdrop) return;
    const isOpen = Boolean(open);
    menuBtn.classList.toggle("open", isOpen);
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
    navPanel.classList.toggle("open", isOpen);
    navPanel.setAttribute("aria-hidden", String(!isOpen));
    navBackdrop.classList.toggle("open", isOpen);
    navBackdrop.setAttribute("aria-hidden", String(!isOpen));
    body.classList.toggle("menu-is-open", isOpen);
    if (isOpen) {
      lastFocusedElement = document.activeElement;
      window.setTimeout(() => navPanel.querySelector("a, button")?.focus(), 80);
    } else if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  menuBtn?.addEventListener("click", () => setMenuState(!navPanel?.classList.contains("open")));
  navBackdrop?.addEventListener("click", () => setMenuState(false));
  navClose?.addEventListener("click", () => setMenuState(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenuState(false);
    if (event.key !== "Tab" || !navPanel?.classList.contains("open")) return;
    const focusable = [...navPanel.querySelectorAll("a, button")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function getPageFromUrl() {
    const pathname = window.location.pathname.replace(/\/+$/, "");
    const route = pathname.split("/").pop();
    if (pageViews.some((view) => view.dataset.page === route)) return route;
    return new URLSearchParams(window.location.search).get("page") || "";
  }

  function updateMeta(name, content, property = false) {
    if (!content) return;
    const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
    const tag = document.querySelector(selector);
    if (tag) tag.setAttribute("content", content);
  }

  function formatPhone(value) {
    const digits = String(value || "").replace(/\D/g, "");
    const local = digits.length > 10 ? digits.slice(-10) : digits;
    return local.length === 10 ? `(${local.slice(0,3)}) ${local.slice(3,6)}-${local.slice(6)}` : digits;
  }

  function applySiteContent(page) {
    const key = page || "home";
    const seo = siteContent.pages?.[key] || siteContent.pages?.home;
    const origin = (siteContent.siteOrigin || window.location.origin).replace(/\/$/, "");
    if (seo) {
      document.title = seo.title;
      updateMeta("description", seo.description);
      updateMeta("og:title", seo.title, true);
      updateMeta("og:description", seo.description, true);
      updateMeta("og:url", `${origin}${page ? `/${page}/` : "/"}`, true);
      updateMeta("og:image", `${origin}/assets/galeria/partido-desde-gradas-1.webp`, true);
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) canonical.href = `${origin}${page ? `/${page}/` : "/"}`;
    }
    const contacts = siteContent.contacts || {};
    const whatsapp = String(contacts.whatsapp || "18093609604").replace(/\D/g, "");
    for (const link of document.querySelectorAll('[data-contact="whatsapp"]')) link.href = `https://wa.me/${whatsapp}`;
    for (const kind of ["phone", "phoneAlternate"]) {
      const digits = String(contacts[kind] || "").replace(/\D/g, "");
      for (const link of document.querySelectorAll(`[data-contact="${kind}"]`)) link.href = `tel:+${digits}`;
      for (const label of document.querySelectorAll(`[data-contact-text="${kind}"]`)) label.textContent = formatPhone(digits);
    }
    for (const link of document.querySelectorAll('[data-contact="email"]')) link.href = `mailto:${contacts.email || ""}`;
    for (const link of document.querySelectorAll('[data-contact="instagram"]')) link.href = contacts.instagram || "#";
    const faqList = document.getElementById("faqList");
    if (faqList && siteContent.faqs?.length) {
      faqList.innerHTML = siteContent.faqs.map((item) => `<details class="faq-item"><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("");
      const schema = document.querySelector('script[data-schema="faq"]');
      if (schema) schema.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: siteContent.faqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) });
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[char]));
  }

  function updatePage(page, { push = false } = {}) {
    const validPage = pageViews.some((view) => view.dataset.page === page) ? page : "";
    body.classList.toggle("page-active", Boolean(validPage));
    pageViews.forEach((view) => {
      const active = Boolean(validPage) && view.dataset.page === validPage;
      view.classList.toggle("is-active", active);
      view.setAttribute("aria-hidden", String(!active));
    });
    pageLinks.forEach((link) => link.classList.toggle("is-current", link.dataset.pageLink === validPage));
    applySiteContent(validPage);
    if (push) {
      const target = validPage ? `/${encodeURIComponent(validPage)}/` : "/";
      window.history.pushState({ page: validPage }, "", target);
    }
    setMenuState(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  pageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const page = link.dataset.pageLink;
      if (!page || !pageViews.some((view) => view.dataset.page === page)) return;
      event.preventDefault();
      updatePage(page, { push: true });
    });
  });
  document.querySelectorAll("[data-home-link], #homeBtn").forEach((link) => {
    link.addEventListener("click", (event) => {
      const atHomePath = window.location.pathname === "/" || window.location.pathname === "/index.html";
      if (!atHomePath) return;
      event.preventDefault();
      updatePage("", { push: body.classList.contains("page-active") });
    });
  });
  backButton?.addEventListener("click", () => {
    if (window.history.length > 1) window.history.back();
    else updatePage("");
  });
  window.addEventListener("popstate", () => updatePage(getPageFromUrl()));
  updatePage(getPageFromUrl());

  const mainNav = document.querySelector(".nav");
  const updateScrollState = () => mainNav?.classList.toggle("scrolled", window.scrollY > 18);
  const updateTopButton = () => toTopButton?.classList.toggle("visible", window.scrollY > 420);
  window.addEventListener("scroll", updateScrollState, { passive: true });
  window.addEventListener("scroll", updateTopButton, { passive: true });
  updateScrollState();
  updateTopButton();
  toTopButton?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const heroImages = siteContent.heroSlides?.length ? siteContent.heroSlides.map((slide) => ({ ...slide, src: slide.src.startsWith("/") ? slide.src : `/${slide.src}` })) : [
    { src: "/assets/galeria/partido-desde-gradas-1.webp", caption: "La pasión llena el coliseo", subcaption: "Baloncesto escolar y comunidad en La Romana" },
    { src: "/assets/galeria/partido-tiro-libre.webp", caption: "Cada partido cuenta", subcaption: "Baloncesto escolar y comunidad" },
  ];
  const carousel = document.querySelector(".hero");
  const carouselMain = document.getElementById("heroCarouselMain");
  const carouselPeek = document.getElementById("heroCarouselPeek");
  const heroCaption = document.getElementById("heroCaption");
  const heroSubcaption = document.getElementById("heroSubcaption");
  const nextButton = document.querySelector("[data-carousel-next]");
  const prevButton = document.querySelector("[data-carousel-prev]");
  let currentSlide = 0;
  let carouselTimer;
  let captionTimer;
  let isAnimating = false;

  function updateCaption(index) {
    const active = heroImages[index];
    if (!heroCaption || !active) return;
    heroCaption.classList.add("is-changing");
    heroSubcaption?.classList.add("is-changing");
    window.clearTimeout(captionTimer);
    captionTimer = window.setTimeout(() => {
      heroCaption.textContent = active.caption || "";
      if (heroSubcaption) heroSubcaption.textContent = active.subcaption || "";
      heroCaption.classList.remove("is-changing");
      heroSubcaption?.classList.remove("is-changing");
    }, 160);
  }

  function setPeekImage(index) {
    if (!carouselPeek) return;
    const nextImage = heroImages[(index + 1) % heroImages.length];
    carouselPeek.style.backgroundImage = `url('${nextImage.src}')`;
  }

  function goToSlide(index) {
    if (!carouselMain || !carouselPeek || heroImages.length < 2 || isAnimating) return;
    isAnimating = true;
    const nextIndex = (index + heroImages.length) % heroImages.length;

    carouselPeek.classList.add("is-expanding");
    carouselMain.classList.add("is-fading");

    window.setTimeout(() => {
      carouselMain.style.backgroundImage = `url('${heroImages[nextIndex].src}')`;
      carouselMain.classList.remove("is-fading");

      carouselPeek.classList.add("is-instant");
      carouselPeek.classList.remove("is-expanding");
      setPeekImage(nextIndex);
      // Force reflow so the instant reset applies before re-enabling transitions.
      void carouselPeek.offsetWidth;
      carouselPeek.classList.remove("is-instant");

      currentSlide = nextIndex;
      updateCaption(currentSlide);
      isAnimating = false;
    }, 560);
  }

  function prevSlide() {
    if (!carouselMain || heroImages.length < 2 || isAnimating) return;
    isAnimating = true;
    const prevIndex = (currentSlide - 1 + heroImages.length) % heroImages.length;
    carouselMain.classList.add("is-fading");
    window.setTimeout(() => {
      carouselMain.style.backgroundImage = `url('${heroImages[prevIndex].src}')`;
      carouselMain.classList.remove("is-fading");
      currentSlide = prevIndex;
      updateCaption(currentSlide);
      setPeekImage(currentSlide);
      isAnimating = false;
    }, 300);
  }

  function stopCarousel() {
    window.clearInterval(carouselTimer);
  }
  function restartCarousel() {
    stopCarousel();
    if (heroImages.length < 2) return;
    carouselTimer = window.setInterval(() => {
      if (!document.hidden) goToSlide(currentSlide + 1);
    }, 6000);
  }
  nextButton?.addEventListener("click", () => { goToSlide(currentSlide + 1); restartCarousel(); });
  prevButton?.addEventListener("click", () => { prevSlide(); restartCarousel(); });
  carouselPeek?.addEventListener("click", () => { goToSlide(currentSlide + 1); restartCarousel(); });
  carousel?.addEventListener("mouseenter", stopCarousel);
  carousel?.addEventListener("mouseleave", restartCarousel);
  carousel?.addEventListener("focusin", stopCarousel);
  carousel?.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) restartCarousel();
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stopCarousel() : restartCarousel());
  setPeekImage(currentSlide);
  restartCarousel();

  document.querySelectorAll("[data-bio-toggle]").forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const block = toggle.closest("[data-bio-block]");
      const extra = block?.querySelector(".bio-block-extra");
      if (!block || !extra) return;
      const label = toggle.querySelector(".bio-toggle-label");
      const expanded = block.classList.toggle("is-expanded");
      toggle.setAttribute("aria-expanded", String(expanded));
      if (label) label.textContent = expanded ? "Ver menos" : "Ver más";
      if (expanded) {
        extra.style.maxHeight = `${extra.scrollHeight}px`;
        window.setTimeout(() => { if (block.classList.contains("is-expanded")) extra.style.maxHeight = "none"; }, 600);
      } else {
        extra.style.maxHeight = `${extra.scrollHeight}px`;
        void extra.offsetHeight;
        extra.style.maxHeight = "0px";
        block.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  const galleryItems = [...document.querySelectorAll(".gallery-item")];
  const galleryLoadMore = document.getElementById("galleryLoadMore");
  const GALLERY_BATCH = 8;
  let galleryVisibleCount = GALLERY_BATCH;

  function applyGalleryPaging(filter) {
    const matching = galleryItems.filter((item) => {
      const editions = (item.dataset.edition || "").split(/\s+/);
      return filter === "all" || editions.includes(filter);
    });
    matching.forEach((item, index) => {
      item.classList.toggle("is-paged-hidden", index >= galleryVisibleCount);
    });
    if (galleryLoadMore) galleryLoadMore.hidden = matching.length <= galleryVisibleCount;
  }

  galleryLoadMore?.addEventListener("click", () => {
    galleryVisibleCount += GALLERY_BATCH;
    const activeFilterBtn = document.querySelector("[data-gallery-filter].is-active");
    applyGalleryPaging(activeFilterBtn?.dataset.galleryFilter || "all");
  });

  const galleryEmpty = document.getElementById("galleryEmpty");
  const galleryEmptyKicker = document.getElementById("galleryEmptyKicker");
  const galleryEmptyTitle = document.getElementById("galleryEmptyTitle");
  const galleryEmptyMessage = document.getElementById("galleryEmptyMessage");
  document.querySelectorAll("[data-gallery-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.galleryFilter;
      document.querySelectorAll("[data-gallery-filter]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      galleryVisibleCount = GALLERY_BATCH;
      let visibleCount = 0;
      galleryItems.forEach((item) => {
        const editions = (item.dataset.edition || "").split(/\s+/);
        const visible = filter === "all" || editions.includes(filter);
        item.classList.toggle("is-hidden", !visible);
        if (visible) visibleCount += 1;
      });
      if (galleryEmpty) {
        const comingSoon = filter === "2026" && visibleCount === 0;
        galleryEmpty.hidden = visibleCount > 0;
        galleryEmpty.classList.toggle("is-coming-soon", comingSoon);
        if (galleryEmptyKicker) {
          galleryEmptyKicker.hidden = !comingSoon;
          galleryEmptyKicker.textContent = comingSoon ? "Edición 2026" : "";
        }
        if (galleryEmptyTitle) {
          galleryEmptyTitle.textContent = comingSoon ? "Próximamente" : "";
        }
        if (galleryEmptyMessage) {
          galleryEmptyMessage.textContent = comingSoon
            ? "Pronto colocaremos el material de esta edición. ¡Gracias por la comprensión!"
            : "No hay fotografías oficiales publicadas para este filtro.";
        } else {
          galleryEmpty.textContent = comingSoon
            ? "Próximamente. Pronto colocaremos el material de esta edición. ¡Gracias por la comprensión!"
            : "No hay fotografías oficiales publicadas para este filtro.";
        }
      }
      applyGalleryPaging(filter);
    });
  });
  applyGalleryPaging("all");

  function connectForm(formId, statusId, messageBuilder) {
    const form = document.getElementById(formId);
    const status = document.getElementById(statusId);
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        if (status) {
          status.textContent = "Completa los campos requeridos para continuar.";
          status.className = "form-status error";
        }
        form.reportValidity();
        return;
      }
      const values = new FormData(form);
      const message = messageBuilder(values);
      const whatsapp = String(siteContent.contacts?.whatsapp || "18093609604").replace(/\D/g, "");
      const popup = window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      if (status) {
        status.textContent = popup ? "Se abrió WhatsApp con tu solicitud preparada." : "Tu navegador bloqueó la ventana. Usa el botón de WhatsApp.";
        status.className = `form-status ${popup ? "success" : "error"}`;
      }
    });
  }

  connectForm("registrationForm", "formStatus", (values) => [
    "Solicitud de inscripción - Copa Intercolegial de Baloncesto Navideño",
    `Centro: ${values.get("centro")}`,
    `Entrenador/encargado: ${values.get("entrenador")}`,
    `Teléfono: ${values.get("telefono")}`,
    `Mensaje: ${values.get("mensaje") || "No especificado"}`,
  ].join("\n"));
  connectForm("contactForm", "contactStatus", (values) => [
    "Consulta desde la web - Copa Intercolegial de Baloncesto Navideño",
    `Nombre: ${values.get("nombre")}`,
    `Correo: ${values.get("correo")}`,
    `Consulta: ${values.get("consulta")}`,
  ].join("\n"));

  const year = document.getElementById("currentYear");
  if (year) year.textContent = String(new Date().getFullYear());

  const revealTargets = document.querySelectorAll("main > section, .legacy-step, .cards article, .rule-box, .contact-cards a, .sponsor-slot");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealTargets.forEach((element) => element.classList.add("reveal-ready"));
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("reveal-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealTargets.forEach((element) => observer.observe(element));
  }

  // Image lightbox (biografía y galería)
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  const lightboxCount = document.getElementById("lightboxCount");
  let lightboxLastFocused = null;
  let lightboxSequence = [];
  let lightboxIndex = 0;
  let touchStartX = 0;

  function getLightboxSequence(imgEl) {
    if (imgEl.closest(".gallery-item")) {
      return galleryItems.filter((item) => !item.classList.contains("is-hidden") && !item.classList.contains("is-paged-hidden")).map((item) => item.querySelector("img")).filter(Boolean);
    }
    return [...document.querySelectorAll(".bio-block-media img, .legacy-media img")];
  }

  function showLightboxImage(imgEl) {
    if (!lightbox || !lightboxImg || !imgEl) return;
    lightboxImg.src = imgEl.dataset.full || imgEl.currentSrc || imgEl.src;
    lightboxImg.alt = imgEl.alt || "";
    const figCaption = imgEl.closest("figure")?.querySelector("figcaption");
    const captionTitle = figCaption?.querySelector("strong")?.textContent;
    const captionSub = figCaption?.querySelector("span")?.textContent;
    const caption = captionTitle ? [captionTitle, captionSub].filter(Boolean).join(" · ") : (figCaption?.textContent || imgEl.alt || "");
    if (lightboxCaption) lightboxCaption.textContent = caption;
    if (lightboxCount) lightboxCount.textContent = lightboxSequence.length > 1 ? `${lightboxIndex + 1} de ${lightboxSequence.length}` : "";
    const hasMultiple = lightboxSequence.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !hasMultiple;
    if (lightboxNext) lightboxNext.hidden = !hasMultiple;
  }

  function openLightbox(imgEl) {
    if (!lightbox || !lightboxImg) return;
    lightboxSequence = getLightboxSequence(imgEl);
    lightboxIndex = Math.max(0, lightboxSequence.indexOf(imgEl));
    showLightboxImage(lightboxSequence[lightboxIndex] || imgEl);
    lightboxLastFocused = document.activeElement;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    body.classList.add("menu-is-open");
    lightboxClose?.focus();
  }

  function moveLightbox(direction) {
    if (lightboxSequence.length < 2) return;
    lightboxIndex = (lightboxIndex + direction + lightboxSequence.length) % lightboxSequence.length;
    showLightboxImage(lightboxSequence[lightboxIndex]);
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    body.classList.remove("menu-is-open");
    if (lightboxImg) lightboxImg.src = "";
    if (lightboxLastFocused && typeof lightboxLastFocused.focus === "function") lightboxLastFocused.focus();
  }

  document.querySelectorAll(".bio-block-media img, .legacy-media img, .gallery-item img").forEach((img) => {
    img.setAttribute("tabindex", "0");
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Ver imagen en grande");
    img.addEventListener("click", () => openLightbox(img));
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(img);
      }
    });
  });

  lightboxClose?.addEventListener("click", closeLightbox);
  lightboxPrev?.addEventListener("click", () => moveLightbox(-1));
  lightboxNext?.addEventListener("click", () => moveLightbox(1));
  lightbox?.addEventListener("touchstart", (event) => { touchStartX = event.changedTouches[0]?.clientX || 0; }, { passive: true });
  lightbox?.addEventListener("touchend", (event) => {
    const delta = (event.changedTouches[0]?.clientX || 0) - touchStartX;
    if (Math.abs(delta) > 45) moveLightbox(delta < 0 ? 1 : -1);
  }, { passive: true });
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (!lightbox?.classList.contains("is-open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
    if (event.key === "Tab") {
      const controls = [lightboxClose, lightboxPrev, lightboxNext].filter((el) => el && !el.hidden);
      if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
    }
  });

  // Cookie consent banner
  const cookieBanner = document.getElementById("cookieBanner");
  const cookieAccept = document.getElementById("cookieAccept");
  const cookieDecline = document.getElementById("cookieDecline");
  const COOKIE_KEY = "copaNavidenaCookieChoice";

  function getCookieChoice() {
    try {
      return window.localStorage.getItem(COOKIE_KEY);
    } catch (error) {
      return null;
    }
  }

  function setCookieChoice(value) {
    try {
      window.localStorage.setItem(COOKIE_KEY, value);
    } catch (error) {
      /* localStorage no disponible */
    }
  }

  if (cookieBanner && !getCookieChoice()) {
    window.setTimeout(() => { cookieBanner.hidden = false; }, 600);
  }
  cookieAccept?.addEventListener("click", () => {
    setCookieChoice("accepted");
    if (cookieBanner) cookieBanner.hidden = true;
  });
  cookieDecline?.addEventListener("click", () => {
    setCookieChoice("declined");
    if (cookieBanner) cookieBanner.hidden = true;
  });
})();