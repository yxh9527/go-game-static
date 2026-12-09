(function () {
    if (window.__zsgI1uoHas__) return;
    window.__zsgI1uoHas__ = 1;

    function setClass(el, name, on) {
        if (!el || !el.classList) return;
        if (on) el.classList.add(name);
        else el.classList.remove(name);
    }

    function childCount(el) {
        var n = 0;
        var c = el.firstElementChild;
        while (c) {
            n++;
            c = c.nextElementSibling;
        }
        return n;
    }

    function hostOf(el) {
        var host = el;
        while (host && host.nodeType === 1) {
            if (host.classList && host.classList.contains('i1uo4u1w')) return host;
            host = host.parentNode;
        }
        return null;
    }

    function sync() {
        var hosts = document.getElementsByClassName('i1uo4u1w');
        var boxes = document.getElementsByClassName('ivyl3kk');
        var forceFlex = document.getElementsByClassName('es63cjf').length > 0
            || document.getElementsByClassName('e1e96ro7').length > 0;
        var i, box, host, many;

        for (i = 0; i < hosts.length; i++) {
            setClass(hosts[i], 'zsg-plain-bg', hosts[i].getElementsByClassName('i1y6vqfk').length > 0);
        }
        for (i = 0; i < boxes.length; i++) {
            box = boxes[i];
            many = childCount(box) > 1;
            setClass(box, 'zsg-has-panel', box.getElementsByClassName('i1y6vqfk').length > 0);
            setClass(box, 'zsg-force-flex', forceFlex);
            host = hostOf(box);
            if (host && many) setClass(host, 'zsg-plain-bg', true);
        }
    }

    var pending = false;
    function schedule() {
        if (pending) return;
        pending = true;
        var run = function () {
            pending = false;
            sync();
        };
        if (window.requestAnimationFrame) requestAnimationFrame(run);
        else setTimeout(run, 16);
    }

    function arm() {
        sync();
        if (window.MutationObserver && document.documentElement) {
            new MutationObserver(schedule).observe(document.documentElement, {
                childList: true,
                subtree: true
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', arm);
    } else {
        arm();
    }
})();
