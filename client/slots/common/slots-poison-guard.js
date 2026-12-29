(function () {
  "use strict";
  // PG 客户端内嵌的 @mobiledev/opus 反调试组件会在 View 事件后延迟覆盖 Cocos 方法，
  // 或在 setTimeout 回调里注册交易事件拦截，导致随机卡死。这里只中和这些副作用。
  if (window.__slotsPoisonGuard) return;
  window.__slotsPoisonGuard = true;

  // preset-4 会在 window.opusAudio 上注册事件监听的毒药，legacyPoisoning
  // 再通过同名事件触发它们。接管该对象并丢弃这些监听注册。
  var opusAudio;
  try {
    Object.defineProperty(window, "opusAudio", {
      configurable: true,
      get: function () { return opusAudio; },
      set: function (value) {
        opusAudio = value;
        if (!value || value.__slotsNoPoison) return;
        value.__slotsNoPoison = true;
        var methods = ["on", "once", "addEventListener"];
        for (var i = 0; i < methods.length; i++) {
          (function (method) {
            if (typeof value[method] !== "function") return;
            value[method] = function () { return undefined; };
          })(methods[i]);
        }
      }
    });
  } catch (e) {}

  function isDelayedBlobRegistration() {
    var stack;
    try { stack = new Error().stack || ""; } catch (e) { return false; }
    var frames = stack.match(/blob:/g);
    return !!frames && frames.length === 1;
  }

  function guardEmitter(event) {
    if (!event || event.__slotsPoisonGuarded) return;
    event.__slotsPoisonGuarded = true;
    var methods = ["on", "once"];
    for (var i = 0; i < methods.length; i++) {
      (function (method) {
        var original = event[method];
        if (typeof original !== "function") return;
        event[method] = function (type) {
          if ((type === "Game.TransactionStateComplete" || type === "Game.TransactionStateTransition") &&
              isDelayedBlobRegistration()) return undefined;
          return original.apply(this, arguments);
        };
      })(methods[i]);
    }
    var emit = event.emit;
    if (typeof emit === "function") {
      event.emit = function (type, payload, done) {
        if (type === "Game.RequestGameName" && typeof done === "function") {
          var args = Array.prototype.slice.call(arguments);
          args[2] = function (ev) {
            try { if (ev && ev.response !== true) ev.response = true; } catch (e) {}
            return done.apply(this, arguments);
          };
          return emit.apply(this, args);
        }
        return emit.apply(this, arguments);
      };
    }
  }

  var seen = [];
  var originals = [];
  var unlocked = 0;
  function lockMethod(obj, name, wrap) {
    if (!obj) return;
    for (var i = 0; i < seen.length; i++)
      if (seen[i][0] === obj && seen[i][1] === name) return;
    var desc;
    try { desc = Object.getOwnPropertyDescriptor(obj, name); } catch (e) { return; }
    if (desc && (desc.get || desc.set)) return;
    var value = obj[name];
    if (typeof value !== "function") return;
    var exposed = wrap ? wrap(value) : value;
    seen.push([obj, name]);
    originals.push([obj, name, value, exposed]);
    try {
      Object.defineProperty(obj, name, {
        configurable: true,
        enumerable: desc ? desc.enumerable : true,
        get: function () { return exposed; },
        set: function () {}
      });
    } catch (e) {
      unlocked++;
    }
  }

  function restore() {
    for (var i = 0; i < originals.length; i++) {
      var item = originals[i];
      try {
        if (item[0][item[1]] !== item[3]) item[0][item[1]] = item[2];
      } catch (e) {}
    }
  }

  function protectCocos() {
    var cc = window.cc;
    if (!cc) return;
    lockMethod(cc.Node && cc.Node.prototype, "dispatchEvent");
    lockMethod(cc.Node && cc.Node.prototype, "setScale");
    lockMethod(cc.renderer, "render");
    lockMethod(cc.Scheduler && cc.Scheduler.prototype, "update");
    lockMethod(cc.Spawn, "_actionOneTwo");
    lockMethod(cc.Sequence, "_actionOneTwo");
    lockMethod(cc.view, "setFrameSize", function (original) {
      return function (width, height) {
        if (!width && !height) return;
        return original.apply(this, arguments);
      };
    });
    lockMethod(cc.Animation && cc.Animation.prototype, "play");
    lockMethod(cc.ActionInterval && cc.ActionInterval.prototype, "startWithTarget");
    lockMethod(window.shell && window.shell.WebAudio && window.shell.WebAudio.prototype, "play");
    restore();
  }

  function installDemoDialogGuard() {
    function normalized(value) {
      return String(value || "").replace(/\s+/g, " ").trim();
    }
    function isDemoDialog(holder) {
      var message = holder.querySelector(".message");
      if (!message) return false;
      var text = normalized(message.textContent);
      if (!text) return false;
      var expected = [];
      try {
        var i18n = window.shell && window.shell.I18n;
        if (i18n && typeof i18n.t === "function") expected.push(normalized(i18n.t("General.DemoMessage")));
        if (i18n && i18n.phrases) expected.push(normalized(i18n.phrases["General.DemoMessage"]));
      } catch (e) {}
      for (var i = 0; i < expected.length; i++)
        if (expected[i] && text === expected[i]) return true;
      return /\u6b63\u5904\u4e8e\u8bd5\u73a9\u6a21\u5f0f|playing in demo mode/i.test(text);
    }
    function dismiss(holder) {
      if (!holder || holder.__slotsDemoDismissed || !isDemoDialog(holder)) return;
      holder.__slotsDemoDismissed = true;
      holder.style.setProperty("display", "none", "important");
      var block = holder.previousElementSibling;
      if (block && block.classList && block.classList.contains("ui_block"))
        block.style.setProperty("display", "none", "important");
      var button = holder.querySelector(".btn_content .button") || holder.querySelector(".button");
      if (!button) return;
      window.__slotsDemoGuardDismissed = (window.__slotsDemoGuardDismissed || 0) + 1;
      var attempts = 0;
      function clickContinue() {
        if (!document.documentElement.contains(holder)) return;
        try { button.click(); } catch (e) {}
        if (document.documentElement.contains(holder) && attempts++ < 20) setTimeout(clickContinue, 50);
      }
      setTimeout(clickContinue, 0);
    }
    function check() {
      var holders = document.querySelectorAll(".alert_holder");
      for (var i = 0; i < holders.length; i++) dismiss(holders[i]);
    }
    function start() {
      if (!document.documentElement) {
        setTimeout(start, 0);
        return;
      }
      try {
        new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true });
      } catch (e) {}
      check();
    }
    start();
  }
  installDemoDialogGuard();

  var timer = setInterval(function () {
    try {
      var shell = window.shell;
      var event = shell && shell.context && shell.context.event;
      var cc = window.cc;
      if (event) guardEmitter(event);
      if (shell && shell.WebAudio && shell.WebAudio.prototype) lockMethod(shell.WebAudio.prototype, "play");
      if (cc && cc.Node) protectCocos();
      // 事件总线与全部 Cocos 目标就绪并锁定后停止轮询，不再常驻定时器；
      // 仅当有目标无法用 accessor 锁定（不可配置）时才保留低频恢复兜底。
      if (event && cc && cc.Node && cc.renderer && cc.Scheduler && cc.Spawn && cc.Sequence &&
          cc.view && cc.Animation && cc.ActionInterval) {
        clearInterval(timer);
        window.__slotsPoisonGuardDone = true;
        if (unlocked > 0) timer = setInterval(restore, 100);
      }
    } catch (e) {}
  }, 5);
  window.addEventListener("pagehide", function () { clearInterval(timer); }, { once: true });
})();
