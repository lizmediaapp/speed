// Shared by all five sites. Each origin stores only explicit choices.
(() => {
  const inline = document.currentScript.hasAttribute("data-inline");
  const url = new URL(location.href);
  const site = document.currentScript.dataset.site || "tools";
  const key = site === "tools" ? "liztools.site.language" : "lizmedia." + site + ".language";
  const supported = ["system", "zh-CN", "en"];
  const requested = url.searchParams.get("lang");
  let preference = "system";
  let storageAvailable = false;
  try {
    const saved = localStorage.getItem(key);
    if (supported.includes(saved)) preference = saved;
    storageAvailable = true;
  } catch { /* Storage can be disabled. Language links also work without it. */ }
  if (supported.includes(requested)) {
    preference = requested;
    try {
      if (requested === "system") localStorage.removeItem(key);
      else localStorage.setItem(key, requested);
    } catch { storageAvailable = false; }
  }

  function browserLanguage() {
    const primary = navigator.language || navigator.languages?.[0] || "";
    return /^zh(?:[-_]|$)/i.test(primary) ? "zh-CN" : "en";
  }

  function destination(language) {
    if (inline) return new URL(location.href);
    const alternate = document.querySelector('link[hreflang="' + language + '"]');
    const target = new URL(alternate.dataset.localHref, document.baseURI);
    target.search = location.search;
    target.hash = location.hash;
    return target;
  }

  // Following an original document or a link to another site should not write a preference.
  const view = url.searchParams.get("viewLang");
  const temporary = !supported.includes(requested) && (view === "en" || view === "zh-CN");
  let preferred = temporary ? view : preference === "system" ? browserLanguage() : preference;
  const baseLanguage = site === "tools" || site === "bus" ? "zh-CN" : "en";
  if (inline) {
    // An error page must preserve the original request and its HTTP status.
    document.documentElement.lang = preferred;
    document.documentElement.classList.add("localized");
    document.addEventListener("DOMContentLoaded", () => {
      const heading = document.querySelector('section[lang="' + preferred + '"] h1');
      if (heading) document.title = heading.textContent + " | LizMedia";
    });
  }
  const pageLanguage = document.documentElement.lang;
  // Unprefixed URLs follow the browser. Explicit /zh/ and /en/ routes are shareable.
  if (!inline && preferred !== pageLanguage && (pageLanguage === baseLanguage || temporary || supported.includes(requested))) {
    location.replace(destination(preferred));
    return;
  }

  function refreshChoices(picker) {
    picker.querySelector('[data-language="system"]').hidden = false;
    for (const link of picker.querySelectorAll("[data-language]")) {
      const choice = link.dataset.language;
      const next = destination(choice === "system" ? browserLanguage() : choice);
      next.searchParams.delete("viewLang");
      next.searchParams.set("lang", choice);
      link.href = next.href;
      if (choice === (temporary || preferred !== pageLanguage ? pageLanguage : preference)) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }

  // Clearing the saved preference must also remove the command that wrote it.
  // Otherwise refreshing a shared ?lang= URL immediately restores the old choice.
  document.addEventListener('lizmedia:language-reset', () => {
    preference = 'system';
    preferred = temporary ? view : browserLanguage();
    const current = new URL(location.href);
    if (current.searchParams.has('lang')) {
      current.searchParams.delete('lang');
      history.replaceState(history.state, '', current);
    }
    document.querySelectorAll('.language-picker').forEach(refreshChoices);
  });

  function prepareLink(link) {
    if (!link || link.closest(".language-picker") || link.getAttribute("href").startsWith("#")) return;
    const target = new URL(link.href);
    if (!/^https?:$/.test(target.protocol)) return;
    const internal = target.origin === location.origin;
    const sibling = /^https:\/\/(?:(?:music|bus|speed|tools)\.)?lizmediaapp\.com$/i.test(target.origin);
    // Do not forward page parameters or preferences to third-party services.
    if ((!internal && !sibling) || target.searchParams.has("lang") || target.searchParams.has("viewLang")) return;
    if (temporary || (!internal && (preference !== "system" || preferred !== pageLanguage))) {
      target.searchParams.set("viewLang", pageLanguage);
      link.href = target.href;
    } else if (!storageAvailable && preference !== "system") {
      target.searchParams.set("lang", pageLanguage);
      link.href = target.href;
    }
  }

  // Delegation also covers React headers mounted after DOMContentLoaded.
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".language-picker").forEach(refreshChoices);
    document.querySelectorAll("a[href]").forEach(prepareLink);
  });
  document.addEventListener("toggle", event => {
    if (event.target.matches(".language-picker[open]")) refreshChoices(event.target);
  }, true);
  document.addEventListener("keydown", event => {
    const picker = event.target.closest(".language-picker[open]");
    if (picker && event.key === "Escape") {
      picker.open = false;
      picker.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", event => {
    const summary = event.target.closest(".language-picker > summary");
    if (summary) refreshChoices(summary.parentElement);
    for (const picker of document.querySelectorAll(".language-picker[open]")) {
      if (!picker.contains(event.target)) picker.open = false;
    }
    prepareLink(event.target.closest("a[href]"));
  }, true);
})();
