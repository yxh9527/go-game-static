/**
 * 31 款页面的加载清单（路径相对各游戏目录下的 index.html）。
 *
 *   data-zsg="head-css"   — </head> 前
 *   data-zsg="body-start" — <body> 后
 *   data-zsg="body-last-731" — </body> 前
 */
(function () {
    var HEAD_STYLES = [
        '../common/i1uo4u1w.css'
    ];

    var BODY_START = [
        '../common/i1uo4u1w-has.js',
        '../common/fluorescent-progress.js',
        '../common/common.js',
        '../common/multi-platform/multi-dock.js',
    ];

    var cur = document.currentScript;
    var phase = (cur && cur.getAttribute('data-zsg')) || 'head';
    var list = phase === 'head-css' ? HEAD_STYLES : phase === 'body-start' ? BODY_START : null;
    if (!list) return;

    var i, tag = phase === 'head-css' ? 'link' : 'script';
    for (i = 0; i < list.length; i++) {
        if (tag === 'link') {
            document.write('<link rel="stylesheet" href="' + list[i] + '">');
        } else {
            document.write('<script src="' + list[i] + '"><\/script>');
        }
    }
})();
