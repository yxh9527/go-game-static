/**
 * 荧光色顶部进度条
 * - 位置：页面顶部，宽度适配屏幕，高度 5px
 * - 初始 0%，自动到 100% 后隐藏
 * - Cocos 加载完成时立即到 100% 并隐藏：监听 cc.game.EVENT_GAME_INITED（Cocos 内部事件，非 postMessage）
 * - 同时支持 window postMessage('game_inited') 作为备用
 * - 必须作为页面第一个脚本执行：用 document.write 插入 iframe，在 Cocos 代理 document 前拿到真实节点
 */
(function () {
    'use strict';

    var BAR_HEIGHT = 6;
    var DURATION_MS = 5000;
    /** Cocos 引擎加载完成事件：cc.game.EVENT_GAME_INITED === 'game_inited'，收到后进度条立即到 100% 并隐藏 */
    var MESSAGE_GAME_INITED = 'game_inited';

    var iframeEl = null;
    var fillEl = null;
    var animId = null;
    var hidden = false;

    function createProgressBar() {
        if (iframeEl) return;

        if (document.readyState === 'complete') return;

        document.write(
            '<iframe id="fp-iframe" style="position:fixed;top:0;left:0;width:100%;height:' + BAR_HEIGHT + 'px;z-index:999999;border:0;pointer-events:none;"></iframe>'
        );
        var iframe = document.getElementById('fp-iframe');
        if (!iframe || !iframe.contentDocument) return;

        var doc = iframe.contentDocument;
        doc.open();
        doc.write(
            '<!DOCTYPE html><html><head><style>*{margin:0;padding:0}body{overflow:hidden;height:' + BAR_HEIGHT + 'px}</style></head><body>' +
            '<div id="fp-wrap" style="position:fixed;top:0;left:0;right:0;width:100%;height:' + BAR_HEIGHT + 'px;overflow:hidden">' +
            '<div style="width:100%;height:100%;background:rgba(0,0,0,0.15);position:relative">' +
            '<div id="fp-fill" style="position:absolute;top:0;left:0;height:100%;width:0%;transition:none;background:#c8e35a;box-shadow:0 0 12px rgba(200,227,90,0.8)"></div>' +
            '</div></div></body></html>'
        );
        doc.close();

        iframeEl = iframe;
        fillEl = doc.getElementById('fp-fill');
    }

    function setProgress(percent) {
        if (!fillEl) return;
        fillEl.style.width = Math.min(100, Math.max(0, percent)) + '%';
    }

    function hideBar() {
        if (hidden || !iframeEl) return;
        hidden = true;
        iframeEl.style.opacity = '0';
        iframeEl.style.transition = 'opacity 0.2s ease';
        setTimeout(function () {
            var parent = iframeEl.parentNode;
            if (parent && parent.removeChild) parent.removeChild(iframeEl);
            iframeEl = null;
            fillEl = null;
        }, 220);
    }

    function finishAndHide() {
        if (animId) {
            cancelAnimationFrame(animId);
            animId = null;
        }
        if (!fillEl) return;
        fillEl.style.transition = 'width 0.08s ease-out';
        setProgress(100);
        setTimeout(hideBar, 120);
    }

    function runAutoProgress() {
        createProgressBar();
        hidden = false;
        setProgress(0);
        if (fillEl) fillEl.style.transition = 'none';

        const start = performance.now();
        function tick(now) {
            const elapsed = now - start;
            const p = Math.min(1, elapsed / DURATION_MS);
            setProgress(p * 100);
            if (p < 1) {
                animId = requestAnimationFrame(tick);
            } else {
                animId = null;
                hideBar();
            }
        }
        animId = requestAnimationFrame(tick);
    }

    function onMessage(e) {
        if (!e || !e.data) return;
        var d = e.data;
        var isGameInited = d === MESSAGE_GAME_INITED ||
            (typeof d === 'object' && d && d.action === MESSAGE_GAME_INITED);
        if (isGameInited) {
            finishAndHide();
            console.log('🔴 Cocos 引擎加载完成，进度条立即到 100% 并隐藏');
        }
    }

    /** 监听 Cocos 引擎的 EVENT_GAME_INITED（部分版本无 cc.game.inited，仅用事件） */
    var cocosBound = false;
    function bindCocosGameInited() {
        if (cocosBound || typeof cc === 'undefined' || !cc.game || !cc.game.on) return cocosBound;
        var g = cc.game;
        var eventName = g.EVENT_GAME_INITED || 'game_inited';
        g.on(eventName, finishAndHide);
        cocosBound = true;
        return true;
    }

    if (typeof window.addEventListener === 'function') {
        window.addEventListener('message', onMessage);
    }

    var cocosTries = 0;
    var cocosTimer = setInterval(function () {
        cocosTries++;
        if (bindCocosGameInited() || cocosTries > 150) clearInterval(cocosTimer);
    }, 50);

    try {
        createProgressBar();
        if (fillEl) runAutoProgress();
    } catch (err) {
        // 非首脚本或 document 已被代理时跳过，避免 shell 未定义等报错
    }
})();
