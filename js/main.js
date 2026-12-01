(function () {
  "use strict";

  var SUPPORTED = ["en", "id", "de"];
  var LANG_PATHS = { en: "/", id: "/id/", de: "/de/" };
  var STORAGE_KEY = "irf-lang";
  var html = document.documentElement;
  // Set on the language pages (/, /id/, /de/). The privacy page has none and switches in place.
  var PAGE_LANG = html.getAttribute("data-static-lang");
  var header = document.querySelector(".site-header");

  /* ---------- Helpers ---------- */

  // Create an element with an optional class and text
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // Translation for a key in the given (default: current) language, falling back to English, then to the key
  function t(key, lang) {
    var dict = (window.I18N && window.I18N[lang || html.getAttribute("lang")]) || {};
    var fallback = (window.I18N && window.I18N.en) || {};
    return dict[key] || fallback[key] || key;
  }

  /* ---------- Language ---------- */

  function storageGetKey(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSetKey(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }
  function storageGet() { return storageGetKey(STORAGE_KEY); }
  function storageSet(value) { storageSetKey(STORAGE_KEY, value); }

  function detectLanguage() {
    var fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (SUPPORTED.indexOf(fromUrl) !== -1) return fromUrl;

    var saved = storageGet();
    if (SUPPORTED.indexOf(saved) !== -1) return saved;

    var browser = (navigator.languages || [navigator.language || "en"]);
    for (var i = 0; i < browser.length; i++) {
      var code = String(browser[i]).slice(0, 2).toLowerCase();
      if (code === "in") code = "id"; // legacy code for Indonesian
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    return "en";
  }

  function applyLanguage(lang) {
    var dict = (window.I18N && window.I18N[lang]) || {};
    var fallback = (window.I18N && window.I18N.en) || {};

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var text = dict[key] || fallback[key];
      if (text) el.textContent = text;
    });

    html.setAttribute("lang", lang);

    document.querySelectorAll(".lang-switch [data-lang]").forEach(function (btn) {
      var active = btn.getAttribute("data-lang") === lang;
      if (btn.tagName === "A") {
        if (active) btn.setAttribute("aria-current", "true"); else btn.removeAttribute("aria-current");
      } else {
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      }
    });

    renderNews(lang);
  }

  /* ---------- News & breaking-news pop-up (data in js/news.js) ---------- */

  var NOTICE_KEY = "irf-notice-closed";
  var ICONS = {
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    place: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    language: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'
  };

  // The text of a { en, id, de } object in this language (English if missing)
  function pick(texts, lang) {
    if (!texts) return "";
    return texts[lang] || texts.en || "";
  }

  // Make a link open in a new tab (without giving the new page access to this one)
  function openInNewTab(a, href) {
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
  }

  function formatDate(iso, lang) {
    var d = new Date(iso + "T12:00:00");
    if (isNaN(d)) return iso;
    var locale = { en: "en-GB", id: "id-ID", de: "de-DE" }[lang] || lang;
    return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  }

  // An announcement with "until" (YYYY-MM-DD) is shown through that day (Heidelberg time) and hidden from the next day on
  function isCurrent(item) {
    if (!item.until) return true;
    var today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
    return today <= item.until;
  }

  /* Simple announcement or breaking notice: optional small line, title, text */
  function newsItem(title, text, meta, breaking) {
    var li = el("li", "news-item" + (breaking ? " is-breaking" : ""));
    if (meta) li.appendChild(el("p", "news-meta", meta));
    li.appendChild(el("h3", "", title));
    li.appendChild(el("p", "", text));
    return li;
  }

  /* Brochure pop-up (lightbox), built on first use.
     Closes with the × button, a click outside the image, or Esc. */
  var lightbox = null;
  var lightboxOpener = null;

  function closeLightbox() {
    if (!lightbox || lightbox.root.hidden) return;
    lightbox.root.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lightboxOpener) lightboxOpener.focus();
  }

  function createLightbox() {
    var root = el("div", "lightbox");
    var frame = el("div", "lightbox-frame");
    var img = el("img");
    var close = el("button", "lightbox-close", "×");
    close.type = "button";
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    frame.appendChild(img);
    frame.appendChild(close);
    root.appendChild(frame);
    root.addEventListener("click", function (e) { if (e.target !== img) closeLightbox(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });
    document.body.appendChild(root);
    return { root: root, img: img, close: close };
  }

  function openImage(src, alt, lang) {
    if (!lightbox) lightbox = createLightbox();
    lightbox.img.src = src;
    lightbox.img.alt = alt;
    lightbox.close.setAttribute("aria-label", t("news.brochureClose", lang));
    lightbox.root.setAttribute("aria-label", alt);
    lightboxOpener = document.activeElement;
    lightbox.root.hidden = false;
    document.body.classList.add("lightbox-open");
    lightbox.close.focus();
  }

  function factsList(facts, lang) {
    var ul = el("ul", "news-facts");
    facts.forEach(function (f) {
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "icon");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = ICONS[f.icon] || ICONS.calendar;
      var text = el("span");
      text.appendChild(el("strong", "", pick(f.title, lang)));
      if (f.note) text.appendChild(el("small", "", pick(f.note, lang)));
      var li = el("li");
      li.appendChild(svg);
      li.appendChild(text);
      ul.appendChild(li);
    });
    return ul;
  }

  /* Brochure thumbnail with a button below it; both open the pop-up */
  function brochureMedia(image, lang) {
    var alt = pick(image.alt, lang);
    var open = function () { openImage(image.src, alt, lang); };

    var thumb = el("button", "news-thumb");
    thumb.type = "button";
    thumb.setAttribute("aria-label", alt);
    var img = el("img");
    img.src = image.src;
    img.alt = "";
    img.loading = "lazy";
    thumb.appendChild(img);
    thumb.addEventListener("click", open);

    var btn = el("button", "news-brochure-btn btn btn-outline", t("news.brochure", lang));
    btn.type = "button";
    btn.addEventListener("click", open);

    var media = el("div", "news-media");
    media.appendChild(thumb);
    media.appendChild(btn);
    return media;
  }

  /* Banner across the top of the card: one or more pictures (item.image.slides) that change by themselves
     (4 s still + 1.5 s fade) and can be picked with the numbered buttons below. Links to item.link if there is one. */
  var CAROUSEL_HOLD = 4000;       // ms a picture stays before the next one comes in
  var CAROUSEL_FADE = 1500;       // ms of the automatic fade
  var CAROUSEL_FADE_CLICK = 800;  // ms of the fade after a click on a number
  var carouselStops = [];

  function bannerImage(item, lang) {
    var slides = item.image.slides;
    var banner = el("div", "news-banner");
    var wrap = el(item.link ? "a" : "div", "news-slides");
    if (item.link) openInNewTab(wrap, item.link.href);
    var imgs = slides.map(function (slide) {
      var img = el("img");
      img.src = slide.src;
      img.alt = pick(slide.alt, lang);
      img.loading = "lazy";
      wrap.appendChild(img);
      return img;
    });
    banner.appendChild(wrap);
    if (slides.length < 2) { imgs[0].classList.add("is-active"); return banner; }

    var dots = el("div", "news-dots");
    var buttons = slides.map(function (slide, i) {
      var b = el("button", "news-dot", String(i + 1));
      b.type = "button";
      b.setAttribute("aria-label", t("news.slide", lang) + " " + (i + 1) + "/" + slides.length);
      b.addEventListener("click", function () { show(i, true); start(); });
      dots.appendChild(b);
      return b;
    });
    banner.appendChild(dots);

    var current = 0;
    var timer = null;
    function show(n, manual) {
      current = (n + slides.length) % slides.length;
      // a click fades faster than the automatic change
      banner.style.setProperty("--fade", (manual ? CAROUSEL_FADE_CLICK : CAROUSEL_FADE) + "ms");
      imgs.forEach(function (img, i) {
        img.classList.toggle("is-active", i === current);
        img.setAttribute("aria-hidden", i === current ? "false" : "true");
      });
      buttons.forEach(function (b, i) {
        b.classList.toggle("is-active", i === current);
        if (i === current) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
    }
    function stop() { clearInterval(timer); timer = null; }
    function start() {
      stop();
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer = setInterval(function () { show(current + 1, false); }, CAROUSEL_HOLD + CAROUSEL_FADE);
    }
    // Pause while the visitor points at or focuses the banner
    banner.addEventListener("mouseenter", stop);
    banner.addEventListener("mouseleave", start);
    banner.addEventListener("focusin", stop);
    banner.addEventListener("focusout", start);
    carouselStops.push(stop);

    show(0, false);
    start();
    return banner;
  }

  function linkButton(link, lang) {
    var a = el("a", "btn btn-gold news-link", pick(link.label, lang));
    openInNewTab(a, link.href);
    return a;
  }

  /* One row (e.g. one city of a convention): title and subtitle on the left, facts on the right */
  function newsRow(row, lang) {
    var div = el("div", "news-row");
    var head = el("div", "news-row-head");
    head.appendChild(el("h3", "", pick(row.title, lang)));
    if (row.subtitle) head.appendChild(el("p", "news-subtitle", pick(row.subtitle, lang)));
    div.appendChild(head);
    if (row.facts && row.facts.length) div.appendChild(factsList(row.facts, lang));
    return div;
  }

  /* Featured announcement. Either brochure on the left and details on the right,
     or (image.slides) a banner on top with a label and several rows below it */
  function newsFeature(item, lang) {
    var banner = item.image && item.image.slides;
    var li = el("li", "news-item news-feature" + (item.image && !banner ? " has-image" : "") + (banner ? " has-banner" : ""));
    var body = el("div", "news-feature-body");
    if (item.label) body.appendChild(el("p", "news-label", pick(item.label, lang)));
    if (item.title) body.appendChild(el("h3", "", pick(item.title, lang)));
    if (item.subtitle) body.appendChild(el("p", "news-subtitle", pick(item.subtitle, lang)));
    if (item.facts && item.facts.length) body.appendChild(factsList(item.facts, lang));
    (item.rows || []).forEach(function (row) { body.appendChild(newsRow(row, lang)); });
    if (item.link) body.appendChild(linkButton(item.link, lang));
    if (banner) li.appendChild(bannerImage(item, lang));
    else if (item.image) li.appendChild(brochureMedia(item.image, lang));
    li.appendChild(body);
    return li;
  }

  function renderNews(lang) {
    var news = window.NEWS || {};
    var breaking = news.breaking && news.breaking.active ? news.breaking : null;

    var list = document.getElementById("news-list");
    if (list) {
      carouselStops.forEach(function (stop) { stop(); });
      carouselStops = [];
      list.innerHTML = "";
      if (breaking) {
        list.appendChild(newsItem(pick(breaking.title, lang), pick(breaking.text, lang), t("notice.label", lang), true));
      }
      (news.items || []).filter(isCurrent).forEach(function (item) {
        if (item.facts || item.image || item.rows) {
          list.appendChild(newsFeature(item, lang));
        } else {
          list.appendChild(newsItem(pick(item.title, lang), pick(item.text, lang),
            item.date ? formatDate(item.date, lang) : "", false));
        }
      });
      // No announcements: hide the whole section and its menu link
      var hasNews = list.children.length > 0;
      var section = document.getElementById("news");
      if (section) section.hidden = !hasNews;
      var navLink = document.querySelector('.main-nav a[href="#news"]');
      if (navLink && navLink.parentNode) navLink.parentNode.hidden = !hasNews;
    }

    var dialog = document.getElementById("notice-dialog");
    if (dialog && breaking) {
      document.getElementById("notice-title").textContent = pick(breaking.title, lang);
      document.getElementById("notice-text").textContent = pick(breaking.text, lang);
    }
  }

  function showBreakingNews() {
    var news = window.NEWS || {};
    var breaking = news.breaking;
    var dialog = document.getElementById("notice-dialog");
    if (!dialog || !breaking || !breaking.active || typeof dialog.showModal !== "function") return;
    if (storageGetKey(NOTICE_KEY) === String(breaking.id)) return;

    dialog.addEventListener("close", function () { storageSetKey(NOTICE_KEY, String(breaking.id)); });
    // Clicking the dark backdrop also closes the pop-up
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.showModal();
  }

  document.querySelectorAll(".lang-switch [data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      var lang = btn.getAttribute("data-lang");
      storageSet(lang);
      if (PAGE_LANG) {
        // Language pages are separate URLs: go there and keep the section the visitor is reading
        e.preventDefault();
        if (lang !== PAGE_LANG) window.location.href = LANG_PATHS[lang] + window.location.hash;
      } else {
        applyLanguage(lang);
      }
    });
  });

  if (PAGE_LANG) {
    if (PAGE_LANG === "en") {
      // The English page also serves visitors whose saved or browser language is another one
      var wanted = detectLanguage();
      if (wanted !== "en") {
        window.location.replace(LANG_PATHS[wanted] + window.location.hash);
        return;
      }
    } else {
      storageSet(PAGE_LANG); // so the privacy page and the next visit use the same language
    }
    applyLanguage(PAGE_LANG);
  } else {
    applyLanguage(detectLanguage());
  }
  showBreakingNews();

  /* ---------- Header & mobile menu ---------- */

  var toggle = document.querySelector(".nav-toggle");

  function setMenu(open) {
    if (!header || !toggle) return;
    header.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      setMenu(!header.classList.contains("menu-open"));
    });
    document.querySelectorAll(".main-nav a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
  }

  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Active nav link & reveal animations ---------- */

  if ("IntersectionObserver" in window) {
    var links = {};
    document.querySelectorAll('.main-nav a[href^="#"]').forEach(function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });

    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        Object.keys(links).forEach(function (id) { links[id].classList.remove("active"); });
        var link = links[entry.target.id];
        if (link) link.classList.add("active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    document.querySelectorAll("main section[id]").forEach(function (s) { sectionObserver.observe(s); });

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });

    document.querySelectorAll(".section .container").forEach(function (el) {
      el.classList.add("reveal");
      revealObserver.observe(el);
    });
  }

  /* ---------- Click-to-load map (no third-party request before consent) ---------- */

  document.querySelectorAll(".map-load").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var frame = btn.closest(".map-frame");
      var iframe = document.createElement("iframe");
      iframe.src = frame.getAttribute("data-src");
      iframe.title = "Map";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer";
      frame.innerHTML = "";
      frame.appendChild(iframe);
    });
  });

  /* ---------- Contact form ----------
     Messages go to a small AWS backend (backend/contact-form.yaml) that e-mails
     them to a private mailbox; nothing is stored and no address is shown on the site.
     This is the "ContactEndpoint" URL of the deployed stack. If it is empty, the form
     only validates and says honestly that nothing was sent. */

  var CONTACT_ENDPOINT = "https://yfbnrb0l8j.execute-api.eu-central-1.amazonaws.com/contact";
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setI18n(el, key) {
    el.setAttribute("data-i18n", key); // so it is re-translated when the language changes
    el.textContent = t(key);
  }

  function sendContactMessage(form) {
    if (!CONTACT_ENDPOINT) return Promise.resolve("demo");
    return fetch(CONTACT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        message: form.elements.message.value.trim(),
        consent: form.elements.consent.checked,
        website: form.elements.website.value, // honeypot, normally empty
        lang: html.getAttribute("lang")
      })
    }).then(function (res) { return res.ok ? "sent" : "failed"; },
            function () { return "failed"; });
  }

  function validateField(field) {
    var value = field.type === "checkbox" ? field.checked : field.value.trim();
    switch (field.name) {
      case "name": return value ? "" : "contact.errorName";
      case "email":
        if (!value) return "contact.errorEmail";
        return EMAIL_PATTERN.test(value) ? "" : "contact.errorEmailInvalid";
      case "message": return value.length >= 10 ? "" : "contact.errorMessage";
      case "consent": return value ? "" : "contact.errorConsent";
      default: return "";
    }
  }

  function showFieldError(field, key) {
    var error = document.getElementById("error-" + field.name);
    field.setAttribute("aria-invalid", String(Boolean(key)));
    field.closest(".field").classList.toggle("has-error", Boolean(key));
    if (key) {
      setI18n(error, key);
    } else {
      error.removeAttribute("data-i18n");
      error.textContent = "";
    }
  }

  (function initContactForm() {
    var form = document.getElementById("contact-form");
    if (!form) return;
    var fields = Array.prototype.filter.call(form.querySelectorAll("input, select, textarea"),
      function (f) { return f.name !== "website"; });
    var summary = document.getElementById("form-error-summary");
    var status = document.getElementById("form-status");
    var submitButton = form.querySelector("button[type=submit]");
    var submitted = false;
    var sending = false;

    function showStatus(state) {
      setI18n(document.getElementById("form-status-title"), "contact." + state + "Title");
      setI18n(document.getElementById("form-status-text"), "contact." + state + "Text");
      status.classList.toggle("is-success", state === "sent");
      status.classList.toggle("is-error", state === "failed");
      status.hidden = false;
      status.focus();
    }

    // After the first submit attempt, re-check fields while typing
    fields.forEach(function (field) {
      var evt = field.type === "checkbox" || field.tagName === "SELECT" ? "change" : "input";
      field.addEventListener(evt, function () {
        if (submitted) showFieldError(field, validateField(field));
        status.hidden = true;
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (sending) return;
      submitted = true;

      var invalid = fields.filter(function (field) {
        var key = validateField(field);
        showFieldError(field, key);
        return Boolean(key);
      });
      if (invalid.length) {
        setI18n(summary, "contact.errorSummary");
        summary.hidden = false;
        status.hidden = true;
        invalid[0].focus();
        return;
      }

      summary.hidden = true;
      sending = true;
      submitButton.disabled = true;
      setI18n(submitButton, "contact.sending");

      sendContactMessage(form).then(function (state) {
        sending = false;
        submitButton.disabled = false;
        setI18n(submitButton, "contact.submit");
        if (state === "sent") {
          form.reset();
          submitted = false;
        }
        showStatus(state); // on "failed" the entries are kept so people can retry
      });
    });
  })();

  /* ---------- Footer year ---------- */

  document.querySelectorAll(".year").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
