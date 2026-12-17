(function () {
  var style = document.getElementById("go-brand-style");
  if (!style) {
    style = document.createElement("style");
    style.id = "go-brand-style";
    style.textContent =
      "#zsg-md-listfail,#zsg-md-listfail.show{" +
      "display:none!important;visibility:hidden!important;pointer-events:none!important}";
    (document.head || document.documentElement).appendChild(style);
  }

  // multi-dock.js keys its global input blocker off `.show`, not visibility:
  // while listFailPop has `.show`, every window mousedown/click is eaten in
  // capture phase, so the Cocos canvas cannot receive gameplay clicks.
  // Hide it AND remove `.show` so the global blocker stays inactive.
  function clearListFailShow() {
    var els = document.querySelectorAll("#zsg-md-listfail.show");
    for (var i = 0; i < els.length; i++) {
      els[i].classList.remove("show");
    }
  }

  clearListFailShow();
  document.addEventListener("DOMContentLoaded", clearListFailShow);
  var mo = new MutationObserver(clearListFailShow);
  mo.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  setInterval(clearListFailShow, 250);

  // GoGame loader tagline is hard-coded in Chinese: "玩 出 精 彩   赢 得 可 能".
  // Use English for l=en pages while keeping the original animated loader DOM/CSS.
  function isEnglishLocale() {
    try {
      var params = new URLSearchParams(window.location.search || "");
      var locale = params.get("l") || params.get("locale") || document.documentElement.lang || "";
      return /^en(?:[-_]|$)/i.test(locale) || /^en/i.test(locale);
    } catch (e) {
      return false;
    }
  }

  var EN_TAGLINE = "PLAY TO SHINE   WIN POSSIBILITIES";
  function localizeGoLoaderTagline() {
    if (!isEnglishLocale()) return;
    var host = document.querySelector(".i1uo4u1w") || document.body;
    if (!host) return;
    var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var value = node.nodeValue || "";
      if (/玩\s*出\s*精\s*彩\s*赢\s*得\s*可\s*能/.test(value)) {
        node.nodeValue = EN_TAGLINE;
        var el = node.parentElement;
        if (el) {
          el.style.setProperty("white-space", "nowrap", "important");
          el.style.setProperty("font-size", "15px", "important");
          el.style.setProperty("letter-spacing", "0.6px", "important");
          el.style.setProperty("font-family", "Roboto, Arial, sans-serif", "important");
        }
      }
    }
  }
  localizeGoLoaderTagline();
  document.addEventListener("DOMContentLoaded", localizeGoLoaderTagline);
  var tagMo = new MutationObserver(localizeGoLoaderTagline);
  tagMo.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  setInterval(localizeGoLoaderTagline, 250);
})();
