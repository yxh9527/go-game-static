/**
 * 注入到游戏 index（经 zsg-load-scripts 的 body-start）。
 * 版本：2026-11-18.1
 * 当前页是完整游戏；侧栏其它游戏用同域 /common/multi-platform/api-runner.html 代打。
 * 点卡片会整页跳到该游戏登录链接（重载）。名单放 sessionStorage，跳走后新页面再把其余游戏挂回 API。
 */
(function () {
    var ZSG_MD_VERSION = '2026-11-18.1';
    if (window.__ZSG_MULTI_DOCK__) return;
    if (/api-runner\.html/i.test(location.pathname || '')) return;
    window.__ZSG_MULTI_DOCK__ = true;
    // console.log('[multiPlatform] multi-dock', ZSG_MD_VERSION);

    // 只处理明文 JSON spin；protobuf / 二进制响应不进余额弹窗与触摸模拟，避免影响显示
    function isProtobufOrBinarySpinXhr(xhr) {
        try {
            var ct = String(xhr.getResponseHeader('content-type') || '').toLowerCase();
            if (ct.indexOf('protobuf') !== -1 || ct.indexOf('octet-stream') !== -1 || ct.indexOf('grpc') !== -1) {
                return true;
            }
        } catch (e0) { /* ignore */ }
        var raw = xhr.response;
        if (raw == null || raw === '') return false;
        if (typeof ArrayBuffer !== 'undefined' && (raw instanceof ArrayBuffer || (ArrayBuffer.isView && ArrayBuffer.isView(raw)))) {
            return true;
        }
        if (typeof Blob !== 'undefined' && raw instanceof Blob) return true;
        return false;
    }

    function parsePlainSpinJson(xhr) {
        if (isProtobufOrBinarySpinXhr(xhr)) return null;
        var raw = xhr.response;
        if (typeof raw === 'string') {
            var s = raw.replace(/^\s+/, '');
            if (s.charAt(0) !== '{' && s.charAt(0) !== '[') return null;
            try { raw = JSON.parse(s); } catch (e1) { return null; }
        }
        if (!raw || typeof raw !== 'object' || !raw.dt) return null;
        return raw;
    }

    function installSpinPlainJsonFilter() {
        if (!window.__ZSG_MD_SPIN_ATTACH__) {
            window.__ZSG_MD_SPIN_ATTACH__ = true;
            window.__ZSG_attachSpinXhrResponseListener = function (xhr) {
                var done = false;
                xhr.addEventListener('readystatechange', function onReady() {
                    if (xhr.readyState !== 4) return;
                    if (done) return;
                    done = true;
                    xhr.removeEventListener('readystatechange', onReady);
                    try {
                        var data = parsePlainSpinJson(xhr);
                        if (data && data.err == null && typeof window.__ZSG_simulateNodeTouch === 'function') {
                            window.__ZSG_simulateNodeTouch(data);
                        }
                    } catch (e2) { /* ignore */ }
                });
            };
        }

        var origSim = window.__ZSG_simulateNodeTouch;
        if (typeof origSim === 'function' && !origSim.__zsgMdPlainFilter) {
            function wrappedSim(result, options) {
                if (!result || typeof result !== 'object' || !result.dt) return false;
                return origSim.apply(this, arguments);
            }
            wrappedSim.__zsgMdPlainFilter = true;
            window.__ZSG_simulateNodeTouch = wrappedSim;
        }
    }
    installSpinPlainJsonFilter();
    // simulate-touch 可能后加载：轮询补包一层
    (function waitSim() {
        var n = 0;
        var t = setInterval(function () {
            installSpinPlainJsonFilter();
            n += 1;
            if (n > 20 || (window.__ZSG_simulateNodeTouch && window.__ZSG_simulateNodeTouch.__zsgMdPlainFilter)) {
                clearInterval(t);
            }
        }, 250);
    })();

    var SCRIPT_SRC = '';
    try { SCRIPT_SRC = (document.currentScript && document.currentScript.src) || ''; } catch (e0) { /* ignore */ }
    function asset(rel) {
        try { return new URL(rel, SCRIPT_SRC || location.href).href; } catch (e1) { return rel; }
    }
    var UI_TAB_BG = asset('ui/leftpannel.png');
    var UI_TAB_WORD = asset('ui/leftword.png');
    var UI_ARROW = asset('ui/arrow.png');
    var UI_ADD = asset('ui/Frame 2147226006.png');
    var UI_CARD_BG = asset('ui/gameListBg.png');
    var UI_BET_BG = asset('ui/bet-bg.png');
    var UI_SPIN = asset('ui/auto-spin.png');
    var UI_SPIN_LABEL = asset('ui/auto-spin-label.png');
    var UI_CLOSE = asset('ui/clsoe.png');
    var UI_LIST_CLOSE = asset('ui/clsoe1.png');
    var UI_POP = asset('ui/popPanel.png');
    var UI_OPT = asset('ui/button_normal.png');
    var UI_OPT_ON = asset('ui/button_choose.png');
    var UI_START = asset('ui/start.png');
    var UI_MARK = asset('ui/mark.png');
    var UI_MAXBET = asset('ui/maxbetBtn.png');
    var UI_OK = asset('ui/ok.png');
    var UI_EXIT = asset('ui/exit.png');
    var UI_BACK = asset('ui/back.png');
    var UI_CLOSE_BTN = asset('ui/closeBtn.png');
    var UI_VIEW_BTN = asset('ui/viewBtn.png');
    var UI_SEARCH = asset('ui/Frame.png');
    var UI_SEARCH_BG = asset('ui/Frame 2147226058.png');
    var UI_PANEL = asset('ui/gamePanelBg.png');
    var UI_GAMING = asset('gameIcons/gamming.png');
    var UI_LOAD_ERR = asset('gameIcons/load_error.png');

    // 九宫自己画到一张图上，按界面缩放和屏幕像素比出图，避免 border-image 切缝，也避免放大后发糊。
    var sliceImg = {};
    var sliceURL = {};
    function uiPixelRatio() {
        var ratio = window.devicePixelRatio || 1;
        var box = canvasBox();
        if (box && box.width > 80) ratio *= box.width / 750;
        if (ratio < 1) ratio = 1;
        if (ratio > 4) ratio = 4;
        return Math.round(ratio * 100) / 100;
    }
    function nineSliceURL(img, cssW, cssH, t, rt, b, l, ratio) {
        var s = ratio || 1;
        var w = Math.max(1, Math.round(cssW * s));
        var h = Math.max(1, Math.round(cssH * s));
        var dl = Math.max(0, Math.round(l * s));
        var dr = Math.max(0, Math.round(rt * s));
        var dt = Math.max(0, Math.round(t * s));
        var db = Math.max(0, Math.round(b * s));
        var bleed = 1;
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        var sw = img.width;
        var sh = img.height;
        var scw = Math.max(1, sw - l - rt);
        var sch = Math.max(1, sh - t - b);
        var dcw = Math.max(1, w - dl - dr);
        var dch = Math.max(1, h - dt - db);
        function bit(sx, sy, sw0, sh0, dx, dy, dw, dh) {
            if (sw0 < 1 || sh0 < 1 || dw < 1 || dh < 1) return;
            if (sx < 0) { sw0 += sx; sx = 0; }
            if (sy < 0) { sh0 += sy; sy = 0; }
            if (sx + sw0 > sw) sw0 = sw - sx;
            if (sy + sh0 > sh) sh0 = sh - sy;
            if (sw0 < 1 || sh0 < 1) return;
            ctx.drawImage(img, sx, sy, sw0, sh0, dx, dy, dw, dh);
        }
        if (dt > 0) {
            bit(0, 0, l + bleed, t + bleed, 0, 0, dl, dt);
            bit(l - bleed, 0, scw + bleed * 2, t + bleed, dl, 0, dcw, dt);
            bit(sw - rt - bleed, 0, rt + bleed, t + bleed, w - dr, 0, dr, dt);
        }
        bit(0, t - bleed, l + bleed, sch + bleed * 2, 0, dt, dl, dch);
        bit(l - bleed, t - bleed, scw + bleed * 2, sch + bleed * 2, dl, dt, dcw, dch);
        bit(sw - rt - bleed, t - bleed, rt + bleed, sch + bleed * 2, w - dr, dt, dr, dch);
        if (db > 0) {
            bit(0, sh - b - bleed, l + bleed, b + bleed, 0, h - db, dl, db);
            bit(l - bleed, sh - b - bleed, scw + bleed * 2, b + bleed, dl, h - db, dcw, db);
            bit(sw - rt - bleed, sh - b - bleed, rt + bleed, b + bleed, w - dr, h - db, dr, db);
        }
        try { return canvas.toDataURL('image/png'); } catch (e) { return ''; }
    }
    function applySlice(el, src, w, h, t, rt, b, l) {
        if (!el || w < 2 || h < 2) return;
        if (rt == null) rt = t;
        if (b == null) b = t;
        if (l == null) l = rt;
        w = Math.round(w);
        h = Math.round(h);
        var ratio = uiPixelRatio();
        var key = src + '|' + ratio + '|' + w + 'x' + h + '|' + [t, rt, b, l].join(',');
        function paint(url) {
            if (!url) return;
            el.style.border = '0';
            el.style.borderImage = 'none';
            el.style.backgroundImage = 'url("' + url + '")';
            el.style.backgroundSize = '100% 100%';
            el.style.backgroundRepeat = 'no-repeat';
            el.style.backgroundPosition = 'center';
            el.style.backgroundColor = 'transparent';
        }
        if (sliceURL[key]) { paint(sliceURL[key]); return; }
        function draw(img) {
            var url = nineSliceURL(img, w, h, t, rt, b, l, ratio);
            if (!url) return;
            sliceURL[key] = url;
            paint(url);
        }
        if (sliceImg[src]) { draw(sliceImg[src]); return; }
        var img = new Image();
        img.onload = function () { sliceImg[src] = img; draw(img); };
        img.src = src;
    }
    function refreshSlices() {
        var i;
        if (dock) {
            applySlice(dock.querySelector('.tab-bg'), UI_TAB_BG, 66, 227, 24);
            var cardBgs = dock.querySelectorAll('.card-bg');
            for (i = 0; i < cardBgs.length; i++) applySlice(cardBgs[i], UI_CARD_BG, 350, 113, 24);
            var bets = dock.querySelectorAll('.bet-bg');
            for (i = 0; i < bets.length; i++) {
                var bw = bets[i].offsetWidth || (bets[i].parentNode && bets[i].parentNode.offsetWidth) || 0;
                applySlice(bets[i], UI_BET_BG, bw, 50, 12);
            }
            var adds = dock.querySelectorAll('.add');
            for (i = 0; i < adds.length; i++) applySlice(adds[i], UI_ADD, 350, 113, 24);
        }
        if (spinPop) applySlice(spinPop.querySelector('.panel'), UI_POP, 417, 332, 59, 16, 111, 16);
        if (exitPop) applySlice(exitPop.querySelector('.panel'), UI_POP, 417, 334, 59, 16, 111, 16);
        if (listFailPop) applySlice(listFailPop.querySelector('.panel'), UI_POP, 417, 334, 59, 16, 111, 16);
        if (lowBalPop) applySlice(lowBalPop.querySelector('.panel'), UI_POP, 417, 390, 59, 16, 111, 16);
        if (betPop) {
            applySlice(betPop.querySelector('.panel'), UI_POP, 417, 480, 59, 16, 111, 16);
            var mark = betPop.querySelector('.list > .mark');
            if (mark) applySlice(mark, UI_MARK, (mark.parentNode && mark.parentNode.clientWidth) || 385, 42, 0, 21, 0, 21);
        }
        if (picker) {
            applySlice(picker.querySelector('.box'), UI_PANEL, 716, 800, 24);
            applySlice(picker.querySelector('.search'), UI_SEARCH_BG, 696, 72, 14);
        }
        paintSpinOpts();
    }

    var MAX = 3;
    var DOCK_SLOTS = MAX - 1;
    var STORE = 'zsg-multi-dock-v1';
    var STORE_CUR = 'zsg-multi-dock-cur';
    var STORE_KEEP = 'zsg-multi-dock-keep';
    var SPIN_MS = 2000;
    var addTargetSlot = null;
    // 旧：商户加密接口生成登录链接（暂保留，改回时取消注释并改用 fetchGameLoginUrl）
    // var ACCOUNT = 'leo000888';
    // var BASE_URL = 'https://mapi.ycomtz.cc';
    // var MERCHANT_ID = '1000';
    // var AES_KEY = 'KO1A9LdrkCskENEet8sqMzzjxpFu0JS0';
    // var MD5_KEY = 'KRTJDarb603XLipi708rQGSRAce1h5Z6';
    var GAME_IDS = {};
    /* 旧静态名单，显示前改由 GameList 写入。字段：code=别名，roomType=id，name=中文名
    var GAME_IDS_STATIC = {
        "diaochan": {id: 1, zh: "夜戏貂蝉"},
        "gem-saviour": {id: 2, zh: "宝石侠"},
        "fortune-gods": {id: 3, zh: "横财来啦"},
        "medusa2": {id: 6, zh: "美杜莎2"},
        "medusa": {id: 7, zh: "美杜莎1"},
        "hood-wolf": {id: 18, zh: "逆袭的小红帽"},
        "reel-love": {id: 20, zh: "亲爱的"},
        "win-win-won": {id: 24, zh: "旺旺旺"},
        "plushie-frenzy": {id: 25, zh: "抓抓乐"},
        "fortune-tree": {id: 26, zh: "摇钱树"},
        "hotpot": {id: 28, zh: "麻辣火锅"},
        "dragon-legend": {id: 29, zh: "鱼跃龙门"},
        // "baccarat-deluxe": {id: 31, zh: "至尊百家乐"},
        "hip-hop-panda": {id: 33, zh: "嘻哈熊猫"},
        "legend-of-hou-yi": {id: 34, zh: "后羿射日"},
        "mr-hallow-win": {id: 35, zh: "万胜狂欢夜"},
        "prosperity-lion": {id: 36, zh: "舞狮进宝"},
        "santas-gift-rush": {id: 37, zh: "圣诞欢乐送"},
        "gem-saviour-sword": {id: 38, zh: "宝石侠大宝剑"},
        "piggy-gold": {id: 39, zh: "金猪报财"},
        "jungle-delight": {id: 40, zh: "水果丛林"},
        "symbols-of-egypt": {id: 41, zh: "埃及寻宝"},
        "ganesha-gold": {id: 42, zh: "象财神"},
        "emperors-favour": {id: 44, zh: "皇上吉祥"},
        "double-fortune": {id: 48, zh: "双囍临门"},
        "journey-to-the-wealth": {id: 50, zh: "嘻游记"},
        "the-great-icescape": {id: 53, zh: "冰雪大冲关"},
        "captains-bounty": {id: 54, zh: "赏金船长"},
        "dragon-hatch": {id: 57, zh: "寻龙探宝"},
        "vampires-charm": {id: 58, zh: "德古拉女爵"},
        "ninja-vs-samurai": {id: 59, zh: "忍者VS武侍"},
        "leprechaun-riches": {id: 60, zh: "爱尔兰精灵"},
        "flirting-scholar": {id: 61, zh: "唐伯虎点秋香"},
        "gem-saviour-conquest": {id: 62, zh: "宝石侠宝藏征途"},
        "dragon-tiger-luck": {id: 63, zh: "龙虎争霸"},
        "muay-thai-champion": {id: 64, zh: "拳霸"},
        "mahjong-ways": {id: 65, zh: "麻将胡了"},
        "shaolin-soccer": {id: 67, zh: "少林足球"},
        "fortune-mouse": {id: 68, zh: "鼠鼠福福"},
        "bikini-paradise": {id: 69, zh: "比基尼天堂"},
        "candy-burst": {id: 70, zh: "糖果连连爆"},
        "cai-shen-wins": {id: 71, zh: "赢财神"},
        "egypts-book-mystery": {id: 73, zh: "埃及探秘宝典"},
        "mahjong-ways2": {id: 74, zh: "麻将胡了2"},
        "ganesha-fortune": {id: 75, zh: "福运象财神"},
        "dreams-of-macau": {id: 79, zh: "澳门壕梦"},
        "circus-delight": {id: 80, zh: "欢乐嘉年华"},
        "phoenix-rises": {id: 82, zh: "凤凰传奇"},
        "wild-fireworks": {id: 83, zh: "火树赢花"},
        "queen-bounty": {id: 84, zh: "赏金女王"},
        "genies-wishes": {id: 85, zh: "阿拉丁神灯"},
        "galactic-gems": {id: 86, zh: "星旅淘金"},
        "treasures-aztec": {id: 87, zh: "寻宝黄金城"},
        "jewels-prosper": {id: 88, zh: "金玉满堂"},
        "lucky-neko": {id: 89, zh: "招财喵"},
        "sct-cleopatra": {id: 90, zh: "艳后之谜"},
        "gdn-ice-fire": {id: 91, zh: "冰火双娇"},
        "thai-river": {id: 92, zh: "水上泰神奇"},
        "opera-dynasty": {id: 93, zh: "新国粹"},
        "bali-vacation": {id: 94, zh: "巴厘之旅"},
        "majestic-ts": {id: 95, zh: "宝石传奇"},
        "jack-frosts": {id: 97, zh: "冰锋奇侠"},
        "fortune-ox": {id: 98, zh: "十倍金牛"},
        "candy-bonanza": {id: 100, zh: "糖心风暴"},
        "rise-of-apollo": {id: 101, zh: "太阳神传说"},
        "mermaid-riches": {id: 102, zh: "人鱼公主"},
        "crypto-gold": {id: 103, zh: "比特淘金"},
        "wild-bandito": {id: 104, zh: "亡灵大盗"},
        "heist-stakes": {id: 105, zh: "霹雳神偷"},
        "ways-of-qilin": {id: 106, zh: "麒麟送宝"},
        "lgd-monkey-kg": {id: 107, zh: "美猴王传奇"},
        "buffalo-win": {id: 108, zh: "美洲野牛"},
        "jurassic-kdm": {id: 110, zh: "恐龙帝国"},
        "oriental-pros": {id: 112, zh: "江山美景图"},
        "crypt-fortune": {id: 113, zh: "丽影奇兵之探秘埃及"},
        "emoji-riches": {id: 114, zh: "钞级表情包"},
        "sprmkt-spree": {id: 115, zh: "超市大血拼"},
        "cocktail-nite": {id: 117, zh: "夜醉佳人"},
        "mask-carnival": {id: 118, zh: "假面嘉年华"},
        "spirit-wonder": {id: 119, zh: "百鬼夜行"},
        "queen-banquet": {id: 120, zh: "韩宫御宴"},
        "dest-sun-moon": {id: 121, zh: "日月星辰"},
        "garuda-gems": {id: 122, zh: "神鹰宝石"},
        "rooster-rbl": {id: 123, zh: "斗鸡"},
        "battleground": {id: 124, zh: "绝地大逃杀"},
        "btrfly-blossom": {id: 125, zh: "蝶恋花"},
        "fortune-tiger": {id: 126, zh: "虎虎生财"},
        "speed-winner": {id: 127, zh: "极速赢家"},
        "legend-perseus": {id: 128, zh: "珀尔修斯传奇"},
        "win-win-fpc": {id: 129, zh: "发财鱼虾蟹"},
        "lucky-piggy": {id: 130, zh: "电玩金猪"},
        "wild-coaster": {id: 132, zh: "疯赚过山车"},
        "wild-bounty-sd": {id: 135, zh: "赏金大对决"},
        "prosper-ftree": {id: 1312883, zh: "黄金摇钱树"},
        "totem-wonders": {id: 1338274, zh: "图腾奇迹"},
        "asgardian-rs": {id: 1340277, zh: "维京纪元"},
        "alchemy-gold": {id: 1368367, zh: "炼金工坊"},
        "diner-delights": {id: 1372643, zh: "美食美刻"},
        "hawaiian-tiki": {id: 1381200, zh: "夏威夷探奇"},
        "fruity-candy": {id: 1397455, zh: "水果甜心"},
        "midas-fortune": {id: 1402846, zh: "点石成金"},
        "bakery-bonanza": {id: 1418544, zh: "烘焙总动员"},
        "rave-party-fvr": {id: 1420892, zh: "电音派对"},
        "myst-spirits": {id: 1432733, zh: "元素精灵"},
        "songkran-spl": {id: 1448762, zh: "泰嗨泼水节"},
        "dragon-hatch2": {id: 1451122, zh: "寻龙探宝2"},
        "cruise-royale": {id: 1473388, zh: "皇家游轮"},
        "ult-striker": {id: 1489936, zh: "金球射手"},
        "pinata-wins": {id: 1492288, zh: "墨西哥狂欢"},
        "wild-ape-3258": {id: 1508783, zh: "猿宇宙#3258"},
        "spr-golf-drive": {id: 1513328, zh: "超级高尔夫"},
        "ninja-raccoon": {id: 1529867, zh: "忍者小浣熊"},
        "fortune-rabbit": {id: 1543462, zh: "金钱兔"},
        "forge-wealth": {id: 1555350, zh: "铸造大师"},
        "wild-heist-co": {id: 1568554, zh: "怪盗神偷"},
        "gladi-glory": {id: 1572362, zh: "角斗士荣耀"},
        "mafia-mayhem": {id: 1580541, zh: "黑帮风云"},
        "safari-wilds": {id: 1594259, zh: "非洲大冒险"},
        "lucky-clover": {id: 1601012, zh: "幸运草之恋"},
        "werewolf-hunt": {id: 1615454, zh: "狼人传奇"},
        "anubis-wrath": {id: 1623475, zh: "阿努比斯"},
        "zombie-outbrk": {id: 1635221, zh: "丧尸危机"},
        "shark-bounty": {id: 1648578, zh: "鲨鱼赏金"},
        "tsar-treasures": {id: 1655268, zh: "沙皇宝藏"},
        "chocolate-deluxe": {id: 1666445, zh: "真爱巧克力"},
        "gemstones-gold": {id: 1671262, zh: "宝石矿工"},
        "cash-mania": {id: 1682240, zh: "快钱来了"},
        "fortune-dragon": {id: 1695365, zh: "金龙送宝"},
        "geisha-revenge": {id: 1702123, zh: "艺伎之刃"},
        "mystic-potions": {id: 1717688, zh: "魔法药水"},
        "three-cz-pigs": {id: 1727711, zh: "三只疯狂小猪"},
        "chicky-run": {id: 1738001, zh: "小鸡跑酷"},
        "wings-iguazu": {id: 1747549, zh: "南美之翼"},
        "museum-mystery": {id: 1755623, zh: "世界珍宝馆"},
        "yakuza-honor": {id: 1760238, zh: "极道荣耀"},
        "futebol-fever": {id: 1778752, zh: "热血足球"},
        "rio-fantasia": {id: 1786529, zh: "里约嘉年华"},
        "mr-treas-fort": {id: 1799745, zh: "宝藏大冒险"},
        "graffiti-rush": {id: 1804577, zh: "街头涂鸦"},
        "oishi-delights": {id: 1815268, zh: "美食夏日祭"},
        "doomsday-rampage": {id: 1827457, zh: "狂暴少女"},
        "jack-giant-hunt": {id: 1834850, zh: "魔豆传奇"},
        "mythical-gdn": {id: 1849515, zh: "四大神兽"},
        "incan-wonders": {id: 1850016, zh: "印加奇迹"},
        "dead-mans-riches": {id: 1865521, zh: "宝藏船说"},
        "fortune-snake": {id: 1879752, zh: "金蛇招财"},
        "knockout-riches": {id: 1881268, zh: "拳击玫瑰"},
        "dragons-treasure-quest": {id: 1897678, zh: "寻龙宝藏"},
        "grimm-bounty": {id: 1903012, zh: "格林赏金：糖果巫"},
        "galaxy-miner": {id: 1918451, zh: "银河宝藏"},
        "kraken-gold": {id: 1929177, zh: "海怪传说"},
        "diner-frenzy-spins": {id: 1935269, zh: "汉堡大升级"},
        "alibaba-cave": {id: 1940257, zh: "芝麻开门"},
        "inferno-mayhem": {id: 1950910, zh: "地狱狂响"},
        "pharaoh-royals": {id: 1964781, zh: "法老牌"},
        "majestic-emp": {id: 1971587, zh: "天竺王朝"},
        "forbid-alchemy": {id: 1981965, zh: "炼金术"},
        "mayan-destiny": {id: 1997301, zh: "玛雅黄金"},
        "poker-kingdom": {id: 2009635, zh: "扑克王国"},
        "skylight-wonder": {id: 2012025, zh: "宝石热气球"},
        "perfect-strike": {id: 2024510, zh: "保龄球之王"},
        "funky-fortunez": {id: 2035783, zh: "嘻哈派对"},
        "reel-royale-sd": {id: 2058347, zh: "擂台之王"},
        "mighty-mania": {id: 2081892, zh: "健身狂潮"},
        "fortune-horse": {id: 2100928, zh: "马上赢!"},
        "super-wildrix": {id: 2040102, zh: "超级百搭王"},
        "zombie-blaster": {id: 2075272, zh: "丧尸大作战"},
        "monkey-wild-pty": {id: 2090174, zh: "猴菇迷幻夜"},
        "tornado-rampg": {id: 2126622, zh: "直击龙卷风"},
        "farmstead-fort": {id: 2118946, zh: "大丰收"},
        "touchdown-wins": {id: 2152563, zh: "橄敢赢"},
        "prosper-lantern": {id: 2061925, zh: "天灯赐福"}
    };
    */

    var byId = {};
    function rebuildById() {
        byId = {};
        Object.keys(GAME_IDS).forEach(function (alias) {
            var g = GAME_IDS[alias];
            byId[String(g.id)] = { alias: alias, id: g.id, zh: g.zh };
        });
    }

    function gameListRows(list) {
        if (Array.isArray(list)) return list;
        if (list && Array.isArray(list.dt)) return list.dt;
        if (list && Array.isArray(list.data)) return list.data;
        if (list && list.dt && Array.isArray(list.dt.list)) return list.dt.list;
        return [];
    }

    function applyGameList(list) {
        var rows = gameListRows(list);
        Object.keys(GAME_IDS).forEach(function (k) { delete GAME_IDS[k]; });
        rows.forEach(function (item) {
            if (!item || item.code == null || item.code === '' || item.roomType == null || item.roomType === '') return;
            GAME_IDS[String(item.code)] = { id: item.roomType, zh: item.name || '' };
        });
        rebuildById();
        return Object.keys(GAME_IDS).length > 0;
    }

    function currentGameId() {
        var m = String(location.pathname || '').match(/\/(\d+)(?:\/|$)/);
        if (m) return m[1];
        var q = new URLSearchParams(location.search);
        return q.get('gi') || q.get('gid') || q.get('ogid') || '';
    }

    function clearAutoSpinState(g) {
        if (!g) return;
        g.apiRun = false;
        g.apiPaused = true;
        g.remainSpin = 0;
        g.autoSpin = 0;
        g.spinAt = 0;
        g.pendingResume = false;
        g.runnerReady = false;
    }

    function loadState() {
        try {
            var o = JSON.parse(sessionStorage.getItem(STORE) || '');
            if (o && o.games) {
                var cur = String(currentGameId() || '');
                o.games.forEach(function (g) {
                    g.spinAt = 0;
                    g.spinOnceAt = 0;
                    g.spinOnceTimer = 0;
                    g.runnerReady = false;
                    // 当前页游戏不续自动旋转；侧栏其它台保留剩余次数，等 UI 显示后再续
                    if (cur && String(g.id) === cur) {
                        clearAutoSpinState(g);
                        return;
                    }
                    if (g.apiRun && Number(g.remainSpin) > 0) {
                        g.apiPaused = true;
                        g.pendingResume = true;
                        // 不用上次缓存的 csList 判定就绪，等本页 runner 的 gameinfo
                        g.csList = [];
                        g.mlList = [];
                    } else {
                        clearAutoSpinState(g);
                    }
                });
                return o;
            }
        } catch (e) { /* ignore */ }
        return { games: [] };
    }
    function saveState(st) {
        try { sessionStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* ignore */ }
    }

    var state = loadState();
    var frames = {};
    var opening = false;
    // 点过「开始」后才允许显示多台；切游戏整页重载后会重新等开始
    var allowShowDock = false;

    function infoOf(id) { return byId[String(id)] || null; }
    window.ZSG_aliasByGameId = function (id) {
        var info = infoOf(id);
        return info ? info.alias : '';
    };

    function rememberCurrent() {
        var id = currentGameId();
        var info = infoOf(id);
        if (!info) return;
        var i;
        for (i = 0; i < state.games.length; i++) {
            if (String(state.games[i].id) === String(id)) {
                state.games[i].loginUrl = location.href;
                state.games[i].alias = info.alias;
                state.games[i].zh = info.zh;
                saveState(state);
                return;
            }
        }
        state.games.unshift({
            id: info.id,
            alias: info.alias,
            zh: info.zh,
            loginUrl: location.href,
            bet: 0,
            prize: 0
        });
        saveState(state);
    }

    function apiHostFromHost(hostname, protocol) {
        var parts = String(hostname || '').split('.').filter(Boolean);
        if (parts.length < 2) return '';
        return (protocol || 'https:') + '//api.' + parts.slice(-2).join('.');
    }

    function runnerUrl(game) {
        var u = new URL(game.loginUrl, location.href);
        var out = new URL(location.origin + '/common/multi-platform/api-runner.html');
        u.searchParams.forEach(function (v, k) { out.searchParams.set(k, v); });
        var curOr = new URLSearchParams(location.search).get('or');
        if (curOr) out.searchParams.set('or', curOr);
        out.searchParams.set('alias', game.alias);
        out.searchParams.set('gi', String(game.id));
        if (game.zh) out.searchParams.set('zh', game.zh);
        if (isFinite(Number(game.prize))) out.searchParams.set('prize', String(game.prize));
        out.searchParams.set('interval', String(SPIN_MS));
        // 一律 pause 加载，避免未显示多台就后台转；开转只走 postMessage
        out.searchParams.set('pause', '1');
        var apiHost = apiHostFromHost(location.hostname, location.protocol);
        if (apiHost) out.searchParams.set('apiHost', apiHost);
        return out.toString();
    }

    function clearApiFrames() {
        Object.keys(frames).forEach(function (id) {
            try { frames[id].remove(); } catch (e) { /* ignore */ }
            delete frames[id];
        });
    }

    function dockIsVisible() {
        return !!(allowShowDock && dock && dock.style.visibility === 'visible');
    }

    function mountApis() {
        // 多台 UI 未显示前不挂 runner，避免后台先跑 API
        if (!dockIsVisible()) {
            clearApiFrames();
            return;
        }
        var cur = String(currentGameId());
        var alive = {};
        state.games.forEach(function (g) {
            if (String(g.id) === cur || !g.loginUrl || !g.alias) return;
            alive[String(g.id)] = true;
            if (frames[String(g.id)]) return;
            // 新挂的 runner 要重新等 gameinfo，避免 postMessage 丢失
            g.runnerReady = false;
            var iframe = document.createElement('iframe');
            iframe.setAttribute('title', 'api ' + g.zh);
            iframe.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none';
            iframe.src = runnerUrl(g);
            (document.body || document.documentElement).appendChild(iframe);
            frames[String(g.id)] = iframe;
        });
        Object.keys(frames).forEach(function (id) {
            if (!alive[id]) {
                try { frames[id].remove(); } catch (e) { /* ignore */ }
                delete frames[id];
            }
        });
    }

    var resumeTimer = 0;
    function scheduleResumeAutoSpins() {
        if (resumeTimer) return;
        resumeTimer = setTimeout(function () {
            resumeTimer = 0;
            resumeAutoSpins();
        }, 400);
    }

    // 多台已显示且 runner 就绪后，按剩余次数续跑自动旋转
    function resumeAutoSpins() {
        if (!dockIsVisible()) return;
        var cur = String(currentGameId() || '');
        var waiting = false;
        state.games.forEach(function (g) {
            if (String(g.id) === cur) return;
            if (!g.pendingResume) return;
            if (!(Number(g.remainSpin) > 0)) {
                clearAutoSpinState(g);
                return;
            }
            if (!frames[String(g.id)]) {
                mountApis();
                waiting = true;
                return;
            }
            // 必须等本页 gameinfo，避免 iframe 未就绪时 postMessage 丢失只转一次/不转
            if (!g.runnerReady || !(g.csList && g.csList.length)) {
                waiting = true;
                return;
            }
            var left = Math.max(1, Number(g.remainSpin));
            g.pendingResume = false;
            g.apiPaused = false;
            g.apiRun = true;
            g.remainSpin = left;
            try {
                frames[String(g.id)].contentWindow.postMessage({
                    type: 'zsg-set-spin',
                    count: left
                }, '*');
            } catch (e) { /* ignore */ }
            playSpinBtnOnce(findSpinBtn(g), g);
        });
        saveState(state);
        renderCards();
        if (waiting) scheduleResumeAutoSpins();
    }

    function stopGameApi(g) {
        if (!g) return;
        g.apiPaused = true;
        g.apiRun = false;
        g.spinAt = 0;
        g.remainSpin = 0;
        g.autoSpin = 0;
        g.pendingResume = false;
        g.spinOnceAt = 0;
        clearTimeout(g.spinOnceTimer);
        g.spinOnceTimer = 0;
        var frame = frames[String(g.id)];
        if (frame && frame.contentWindow) {
            try { frame.contentWindow.postMessage({ type: 'zsg-runner-stop' }, '*'); } catch (e) { /* ignore */ }
        }
    }

    function pauseAllApis() {
        var cur = String(currentGameId());
        state.games.forEach(function (g) {
            if (String(g.id) === cur) return;
            stopGameApi(g);
        });
        saveState(state);
    }

    function fmt(n) {
        var v = Number(n);
        if (!isFinite(v)) return '0.00';
        return v.toFixed(2);
    }

    var dock, cards, picker, listEl, searchEl, toastEl, toastTimer, spinPop, betPop, exitPop, lowBalPop, listFailPop;
    var SPIN_OPTS = [10, 30, 50, 80, 1000];
    var spinGame = null;
    var spinPick = 1000;

    function showToast(msg, ms) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.style.display = 'block';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.style.display = 'none'; }, ms || 2200);
    }

    function iconUrl(id) {
        return asset('gameIcons/' + id + '.png');
    }

    function gameAtSlot(slot) {
        var cur = String(currentGameId() || '');
        var i;
        for (i = 0; i < state.games.length; i++) {
            var g = state.games[i];
            if (String(g.id) === cur) continue;
            if (Number(g.slot) === Number(slot)) return g;
        }
        return null;
    }

    function firstEmptySlot() {
        var s;
        for (s = 0; s < DOCK_SLOTS; s++) {
            if (!gameAtSlot(s)) return s;
        }
        return -1;
    }

    // 固定槽位：旧数据无 slot 时按现有顺序补齐，已占用槽位互不挤压
    function ensureSlots() {
        var cur = String(currentGameId() || '');
        var used = {};
        var need = [];
        state.games.forEach(function (g) {
            if (String(g.id) === cur) {
                g.slot = null;
                return;
            }
            var s = Number(g.slot);
            if (isFinite(s) && s >= 0 && s < DOCK_SLOTS && !used[s]) {
                g.slot = s;
                used[s] = g;
            } else {
                g.slot = null;
                need.push(g);
            }
        });
        need.forEach(function (g) {
            var s;
            for (s = 0; s < DOCK_SLOTS; s++) {
                if (!used[s]) {
                    g.slot = s;
                    used[s] = g;
                    return;
                }
            }
        });
    }

    function makeAddBtn(slot) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'add';
        btn.setAttribute('aria-label', '添加游戏');
        btn.setAttribute('data-slot', String(slot));
        btn.addEventListener('click', function () {
            addTargetSlot = slot;
            searchEl.value = '';
            renderPicker();
            picker.classList.add('show');
            placePicker();
            refreshSlices();
        });
        return btn;
    }

    function appendGameCard(g) {
        var card = document.createElement('div');
        card.className = 'zsg-md-card';
        card.setAttribute('data-id', String(g.id));
        if (g.slot != null) card.setAttribute('data-slot', String(g.slot));
        card.innerHTML =
            '<span class="card-bg"></span>' +
            '<div class="ico-col"><img class="ico" alt="" />' + (g.loadError ? '<img class="err-mask" alt="" />' : '') + '</div>' +
            '<div class="nums">' +
                '<div class="bet"><span class="bet-bg"></span><span class="zh">投注</span><b class="b"></b></div>' +
                '<div class="prize"><span class="zh">奖金</span><b class="p"></b></div>' +
            '</div>' +
            '<div class="spin"><span class="spin-hit"><img class="spin-btn" alt="" /><span class="spin-remain"></span></span><img class="spin-label" alt="自动旋转" /></div>' +
            '<button type="button" class="card-x" aria-label="关闭"><img alt="" /></button>';
        var img = card.querySelector('.ico');
        img.src = iconUrl(g.id);
        img.onerror = function () {
            img.style.display = 'none';
        };
        if (g.loadError) card.querySelector('.err-mask').src = UI_LOAD_ERR;
        var spinBtn = card.querySelector('.spin-btn');
        var spinRemain = card.querySelector('.spin-remain');
        spinBtn.src = UI_SPIN;
        if (g.apiRun && g.remainSpin != null && isFinite(Number(g.remainSpin))) {
            spinRemain.textContent = String(Math.max(0, Number(g.remainSpin)));
            spinRemain.style.display = 'flex';
        } else {
            spinRemain.textContent = '';
            spinRemain.style.display = 'none';
        }
        if (g.spinOnceAt && Date.now() - g.spinOnceAt < 3000) {
            spinBtn.classList.add('once');
            spinBtn.style.animationDelay = '-' + ((Date.now() - g.spinOnceAt) / 1000) + 's';
        }
        card.querySelector('.spin-label').src = UI_SPIN_LABEL;
        card.querySelector('.card-x img').src = UI_LIST_CLOSE;
        card.querySelector('.card-x').addEventListener('click', function (e) {
            e.stopPropagation();
            if (g.apiRun || frames[String(g.id)]) openExitPop(g);
            else closeGame(g);
        });
        card.querySelector('.spin-hit').addEventListener('click', function (e) {
            e.stopPropagation();
            if (g.apiRun) stopAutoSpin(g);
            else requestOneSpin(g, spinBtn);
        });
        card.querySelector('.spin-label').addEventListener('click', function (e) {
            e.stopPropagation();
            if (g.apiRun) return;
            openSpinPop(g);
        });
        card.querySelector('.bet').addEventListener('click', function (e) {
            e.stopPropagation();
            openBetPop(g);
        });
        card.querySelector('.b').textContent = fmt(g.bet);
        card.querySelector('.p').textContent = fmt(g.prize);
        card.addEventListener('click', function () { switchTo(g); });
        cards.appendChild(card);
    }

    function renderCards() {
        if (!cards) return;
        ensureSlots();
        cards.innerHTML = '';
        var s;
        for (s = 0; s < DOCK_SLOTS; s++) {
            var g = gameAtSlot(s);
            if (g) appendGameCard(g);
            else cards.appendChild(makeAddBtn(s));
        }
        syncBetBg();
        placeDock();
        refreshSlices();
    }

    function syncBetBg() {
        if (!dock) return;
        var nodes = dock.querySelectorAll('.zsg-md-card');
        var i;
        for (i = 0; i < nodes.length; i++) {
            var bet = nodes[i].querySelector('.bet');
            if (!bet) continue;
            bet.classList.toggle('on', !!(betGame && String(betGame.id) === nodes[i].getAttribute('data-id')));
        }
    }

    function closeGame(g) {
        if (betGame && String(betGame.id) === String(g.id)) closeBetPop();
        state.games = state.games.filter(function (item) { return String(item.id) !== String(g.id); });
        saveState(state);
        mountApis();
        renderCards();
    }

    function paintSpinOpts() {
        if (!spinPop) return;
        var opts = spinPop.querySelectorAll('.opt');
        var i;
        for (i = 0; i < opts.length; i++) {
            var el = opts[i];
            var on = Number(el.getAttribute('data-n')) === spinPick;
            el.classList.toggle('on', on);
            applySlice(el, on ? UI_OPT_ON : UI_OPT, el.classList.contains('wide') ? 78 : 57, 42, 0, 21, 0, 21);
        }
    }

    function blockOutsidePop(pop) {
        function stop(e) {
            if (e.target && e.target.closest && e.target.closest('.box')) return;
            e.preventDefault();
            e.stopPropagation();
        }
        ['pointerdown', 'pointerup', 'pointermove', 'click', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove', 'wheel', 'contextmenu'].forEach(function (type) {
            pop.addEventListener(type, stop, true);
        });
    }

    ['pointerdown', 'pointerup', 'pointermove', 'click', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove', 'wheel', 'contextmenu'].forEach(function (type) {
        window.addEventListener(type, function (e) {
            var pop = (listFailPop && listFailPop.classList.contains('show')) ? listFailPop : ((lowBalPop && lowBalPop.classList.contains('show')) ? lowBalPop : ((exitPop && exitPop.classList.contains('show')) ? exitPop : ((spinPop && spinPop.classList.contains('show')) ? spinPop : ((betPop && betPop.classList.contains('show')) ? betPop : null))));
            if (!pop) return;
            if (e.target && pop.contains(e.target) && e.target.closest && e.target.closest('.box')) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        }, true);
    });

    function findSpinBtn(g) {
        if (!cards || !g) return null;
        var card = cards.querySelector('.zsg-md-card[data-id="' + String(g.id) + '"]');
        return card ? card.querySelector('.spin-btn') : null;
    }

    function playSpinBtnOnce(btn, g) {
        g.spinOnceAt = Date.now();
        clearTimeout(g.spinOnceTimer);
        g.spinOnceTimer = setTimeout(function () {
            g.spinOnceAt = 0;
            g.spinOnceTimer = 0;
            var el = btn && btn.isConnected ? btn : findSpinBtn(g);
            if (el) {
                el.classList.remove('once');
                el.style.animationDelay = '';
            }
        }, 3000);
        var el = btn && btn.isConnected ? btn : findSpinBtn(g);
        if (!el) return;
        el.classList.remove('once');
        el.style.animationDelay = '';
        void el.offsetWidth;
        el.classList.add('once');
    }

    function syncSharedBalance(bl) {
        if (bl == null || !isFinite(Number(bl))) return;
        var v = Number(bl);
        state.games.forEach(function (item) { item.bl = v; });
    }

    function trySendManualSpin(g) {
        if (!g || !g.pendingManualSpin) return false;
        var frame = frames[String(g.id)];
        if (!frame || !frame.contentWindow) {
            mountApis();
            return false;
        }
        if (!g.runnerReady) return false;
        g.pendingManualSpin = false;
        try {
            frame.contentWindow.postMessage({ type: 'zsg-spin-once' }, '*');
        } catch (e) { return false; }
        return true;
    }

    function requestOneSpin(g, btn) {
        if (!g || g.apiRun) return;
        // 余额不足弹窗关闭后允许立刻重试，清掉动画锁
        g.spinOnceAt = 0;
        clearTimeout(g.spinOnceTimer);
        g.spinOnceTimer = 0;
        // 共用金额池：先 spin，再按返回判断余额不足
        g.apiPaused = false;
        g.noBalShown = false;
        g.pendingManualSpin = true;
        saveState(state);
        if (!frames[String(g.id)]) mountApis();
        // iframe 未就绪时留下 pendingManualSpin，等 gameinfo 再发
        trySendManualSpin(g);
        playSpinBtnOnce(btn || findSpinBtn(g), g);
    }

    function stopAutoSpin(g) {
        if (!g) return;
        g.apiRun = false;
        g.spinAt = 0;
        g.remainSpin = 0;
        g.autoSpin = 0;
        saveState(state);
        var frame = frames[String(g.id)];
        if (frame && frame.contentWindow) {
            try { frame.contentWindow.postMessage({ type: 'zsg-runner-stop' }, '*'); } catch (e) { /* ignore */ }
        }
        renderCards();
    }

    function openSpinPop(g) {
        if (!g || g.apiRun) return;
        spinGame = g;
        spinPick = (g && SPIN_OPTS.indexOf(Number(g.autoSpin)) >= 0) ? Number(g.autoSpin) : 1000;
        paintSpinOpts();
        if (picker) picker.classList.remove('show');
        closeBetPop();
        spinPop.classList.add('show');
        placeSpinPop();
    }

    function closeSpinPop() {
        if (spinPop) spinPop.classList.remove('show');
        spinGame = null;
    }

    function confirmSpinPop() {
        if (!spinGame) {
            closeSpinPop();
            return;
        }
        var g = spinGame;
        // 共用金额池：先开转，余额不足看 spin 返回再弹窗
        g.autoSpin = spinPick;
        g.remainSpin = spinPick;
        g.apiPaused = false;
        g.apiRun = true;
        g.spinAt = Date.now();
        g.noBalShown = false;
        saveState(state);
        if (!frames[String(g.id)]) mountApis();
        var frame = frames[String(g.id)];
        if (frame && frame.contentWindow) {
            frame.contentWindow.postMessage({ type: 'zsg-set-spin', count: spinPick }, '*');
        }
        playSpinBtnOnce(findSpinBtn(g), g);
        closeSpinPop();
        renderCards();
    }

    function placeSpinPop() {
        if (!spinPop || !spinPop.classList.contains('show') || !dock) return;
        var r = canvasBox();
        if (!r) return;
        var scale = r.width / 750;
        var box = spinPop.querySelector('.box');
        var dr = dock.getBoundingClientRect();
        box.style.transformOrigin = 'left top';
        box.style.transform = 'scale(' + scale + ')';
        box.style.left = dr.left + 'px';
        box.style.top = (dr.top - 332 * scale) + 'px';
    }

    var betGame = null;
    var betCs = null;
    var betMl = null;

    function sameNum(a, b) {
        return Math.abs(Number(a) - Number(b)) < 1e-6;
    }

    function fmtCount(n) {
        var v = Number(n);
        if (!isFinite(v)) return '0';
        return Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(2);
    }

    function wheelBox(key) {
        return betPop && betPop.querySelector('.wheel[data-k="' + key + '"] .rows');
    }

    function sizeBetPads(box) {
        var row = box.querySelector('.row');
        var rh = row ? row.offsetHeight : 44;
        var pad = Math.max(0, (box.clientHeight - rh) / 2);
        var pads = box.querySelectorAll('.pad');
        if (pads[0]) pads[0].style.height = pad + 'px';
        if (pads[1]) pads[1].style.height = pad + 'px';
    }

    function nearestBetRow(box) {
        var rows = box.querySelectorAll('.row');
        var mid = box.scrollTop + box.clientHeight / 2;
        var best = null;
        var bestD = Infinity;
        var i;
        for (i = 0; i < rows.length; i++) {
            var c = rows[i].offsetTop + rows[i].offsetHeight / 2;
            var d = Math.abs(c - mid);
            if (d < bestD) { bestD = d; best = rows[i]; }
        }
        return best;
    }

    function findWheelRow(box, match) {
        var rows = box.querySelectorAll('.row');
        var i;
        for (i = 0; i < rows.length; i++) {
            if (match(rows[i])) return rows[i];
        }
        return null;
    }

    function scrollRowIn(box, row, smooth) {
        if (!box || !row) return;
        if (!box.clientHeight) {
            requestAnimationFrame(function () { scrollRowIn(box, row, smooth); });
            return;
        }
        sizeBetPads(box);
        var top = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
        if (top < 0) top = 0;
        if (Math.abs(box.scrollTop - top) < 1) return;
        box._lock = true;
        if (smooth && box.scrollTo) box.scrollTo({ top: top, behavior: 'smooth' });
        else box.scrollTop = top;
        setTimeout(function () { box._lock = false; }, smooth ? 420 : 40);
    }

    function alignSide(key, smooth) {
        var box = wheelBox(key);
        if (!box) return;
        var row = findWheelRow(box, function (el) { return sameNum(el.getAttribute('data-v'), key === 'cs' ? betCs : betMl); });
        scrollRowIn(box, row, smooth);
    }

    function alignSum(smooth) {
        var box = wheelBox('sum');
        if (!box) return;
        var row = findWheelRow(box, function (el) {
            return sameNum(el.getAttribute('data-cs'), betCs) && sameNum(el.getAttribute('data-ml'), betMl);
        });
        scrollRowIn(box, row, smooth);
    }

    function alignWheels(smooth) {
        alignSide('cs', smooth);
        alignSide('ml', smooth);
        alignSum(smooth);
    }

    function onWheelEnd(key) {
        var box = wheelBox(key);
        if (!box || box._lock) return;
        var row = nearestBetRow(box);
        if (!row) return;
        scrollRowIn(box, row, true);
        if (key === 'cs') {
            betCs = Number(row.getAttribute('data-v'));
            alignSum(true);
        } else if (key === 'ml') {
            betMl = Number(row.getAttribute('data-ml') || row.getAttribute('data-v'));
            alignSum(true);
        } else {
            betCs = Number(row.getAttribute('data-cs'));
            betMl = Number(row.getAttribute('data-ml'));
            alignSide('cs', true);
            alignSide('ml', true);
        }
    }

    function bindWheel(key) {
        var box = wheelBox(key);
        if (!box || box._betBound) return;
        box._betBound = true;
        if ('onscrollend' in box) {
            box.addEventListener('scrollend', function () { onWheelEnd(key); });
        } else {
            var timer = 0;
            box.addEventListener('scroll', function () {
                if (box._lock) return;
                clearTimeout(timer);
                timer = setTimeout(function () { onWheelEnd(key); }, 120);
            });
        }
    }

    function pickWheel(key, row, smooth) {
        var box = wheelBox(key);
        scrollRowIn(box, row, smooth);
        if (key === 'cs') {
            betCs = Number(row.getAttribute('data-v'));
            alignSum(smooth);
        } else if (key === 'ml') {
            betMl = Number(row.getAttribute('data-v'));
            alignSum(smooth);
        } else {
            betCs = Number(row.getAttribute('data-cs'));
            betMl = Number(row.getAttribute('data-ml'));
            alignSide('cs', smooth);
            alignSide('ml', smooth);
        }
    }

    function fillWheel(key, makeRow) {
        var box = wheelBox(key);
        if (!box) return;
        box.innerHTML = '';
        var padTop = document.createElement('div');
        padTop.className = 'pad';
        box.appendChild(padTop);
        makeRow(function (row) { box.appendChild(row); });
        var padBot = document.createElement('div');
        padBot.className = 'pad';
        box.appendChild(padBot);
        bindWheel(key);
    }

    function selectBetRow(cs, ml, smooth) {
        betCs = Number(cs);
        betMl = Number(ml);
        alignWheels(!!smooth);
    }

    function renderBetRows(smooth) {
        if (!betPop || !betGame) return;
        var g = betGame;
        var base = betPop.querySelector('.base');
        if (base) base.textContent = fmtCount(g.mxl);
        fillWheel('cs', function (add) {
            g.csList.forEach(function (cs) {
                var row = document.createElement('button');
                row.type = 'button';
                row.className = 'row';
                row.setAttribute('data-v', String(cs));
                row.textContent = '¥' + fmt(cs);
                row.addEventListener('click', function () { pickWheel('cs', row, true); });
                add(row);
            });
        });
        fillWheel('ml', function (add) {
            g.mlList.forEach(function (ml) {
                var row = document.createElement('button');
                row.type = 'button';
                row.className = 'row';
                row.setAttribute('data-v', String(ml));
                row.textContent = fmtCount(ml);
                row.addEventListener('click', function () { pickWheel('ml', row, true); });
                add(row);
            });
        });
        var combos = [];
        g.csList.forEach(function (cs) {
            g.mlList.forEach(function (ml) {
                combos.push({ cs: Number(cs), ml: Number(ml), total: Number(g.mxl) * Number(ml) * Number(cs) });
            });
        });
        combos.sort(function (a, b) {
            if (a.total !== b.total) return a.total - b.total;
            if (a.cs !== b.cs) return a.cs - b.cs;
            return a.ml - b.ml;
        });
        fillWheel('sum', function (add) {
            combos.forEach(function (item) {
                var row = document.createElement('button');
                row.type = 'button';
                row.className = 'row';
                row.setAttribute('data-cs', String(item.cs));
                row.setAttribute('data-ml', String(item.ml));
                row.textContent = '¥' + fmt(item.total);
                row.addEventListener('click', function () { pickWheel('sum', row, true); });
                add(row);
            });
        });
        refreshSlices();
        selectBetRow(betCs, betMl, !!smooth);
    }

    function openBetPop(g) {
        if (!g || !g.csList || !g.csList.length || !g.mlList || !g.mlList.length || g.mxl == null) {
            showToast('投注数据加载中');
            return;
        }
        betGame = g;
        betCs = g.cs != null ? Number(g.cs) : Number(g.csList[0]);
        betMl = g.ml != null ? Number(g.ml) : Number(g.mlList[0]);
        var hit = false;
        var i, j;
        for (i = 0; i < g.csList.length && !hit; i++) {
            for (j = 0; j < g.mlList.length; j++) {
                if (sameNum(g.csList[i], betCs) && sameNum(g.mlList[j], betMl)) { hit = true; break; }
            }
        }
        if (!hit) {
            betCs = Number(g.csList[0]);
            betMl = Number(g.mlList[0]);
        }
        closeSpinPop();
        if (picker) picker.classList.remove('show');
        betPop.classList.add('show');
        renderBetRows();
        placeBetPop();
        syncBetBg();
    }

    function closeBetPop() {
        if (betPop) betPop.classList.remove('show');
        betGame = null;
        syncBetBg();
    }

    function confirmBetPop() {
        if (betGame) {
            betGame.cs = betCs;
            betGame.ml = betMl;
            if (betGame.mxl != null) betGame.bet = Number(betGame.mxl) * Number(betMl) * Number(betCs);
            betGame.noBalShown = false;
            saveState(state);
            var frame = frames[String(betGame.id)];
            if (frame && frame.contentWindow) {
                frame.contentWindow.postMessage({ type: 'zsg-set-bet', cs: betCs, ml: betMl }, '*');
            }
            renderCards();
        }
        closeBetPop();
    }

    function maxBetPop() {
        if (!betGame || !betGame.csList || !betGame.csList.length || !betGame.mlList || !betGame.mlList.length) return;
        betCs = Number(betGame.csList[0]);
        betMl = Number(betGame.mlList[0]);
        betGame.csList.forEach(function (n) { if (Number(n) > betCs) betCs = Number(n); });
        betGame.mlList.forEach(function (n) { if (Number(n) > betMl) betMl = Number(n); });
        selectBetRow(betCs, betMl, true);
    }

    function placeBetPop() {
        if (!betPop || !betPop.classList.contains('show') || !dock) return;
        var r = canvasBox();
        if (!r) return;
        var scale = r.width / 750;
        var box = betPop.querySelector('.box');
        var dr = dock.getBoundingClientRect();
        box.style.transformOrigin = 'left top';
        box.style.transform = 'scale(' + scale + ')';
        box.style.left = dr.left + 'px';
        box.style.top = (dr.top - 480 * scale) + 'px';
    }

    var exitGame = null;

    function openExitPop(g) {
        if (!g || !exitPop) return;
        exitGame = g;
        exitPop.querySelector('.ask').textContent = '确认退出' + (g.zh || '') + '?';
        closeSpinPop();
        closeBetPop();
        if (picker) picker.classList.remove('show');
        exitPop.classList.add('show');
        placeExitPop();
        refreshSlices();
    }

    function closeExitPop() {
        if (exitPop) exitPop.classList.remove('show');
        exitGame = null;
    }

    function confirmExitPop() {
        var g = exitGame;
        closeExitPop();
        if (g) closeGame(g);
    }

    function placeExitPop() {
        if (!exitPop || !exitPop.classList.contains('show')) return;
        var r = canvasBox();
        var viewW = r ? r.width : window.innerWidth;
        var viewH = r ? r.height : window.innerHeight;
        var viewL = r ? r.left : 0;
        var viewT = r ? r.top : 0;
        var scale = viewW / 750;
        var box = exitPop.querySelector('.box');
        box.style.transformOrigin = 'left top';
        box.style.transform = 'scale(' + scale + ')';
        box.style.left = (viewL + (viewW - 417 * scale) / 2) + 'px';
        box.style.top = (viewT + (viewH - 334 * scale) / 2) + 'px';
    }

    var lowBalGame = null;
    var lowBalOpen = false;

    function clearLowBalPending() {
        state.games.forEach(function (item) { item.pendingNoBal = false; });
    }

    function openLowBalPop(g) {
        if (!g || !lowBalPop) return;
        if (lowBalOpen || lowBalPop.classList.contains('show')) return;
        if (!allowShowDock) {
            clearLowBalPending();
            g.pendingNoBal = true;
            return;
        }
        clearLowBalPending();
        lowBalOpen = true;
        g.noBalShown = true;
        lowBalGame = g;
        g.apiRun = false;
        g.spinAt = 0;
        g.remainSpin = 0;
        g.autoSpin = 0;
        g.spinOnceAt = 0;
        clearTimeout(g.spinOnceTimer);
        g.spinOnceTimer = 0;
        g.pendingManualSpin = false;
        lowBalPop.querySelector('.name').textContent = g.zh || g.alias || '';
        lowBalPop.querySelector('.ico').src = iconUrl(g.id);
        closeSpinPop();
        closeBetPop();
        closeExitPop();
        if (picker) picker.classList.remove('show');
        lowBalPop.classList.add('show');
        placeLowBalPop();
        refreshSlices();
        renderCards();
    }

    function flushPendingLowBal() {
        if (!allowShowDock || lowBalOpen) return;
        var i;
        for (i = 0; i < state.games.length; i++) {
            if (state.games[i].pendingNoBal) {
                openLowBalPop(state.games[i]);
                return;
            }
        }
    }

    function closeLowBalPop() {
        if (lowBalGame) {
            lowBalGame.noBalShown = false;
            lowBalGame.spinOnceAt = 0;
            clearTimeout(lowBalGame.spinOnceTimer);
            lowBalGame.spinOnceTimer = 0;
        }
        if (lowBalPop) lowBalPop.classList.remove('show');
        lowBalOpen = false;
        lowBalGame = null;
        clearLowBalPending();
    }

    function viewLowBalPop() {
        var g = lowBalGame;
        closeLowBalPop();
        if (g) switchTo(g);
    }

    function openListFailPop() {
        if (!listFailPop) return;
        listFailPop.classList.add('show');
        placeListFailPop();
        refreshSlices();
    }

    function closeListFailPop() {
        if (listFailPop) listFailPop.classList.remove('show');
    }

    function placeListFailPop() {
        if (!listFailPop || !listFailPop.classList.contains('show')) return;
        var r = canvasBox();
        var viewW = r ? r.width : window.innerWidth;
        var viewH = r ? r.height : window.innerHeight;
        var viewL = r ? r.left : 0;
        var viewT = r ? r.top : 0;
        var scale = viewW / 750;
        var box = listFailPop.querySelector('.box');
        box.style.transformOrigin = 'left top';
        box.style.transform = 'scale(' + scale + ')';
        box.style.left = (viewL + (viewW - 417 * scale) / 2) + 'px';
        box.style.top = (viewT + (viewH - 334 * scale) / 2) + 'px';
    }

    function placeLowBalPop() {
        if (!lowBalPop || !lowBalPop.classList.contains('show')) return;
        var r = canvasBox();
        var viewW = r ? r.width : window.innerWidth;
        var viewH = r ? r.height : window.innerHeight;
        var viewL = r ? r.left : 0;
        var viewT = r ? r.top : 0;
        var scale = viewW / 750;
        var box = lowBalPop.querySelector('.box');
        box.style.transformOrigin = 'left top';
        box.style.transform = 'scale(' + scale + ')';
        box.style.left = (viewL + (viewW - 417 * scale) / 2) + 'px';
        box.style.top = (viewT + (viewH - 390 * scale) / 2) + 'px';
    }

    function keepQueryParams(url) {
        var out = new URL(url, location.href);
        var cur = new URLSearchParams(location.search);
        ['merchant'].forEach(function (k) {
            var v = cur.get(k);
            if (v != null && v !== '' && !out.searchParams.get(k)) out.searchParams.set(k, v);
        });
        return out.toString();
    }

    // 只比 host、or；有不同才一起替换 host、or、__hv
    function alignGameUrlWithMain(gameUrl) {
        if (!gameUrl) return gameUrl;
        var out;
        try { out = new URL(gameUrl, location.href); } catch (e0) { return gameUrl; }
        var mainHost = location.hostname || '';
        var mainQs = new URLSearchParams(location.search);
        var mainOr = mainQs.get('or') || '';
        var sameHost = !mainHost || out.hostname === mainHost;
        var sameOr = !mainOr || (out.searchParams.get('or') || '') === mainOr;
        if (sameHost && sameOr) return out.toString();
        if (mainHost) {
            out.protocol = location.protocol;
            out.hostname = mainHost;
            if (location.port) out.port = location.port;
            else out.port = '';
        }
        if (mainOr) out.searchParams.set('or', mainOr);
        var mainHv = mainQs.get('__hv');
        if (mainHv != null && mainHv !== '') out.searchParams.set('__hv', mainHv);
        return out.toString();
    }

    function placeLoginUrl(id, url) {
        url = keepQueryParams(url);
        var i;
        for (i = 0; i < state.games.length; i++) {
            if (String(state.games[i].id) === String(id)) {
                state.games[i].loginUrl = url;
                saveState(state);
                return state.games[i].loginUrl;
            }
        }
        return url;
    }

    async function switchTo(g) {
        if (!g || opening) return;
        opening = true;
        try {
            rememberCurrent();
            var curId = String(currentGameId() || '');
            var slot = g.slot;
            // 切过去的这台不再保留自动旋转；其它侧栏台保留剩余次数等显示后续跑
            clearAutoSpinState(g);
            g.slot = null;
            state.games.forEach(function (item) {
                if (String(item.id) === String(g.id)) return;
                if (String(item.id) === curId) item.slot = slot;
                if (item.apiRun && Number(item.remainSpin) > 0) {
                    item.apiPaused = true;
                    item.pendingResume = true;
                } else if (!item.apiRun) {
                    clearAutoSpinState(item);
                }
            });
            saveState(state);
            var url = placeLoginUrl(g.id, await fetchGameUrl(g.alias));
            try { sessionStorage.setItem(STORE_KEEP, '1'); } catch (eKeep) { /* ignore */ }
            location.href = url;
        } catch (err) {
            opening = false;
            showToast('进入失败：' + (err && err.message ? err.message : err));
        }
    }

    function syncDockAfterNav() {
        var cur = String(currentGameId() || '');
        var prev = '';
        var keep = false;
        try {
            prev = sessionStorage.getItem(STORE_CUR) || '';
            keep = sessionStorage.getItem(STORE_KEEP) === '1';
            sessionStorage.removeItem(STORE_KEEP);
            if (cur) sessionStorage.setItem(STORE_CUR, cur);
        } catch (e) { /* ignore */ }
        if (keep || !prev || !cur || prev === cur) return;
        state.games = [];
        saveState(state);
    }

    function usedIds() {
        var set = {};
        state.games.forEach(function (g) { set[String(g.id)] = true; });
        var cur = currentGameId();
        if (cur) set[String(cur)] = true;
        return set;
    }

    function renderPicker() {
        var q = (searchEl.value || '').trim().toLowerCase();
        var used = usedIds();
        listEl.innerHTML = '';
        Object.keys(GAME_IDS).forEach(function (alias) {
            var g = GAME_IDS[alias];
            var hay = (g.zh + ' ' + alias + ' ' + g.id).toLowerCase();
            if (q && hay.indexOf(q) < 0) return;
            var opened = !!used[String(g.id)];
            var item = document.createElement('div');
            item.className = 'zsg-md-item' + (opened ? ' used' : '');
            item.innerHTML = '<div class="ico"><img class="face" alt="" />' + (opened ? '<img class="mask" alt="" />' : '') + '</div>';
            var im = item.querySelector('.face');
            im.src = iconUrl(g.id);
            im.onerror = function () { im.style.visibility = 'hidden'; };
            if (opened) item.querySelector('.mask').src = UI_GAMING;
            if (!opened) item.addEventListener('click', function () { addGame(alias); });
            listEl.appendChild(item);
        });
    }

    // 旧：商户加密接口生成登录链接（暂保留）
    // async function fetchGameLoginUrl(gameId) {
    //     var timestamp = Math.floor(Date.now() / 1000);
    //     var paramData = { op: '1', userId: ACCOUNT, gameType: parseInt(gameId, 10), language: 'zh_CN', currency: 'CNY' };
    //     var paramString = Object.keys(paramData).map(function (k) { return k + '=' + paramData[k]; }).join('&');
    //     var requestUrl = BASE_URL + '/test/generate-encrypted-data'
    //         + '?merchantId=' + MERCHANT_ID
    //         + '&aes-key=' + AES_KEY
    //         + '&md5-key=' + MD5_KEY
    //         + '&timestamp=' + timestamp
    //         + '&param=' + encodeURIComponent(paramString);
    //     var response = await fetch(requestUrl, { method: 'POST' });
    //     var responseText = await response.text();
    //     var paramMatch = responseText.match(/加密后的参数：\s*([\S]+)/);
    //     var signMatch = responseText.match(/MD5 数字签名：\s*([\S]+)/);
    //     if (!paramMatch || !signMatch) throw new Error('解析加密参数失败');
    //     var doUrl = BASE_URL + '/merchant/v2/do'
    //         + '?merchantId=' + MERCHANT_ID
    //         + '&timestamp=' + timestamp
    //         + '&param=' + paramMatch[1]
    //         + '&sign=' + signMatch[1];
    //     var doResp = await fetch(doUrl, { method: 'GET' });
    //     var respJson = JSON.parse(await doResp.text());
    //     if (!respJson || !respJson.data || !respJson.data.loginUrl) {
    //         throw new Error((respJson && (respJson.errMsg || respJson.msg)) || '无 loginUrl');
    //     }
    //     return respJson.data.loginUrl;
    // }

    // 旧：用当前页登录链接，把路径和 gi/gid/ogid 换成目标游戏 id。
    // function buildLoginUrl(gameId) {
    //     var u = new URL(location.href);
    //     var cur = String(currentGameId() || '');
    //     var next = String(gameId);
    //     if (cur && u.pathname.indexOf('/' + cur) >= 0) {
    //         u.pathname = u.pathname.replace('/' + cur, '/' + next);
    //     } else {
    //         u.pathname = u.pathname.replace(/\/\d+(?=\/|$)/, '/' + next);
    //     }
    //     ['gi', 'gid', 'ogid'].forEach(function (k) {
    //         if (u.searchParams.has(k)) u.searchParams.set(k, next);
    //     });
    //     return u.toString();
    // }

    function md5bytes(str) {
        function add32(a, b) { return (a + b) & 0xffffffff; }
        function cmn(q, a, b, x, s, t) {
            a = add32(add32(a, q), add32(x, t));
            return add32((a << s) | (a >>> (32 - s)), b);
        }
        function ff(a, b, c, d, x, s, t) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
        function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
        function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
        function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | ~d), a, b, x, s, t); }
        function cycle(state, k) {
            var a = state[0], b = state[1], c = state[2], d = state[3];
            a = ff(a, b, c, d, k[0], 7, -680876936); d = ff(d, a, b, c, k[1], 12, -389564586); c = ff(c, d, a, b, k[2], 17, 606105819); b = ff(b, c, d, a, k[3], 22, -1044525330);
            a = ff(a, b, c, d, k[4], 7, -176418897); d = ff(d, a, b, c, k[5], 12, 1200080426); c = ff(c, d, a, b, k[6], 17, -1473231341); b = ff(b, c, d, a, k[7], 22, -45705983);
            a = ff(a, b, c, d, k[8], 7, 1770035416); d = ff(d, a, b, c, k[9], 12, -1958414417); c = ff(c, d, a, b, k[10], 17, -42063); b = ff(b, c, d, a, k[11], 22, -1990404162);
            a = ff(a, b, c, d, k[12], 7, 1804603682); d = ff(d, a, b, c, k[13], 12, -40341101); c = ff(c, d, a, b, k[14], 17, -1502002290); b = ff(b, c, d, a, k[15], 22, 1236535329);
            a = gg(a, b, c, d, k[1], 5, -165796510); d = gg(d, a, b, c, k[6], 9, -1069501632); c = gg(c, d, a, b, k[11], 14, 643717713); b = gg(b, c, d, a, k[0], 20, -373897302);
            a = gg(a, b, c, d, k[5], 5, -701558691); d = gg(d, a, b, c, k[10], 9, 38016083); c = gg(c, d, a, b, k[15], 14, -660478335); b = gg(b, c, d, a, k[4], 20, -405537848);
            a = gg(a, b, c, d, k[9], 5, 568446438); d = gg(d, a, b, c, k[14], 9, -1019803690); c = gg(c, d, a, b, k[3], 14, -187363961); b = gg(b, c, d, a, k[8], 20, 1163531501);
            a = gg(a, b, c, d, k[13], 5, -1444681467); d = gg(d, a, b, c, k[2], 9, -51403784); c = gg(c, d, a, b, k[7], 14, 1735328473); b = gg(b, c, d, a, k[12], 20, -1926607734);
            a = hh(a, b, c, d, k[5], 4, -378558); d = hh(d, a, b, c, k[8], 11, -2022574463); c = hh(c, d, a, b, k[11], 16, 1839030562); b = hh(b, c, d, a, k[14], 23, -35309556);
            a = hh(a, b, c, d, k[1], 4, -1530992060); d = hh(d, a, b, c, k[4], 11, 1272893353); c = hh(c, d, a, b, k[7], 16, -155497632); b = hh(b, c, d, a, k[10], 23, -1094730640);
            a = hh(a, b, c, d, k[13], 4, 681279174); d = hh(d, a, b, c, k[0], 11, -358537222); c = hh(c, d, a, b, k[3], 16, -722521979); b = hh(b, c, d, a, k[6], 23, 76029189);
            a = hh(a, b, c, d, k[9], 4, -640364487); d = hh(d, a, b, c, k[12], 11, -421815835); c = hh(c, d, a, b, k[15], 16, 530742520); b = hh(b, c, d, a, k[2], 23, -995338651);
            a = ii(a, b, c, d, k[0], 6, -198630844); d = ii(d, a, b, c, k[7], 10, 1126891415); c = ii(c, d, a, b, k[14], 15, -1416354905); b = ii(b, c, d, a, k[5], 21, -57434055);
            a = ii(a, b, c, d, k[12], 6, 1700485571); d = ii(d, a, b, c, k[3], 10, -1894986606); c = ii(c, d, a, b, k[10], 15, -1051523); b = ii(b, c, d, a, k[1], 21, -2054922799);
            a = ii(a, b, c, d, k[8], 6, 1873313359); d = ii(d, a, b, c, k[15], 10, -30611744); c = ii(c, d, a, b, k[6], 15, -1560198380); b = ii(b, c, d, a, k[13], 21, 1309151649);
            a = ii(a, b, c, d, k[4], 6, -145523070); d = ii(d, a, b, c, k[11], 10, -1120210379); c = ii(c, d, a, b, k[2], 15, 718787259); b = ii(b, c, d, a, k[9], 21, -343485551);
            state[0] = add32(a, state[0]); state[1] = add32(b, state[1]); state[2] = add32(c, state[2]); state[3] = add32(d, state[3]);
        }
        var n = str.length;
        var state = [1732584193, -271733879, -1732584194, 271733878];
        var i;
        for (i = 64; i <= n; i += 64) {
            var blk = [];
            var chunk = str.substring(i - 64, i);
            var j;
            for (j = 0; j < 64; j += 4) {
                blk[j >> 2] = chunk.charCodeAt(j) + (chunk.charCodeAt(j + 1) << 8) + (chunk.charCodeAt(j + 2) << 16) + (chunk.charCodeAt(j + 3) << 24);
            }
            cycle(state, blk);
        }
        var rest = str.substring(i - 64);
        var tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (i = 0; i < rest.length; i++) tail[i >> 2] |= rest.charCodeAt(i) << ((i % 4) << 3);
        tail[i >> 2] |= 0x80 << ((i % 4) << 3);
        if (i > 55) {
            cycle(state, tail);
            tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        }
        tail[14] = n * 8;
        cycle(state, tail);
        function word(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
        return word(state[0]).concat(word(state[1]), word(state[2]), word(state[3]));
    }

    var SBOX = [99,124,119,123,242,107,111,197,48,1,103,43,254,215,171,118,202,130,201,125,250,89,71,240,173,212,162,175,156,164,114,192,183,253,147,38,54,63,247,204,52,165,229,241,113,216,49,21,4,199,35,195,24,150,5,154,7,18,128,226,235,39,178,117,9,131,44,26,27,110,90,160,82,59,214,179,41,227,47,132,83,209,0,237,32,252,177,91,106,203,190,57,74,76,88,207,208,239,170,251,67,77,51,133,69,249,2,127,80,60,159,168,81,163,64,143,146,157,56,245,188,182,218,33,16,255,243,210,205,12,19,236,95,151,68,23,196,167,126,61,100,93,25,115,96,129,79,220,34,42,144,136,70,238,184,20,222,94,11,219,224,50,58,10,73,6,36,92,194,211,172,98,145,149,228,121,231,200,55,109,141,213,78,169,108,86,244,234,101,122,174,8,186,120,37,46,28,166,180,198,232,221,116,31,75,189,139,138,112,62,181,102,72,3,246,14,97,53,87,185,134,193,29,158,225,248,152,17,105,217,142,148,155,30,135,233,206,85,40,223,140,161,137,13,191,230,66,104,65,153,45,15,176,84,187,22];
    var INV = [];
    for (var si = 0; si < 256; si++) INV[SBOX[si]] = si;

    function xtime(a) { return ((a << 1) ^ ((a & 128) ? 27 : 0)) & 255; }
    function mul(a, b) {
        var p = 0;
        for (var i = 0; i < 8; i++) {
            if (b & 1) p ^= a;
            var hi = a & 128;
            a = (a << 1) & 255;
            if (hi) a ^= 27;
            b >>= 1;
        }
        return p;
    }
    function expandKey(key) {
        var w = key.slice();
        var rcon = 1;
        while (w.length < 176) {
            var t0 = w[w.length - 4], t1 = w[w.length - 3], t2 = w[w.length - 2], t3 = w[w.length - 1];
            if (w.length % 16 === 0) {
                var tmp = t0;
                t0 = SBOX[t1] ^ rcon; t1 = SBOX[t2]; t2 = SBOX[t3]; t3 = SBOX[tmp];
                rcon = xtime(rcon);
            }
            var base = w.length - 16;
            w.push(w[base] ^ t0);
            w.push(w[base + 1] ^ t1);
            w.push(w[base + 2] ^ t2);
            w.push(w[base + 3] ^ t3);
        }
        return w;
    }
    function addRound(s, w, off) { for (var i = 0; i < 16; i++) s[i] ^= w[off + i]; }
    function invShift(s) {
        var t = s.slice();
        s[1] = t[13]; s[5] = t[1]; s[9] = t[5]; s[13] = t[9];
        s[2] = t[10]; s[6] = t[14]; s[10] = t[2]; s[14] = t[6];
        s[3] = t[7]; s[7] = t[11]; s[11] = t[15]; s[15] = t[3];
    }
    function invSub(s) { for (var i = 0; i < 16; i++) s[i] = INV[s[i]]; }
    function invMix(s) {
        for (var c = 0; c < 4; c++) {
            var i = c * 4;
            var a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
            s[i] = mul(a0, 14) ^ mul(a1, 11) ^ mul(a2, 13) ^ mul(a3, 9);
            s[i + 1] = mul(a0, 9) ^ mul(a1, 14) ^ mul(a2, 11) ^ mul(a3, 13);
            s[i + 2] = mul(a0, 13) ^ mul(a1, 9) ^ mul(a2, 14) ^ mul(a3, 11);
            s[i + 3] = mul(a0, 11) ^ mul(a1, 13) ^ mul(a2, 9) ^ mul(a3, 14);
        }
    }
    function decryptBlock(block, w) {
        var s = block.slice();
        addRound(s, w, 160);
        for (var r = 9; r >= 1; r--) {
            invShift(s); invSub(s); addRound(s, w, r * 16); invMix(s);
        }
        invShift(s); invSub(s); addRound(s, w, 0);
        return s;
    }
    function b64bytes(s) {
        var bin;
        try { bin = atob(s); } catch (e) { return []; }
        var out = [];
        for (var i = 0; i < bin.length; i++) out.push(bin.charCodeAt(i) & 255);
        return out;
    }
    function decryptMerchant(b64, uid) {
        var data = b64bytes(b64);
        if (!data.length || data.length % 16) return '';
        var w = expandKey(md5bytes(String(uid)));
        var plain = [];
        for (var i = 0; i < data.length; i += 16) plain = plain.concat(decryptBlock(data.slice(i, i + 16), w));
        var pad = plain[plain.length - 1];
        if (pad < 1 || pad > 16) return '';
        var pi;
        for (pi = 0; pi < pad; pi++) if (plain[plain.length - 1 - pi] !== pad) return '';
        plain = plain.slice(0, plain.length - pad);
        return plain.map(function (n) { return String.fromCharCode(n); }).join('');
    }

    function merchantParams(qs) {
        var raw = qs.get('merchant');
        if (!raw) return null;
        var uid = qs.get('uid') || '';
        if (!uid) {
            // console.log('[multiPlatform] merchant 缺少 uid');
            return null;
        }
        var b64 = raw;
        if (b64.indexOf('%') >= 0) {
            try { b64 = decodeURIComponent(b64); } catch (e1) { /* 已是明文 */ }
        }
        var plain = decryptMerchant(b64, uid);
        if (!plain || plain.indexOf('=') < 0) {
            // console.log('[multiPlatform] merchant 解密失败', { uid: uid, merchant: b64 });
            return null;
        }
        var parsed = new URLSearchParams(plain);
        var obj = {};
        parsed.forEach(function (v, k) { obj[k] = v; });
        // console.log('[multiPlatform] merchant 明文', plain);
        // console.log('[multiPlatform] merchant 解析', obj);
        return parsed;
    }
    async function fetchGameList() {
        var qs = new URLSearchParams(location.search);
        var atk = qs.get('ops') || '';
        var tid = qs.get('tid') || '';
        if (!atk || !tid) {
            // console.log('[multiPlatform] GameList 缺少参数', { atk: atk, tid: tid });
            return null;
        }
        var apiHost = apiHostFromHost(location.hostname, location.protocol);
        if (!apiHost) {
            // console.log('[multiPlatform] GameList 无法解析接口域名');
            return null;
        }
        var url = apiHost + '/web-api/auth/session/v2/GameList';
        var body = new URLSearchParams();
        body.set('tid', tid);
        body.set('atk', atk);
        if (!qs.get('merchant')) {
            // console.log('[multiPlatform] GameList 无 merchant 参数');
        }
        var extra = merchantParams(qs);
        if (extra) {
            extra.forEach(function (v, k) {
                if (k !== 'tid' && k !== 'atk') body.set(k, v);
            });
        }
        // console.log('[multiPlatform] GameList POST', url, body.toString());
        var resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString(),
            credentials: 'omit'
        });
        if (!resp.ok) throw new Error('GameList ' + resp.status);
        var text = await resp.text();
        var json;
        try { json = JSON.parse(text); } catch (e) { throw new Error('GameList 非 JSON'); }
        return json;
    }

    // 空表 = 空数组（[] / dt|data|list 为空数组）算成功；解析不出数组才算失败
    function gameListFailed(json) {
        if (json == null || typeof json !== 'object') return true;
        if (!Array.isArray(json)) {
            if (json.err != null) return true;
            if (json.error != null && Number(json.error) !== 0) return true;
        }
        if (Array.isArray(json)) return false;
        if (Array.isArray(json.dt) || Array.isArray(json.data)) return false;
        if (json.dt && Array.isArray(json.dt.list)) return false;
        return true;
    }

    function waitMs(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    // 连续请求 3 次，间隔 5 秒；空数组算成功。仍失败弹窗并返回 null
    async function fetchGameListRetry() {
        var i;
        for (i = 0; i < 3; i++) {
            try {
                var json = await fetchGameList();
                if (json === null) break;
                if (!gameListFailed(json)) return json;
            } catch (e) { /* 网络或 HTTP */ }
            if (i < 2) await waitMs(5000);
        }
        openListFailPop();
        return null;
    }

    async function fetchGameUrl(alias) {
        var qs = new URLSearchParams(location.search);
        var ops = qs.get('ops') || '';
        if (!ops) throw new Error('缺少 ops');
        var gameAlias = String(alias || '');
        if (!gameAlias || !GAME_IDS[gameAlias]) throw new Error('无效游戏别名');
        var apiHost = apiHostFromHost(location.hostname, location.protocol);
        if (!apiHost) throw new Error('无法解析接口域名');
        var url = apiHost + '/web-api/auth/session/v2/GameUrl';
        var body = new URLSearchParams();
        body.set('atk', ops);
        body.set('gameid', gameAlias);
        body.set('channelUrl', (location.protocol || 'https:') + '//' + (location.hostname || ''));
        body.set('domain', qs.get('or') || '');
        var resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString(),
            credentials: 'omit'
        });
        var json = JSON.parse(await resp.text());
        if (!json || (json.error != null && Number(json.error) !== 0) || json.err != null) {
            var err = json && (json.err || json.msg || json.error);
            throw new Error((err && (err.msg || err.cd)) || String(err) || '获取链接失败');
        }
        var gameUrl = json.url || '';
        if (!gameUrl) throw new Error('无游戏链接');
        return alignGameUrlWithMain(gameUrl);
    }

    async function addGame(alias) {
        if (opening) return;
        var g = GAME_IDS[alias];
        if (!g) return;
        if (usedIds()[String(g.id)]) {
            showToast('该游戏已在列表');
            return;
        }
        rememberCurrent();
        ensureSlots();
        var slot = addTargetSlot;
        addTargetSlot = null;
        if (slot == null || slot < 0 || slot >= DOCK_SLOTS || gameAtSlot(slot)) {
            slot = firstEmptySlot();
        }
        if (slot < 0) {
            showToast('最多同时 ' + MAX + ' 个（含当前）');
            return;
        }
        opening = true;
        picker.classList.remove('show');
        try {
            var url = await fetchGameUrl(alias);
            state.games.push({
                id: g.id,
                alias: alias,
                zh: g.zh,
                loginUrl: '',
                bet: 0,
                prize: 0,
                awaitBet: true,
                apiPaused: true,
                apiRun: false,
                slot: slot
            });
            placeLoginUrl(g.id, url);
            mountApis();
            renderCards();
        } catch (err) {
            showToast('进入失败：' + (err && err.message ? err.message : err));
        } finally {
            opening = false;
        }
    }

    function buildUi() {
        var css = document.createElement('style');
        css.textContent = [
            '#zsg-md,#zsg-md *{box-sizing:border-box;margin:0;padding:0}',
            '#zsg-md,#zsg-md-picker,#zsg-md img,#zsg-md-picker img{-webkit-user-drag:none;user-select:none;-webkit-user-select:none}',
            '#zsg-md{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:1px;visibility:hidden;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif;-webkit-backface-visibility:hidden;backface-visibility:hidden}',
            '#zsg-md .tab{position:relative;width:66px;height:227px;flex:0 0 66px;border:0;padding:16px 0 12px;cursor:pointer;background:none;display:flex;flex-direction:column;align-items:center;justify-content:space-between}',
            '#zsg-md .tab-bg{position:absolute;inset:0;background:none;pointer-events:none}',
            '#zsg-md.side-left .tab-bg{transform:scaleX(-1)}',
            '#zsg-md .tab-text{position:relative;z-index:1;width:36px;height:140px;display:block;object-fit:contain}',
            '#zsg-md .tab-arrow{position:relative;z-index:1;width:42px;height:42px;display:block}',
            '#zsg-md.side-right.collapsed .tab-arrow{transform:none}',
            '#zsg-md.side-right:not(.collapsed) .tab-arrow{transform:scaleX(-1)}',
            '#zsg-md.side-left.collapsed .tab-arrow{transform:scaleX(-1)}',
            '#zsg-md.side-left:not(.collapsed) .tab-arrow{transform:none}',
            '#zsg-md.collapsed .tab{touch-action:none;cursor:grab}',
            '#zsg-md.dragging .tab{cursor:grabbing}',
            '#zsg-md.side-left .body{order:1}',
            '#zsg-md.side-left .tab{order:2}',
            '#zsg-md.side-right .tab{order:1}',
            '#zsg-md.side-right .body{order:2}',
            '#zsg-md .body{width:350px;flex:0 0 350px;background:transparent;display:block}',
            '#zsg-md .card-x{position:absolute;top:0;right:0;width:42px;height:42px;z-index:4;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md .card-x img{width:42px;height:42px;display:block}',
            '#zsg-md .cards{width:350px;display:flex;flex-direction:column;gap:1px}',
            '#zsg-md.collapsed .body{display:none}',
            '#zsg-md .zsg-md-card{position:relative;width:350px;height:113px;display:flex;gap:8px;align-items:center;padding:6px 10px;cursor:pointer;background:none}',
            '#zsg-md .card-bg{position:absolute;inset:0;background:none;pointer-events:none}',
            '#zsg-md .ico-col{width:100px;flex-shrink:0;position:relative;z-index:1}',
            '#zsg-md .ico{width:100px;height:100px;border-radius:18px;object-fit:cover;background:#efe2c8;display:block}',
            '#zsg-md .err-mask{position:absolute;left:0;top:0;width:100px;height:100px;border-radius:18px;object-fit:cover;display:block}',
            '#zsg-md .nums{flex:1;min-width:0;height:100px;display:flex;flex-direction:column;justify-content:space-between;align-items:stretch;z-index:1}',
            '#zsg-md .bet{position:relative;height:50px;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:1}',
            '#zsg-md .bet-bg{position:absolute;inset:0;z-index:0;background:none;pointer-events:none;opacity:0}',
            '#zsg-md .bet.on .bet-bg{opacity:1}',
            '#zsg-md .prize{height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center}',
            '#zsg-md .bet .zh,#zsg-md .bet b{position:relative;z-index:1}',
            '#zsg-md .bet .zh,#zsg-md .bet b,#zsg-md .prize .zh,#zsg-md .prize b{font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif;font-weight:500;font-size:22px;line-height:1;letter-spacing:0;text-align:center;vertical-align:middle;color:#714003}',
            '#zsg-md .spin{width:94px;flex:0 0 94px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;z-index:1}',
            '@keyframes zsg-md-roll-once{from{transform:rotate(0deg)}to{transform:rotate(1080deg)}}',
            '#zsg-md .spin-hit{position:relative;width:50px;height:50px;flex:none;cursor:pointer}',
            '#zsg-md .spin-btn{width:50px;height:50px;display:block;transform-origin:center center}',
            '#zsg-md .spin-btn.once{animation:zsg-md-roll-once 3s cubic-bezier(0.1,0.7,0.2,1) forwards}',
            '#zsg-md .spin-remain{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei",sans-serif;font-size:16px;font-weight:700;line-height:1;color:#714003;text-shadow:0 0 2px #fff,0 1px 2px rgba(255,255,255,.9);pointer-events:none;z-index:1}',
            '#zsg-md .spin-label{width:94px;height:34px;display:block;object-fit:contain;cursor:pointer}',
            '#zsg-md .add{width:350px;height:113px;border:0;padding:0;cursor:pointer;background:transparent;display:block}',
            '#zsg-md-picker,#zsg-md-picker *{box-sizing:border-box}',
            '#zsg-md-picker{position:fixed;inset:0;z-index:2147483001;display:none;background:transparent}',
            '#zsg-md-picker.show{display:block}',
            '#zsg-md-picker .box{position:fixed;width:716px;height:800px;display:flex;flex-direction:column;padding:8px 10px 12px;overflow:visible;background:none}',
            '#zsg-md-picker .search{height:72px;flex:none;display:flex;align-items:center;gap:8px;padding:0 14px 0 10px;background:none}',
            '#zsg-md-picker .search-ico{width:36px;height:36px;flex:none;display:block;pointer-events:none}',
            '#zsg-md-picker input{flex:1;min-width:0;height:36px;border:0;margin:0;padding:0;background:transparent;color:#fff;font-size:28px;outline:none}',
            '#zsg-md-picker input::placeholder{color:rgba(255,255,255,.9)}',
            '#zsg-md-picker .list{flex:none;width:648px;height:648px;margin-top:12px;overflow-x:hidden;overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;display:grid;grid-template-columns:repeat(4,150px);grid-auto-rows:150px;justify-content:start;align-content:start;gap:16px}',
            '#zsg-md-picker .list::-webkit-scrollbar{width:0;height:0;display:none}',
            '#zsg-md-picker .zsg-md-item{width:150px;height:150px;cursor:pointer;background:transparent}',
            '#zsg-md-picker .ico{width:150px;height:150px;position:relative}',
            '#zsg-md-picker .zsg-md-item .face{width:150px;height:150px;border-radius:18px;object-fit:cover;display:block;background:#efe2c8}',
            '#zsg-md-picker .zsg-md-item .mask{position:absolute;left:0;top:0;width:150px;height:150px;border-radius:18px;object-fit:cover;pointer-events:none}',
            '#zsg-md-picker .zsg-md-item.used{cursor:default}',
            '#zsg-md-picker .x{position:absolute;top:-88px;right:-24px;width:56px;height:56px;border:0;padding:0;cursor:pointer;background:url("' + UI_CLOSE + '") center/contain no-repeat}',
            '#zsg-md-spinpop,#zsg-md-spinpop *{box-sizing:border-box}',
            '#zsg-md-spinpop{position:fixed;z-index:2147483003;display:none;pointer-events:none;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif}',
            '#zsg-md-spinpop.show{display:block;inset:0;pointer-events:auto}',
            '#zsg-md-spinpop .box{position:fixed;width:417px;height:332px;overflow:hidden;pointer-events:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden}',
            '#zsg-md-spinpop .panel{position:absolute;left:0;top:0;width:417px;height:332px;background:none;pointer-events:none}',
            '#zsg-md-spinpop .head{position:absolute;left:48px;right:48px;top:0;height:59px;z-index:1;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:500;line-height:1;letter-spacing:0;text-align:center;color:#714003;pointer-events:none}',
            '#zsg-md-spinpop .x{position:absolute;top:0;right:0;width:42px;height:42px;z-index:2;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-spinpop .x img{width:42px;height:42px;display:block}',
            '#zsg-md-spinpop .mid{position:absolute;left:20px;right:20px;top:59px;bottom:111px;z-index:1;display:flex;flex-direction:column;justify-content:center;gap:18px}',
            '#zsg-md-spinpop .lab{font-size:22px;font-weight:500;line-height:1;letter-spacing:0;color:#714003;text-align:left}',
            '#zsg-md-spinpop .opts{display:flex;align-items:center;justify-content:space-between}',
            '#zsg-md-spinpop .opt{width:57px;height:42px;border:0;padding:0;cursor:pointer;background:none;color:#714003;font-family:inherit;font-size:22px;font-weight:500;line-height:42px;letter-spacing:0;text-align:center}',
            '#zsg-md-spinpop .opt.wide{width:78px}',
            '#zsg-md-spinpop .go{position:absolute;left:50%;bottom:26px;width:247px;height:60px;transform:translateX(-50%);border:0;padding:0;background:transparent;cursor:pointer;z-index:1;line-height:0}',
            '#zsg-md-spinpop .go img{width:247px;height:60px;display:block}',
            '#zsg-md-betpop,#zsg-md-betpop *{box-sizing:border-box}',
            '#zsg-md-betpop{position:fixed;z-index:2147483003;display:none;pointer-events:none;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif}',
            '#zsg-md-betpop.show{display:block;inset:0;pointer-events:auto}',
            '#zsg-md-betpop .box{position:fixed;width:417px;height:480px;overflow:hidden;pointer-events:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden}',
            '#zsg-md-betpop .panel{position:absolute;left:0;top:0;width:417px;height:480px;background:none;pointer-events:none}',
            '#zsg-md-betpop .head{position:absolute;left:48px;right:48px;top:0;height:59px;z-index:1;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:500;line-height:1;letter-spacing:0;text-align:center;color:#714003;pointer-events:none}',
            '#zsg-md-betpop .x{position:absolute;top:0;right:0;width:42px;height:42px;z-index:2;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-betpop .x img{width:42px;height:42px;display:block}',
            '#zsg-md-betpop .mid{position:absolute;left:16px;right:16px;top:59px;bottom:111px;z-index:1;display:flex;flex-direction:column}',
            '#zsg-md-betpop .cols{height:36px;flex:0 0 56px;margin-top:0;padding-top:20px;display:grid;grid-template-columns:repeat(4,1fr);align-items:center;text-align:center;white-space:nowrap;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif;font-size:20px;font-weight:400;font-style:normal;line-height:22px;letter-spacing:0;leading-trim:none;color:#714003}',
            '#zsg-md-betpop .list{position:relative;flex:1;min-height:0}',
            '#zsg-md-betpop .mark{position:absolute;left:0;right:0;top:50%;height:42px;transform:translateY(-50%);z-index:0;pointer-events:none}',
            '#zsg-md-betpop .wheels{position:absolute;left:0;right:0;top:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);z-index:1}',
            '#zsg-md-betpop .wheel{position:relative;min-width:0;height:100%}',
            '#zsg-md-betpop .wheel.base{display:flex;align-items:center;justify-content:center;pointer-events:none;color:#714003;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif;font-weight:400;font-style:normal;font-size:20px;line-height:22px;letter-spacing:0}',
            '#zsg-md-betpop .rows{position:absolute;left:0;right:0;top:0;bottom:0;overflow:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.2) 18%,#000 40%,#000 60%,rgba(0,0,0,.2) 82%,transparent 100%);mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.2) 18%,#000 40%,#000 60%,rgba(0,0,0,.2) 82%,transparent 100%)}',
            '#zsg-md-betpop .rows::-webkit-scrollbar{width:0;height:0}',
            '#zsg-md-betpop .pad{pointer-events:none}',
            '#zsg-md-betpop .row{height:44px;width:100%;border:0;padding:0;background:none;cursor:pointer;color:#714003;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif;font-weight:400;font-style:normal;font-size:20px;line-height:44px;letter-spacing:0;text-align:center;white-space:nowrap}',
            '#zsg-md-betpop .ops{position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%);z-index:2;pointer-events:none}',
            '#zsg-md-betpop .ops i{position:absolute;top:0;height:44px;width:22px;margin-left:-11px;display:flex;align-items:center;justify-content:center;color:#714003;font-style:normal;font-weight:400;font-size:20px;line-height:22px}',
            '#zsg-md-betpop .ops i:nth-of-type(1){left:25%}',
            '#zsg-md-betpop .ops i:nth-of-type(2){left:50%}',
            '#zsg-md-betpop .ops i:nth-of-type(3){left:75%}',
            '#zsg-md-betpop .foot{position:absolute;left:0;right:0;bottom:0;height:111px;z-index:1;display:flex;align-items:center;justify-content:center;gap:24px}',
            '#zsg-md-betpop .max,#zsg-md-betpop .ok{width:150px;height:60px;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-betpop .max img,#zsg-md-betpop .ok img{width:150px;height:60px;display:block}',
            '#zsg-md-exitpop,#zsg-md-exitpop *{box-sizing:border-box}',
            '#zsg-md-exitpop{position:fixed;z-index:2147483003;display:none;pointer-events:none;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif}',
            '#zsg-md-exitpop.show{display:block;inset:0;pointer-events:auto}',
            '#zsg-md-exitpop .box{position:fixed;width:417px;height:334px;overflow:hidden;pointer-events:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden}',
            '#zsg-md-exitpop .panel{position:absolute;left:0;top:0;width:417px;height:334px;background:none;pointer-events:none}',
            '#zsg-md-exitpop .head{position:absolute;left:48px;right:48px;top:0;height:59px;z-index:1;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:500;line-height:1;letter-spacing:0;text-align:center;color:#714003;pointer-events:none}',
            '#zsg-md-exitpop .x{position:absolute;top:0;right:0;width:42px;height:42px;z-index:2;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-exitpop .x img{width:42px;height:42px;display:block}',
            '#zsg-md-exitpop .mid{position:absolute;left:24px;right:24px;top:59px;bottom:111px;z-index:1;display:flex;align-items:center;justify-content:center}',
            '#zsg-md-exitpop .ask{font-size:22px;font-weight:400;font-style:normal;line-height:22px;letter-spacing:0;text-align:center;color:#714003}',
            '#zsg-md-exitpop .foot{position:absolute;left:0;right:0;bottom:0;height:111px;z-index:1;display:flex;align-items:center;justify-content:center;gap:24px}',
            '#zsg-md-exitpop .exit,#zsg-md-exitpop .back{width:150px;height:60px;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-exitpop .exit img,#zsg-md-exitpop .back img{width:150px;height:60px;display:block}',
            '#zsg-md-lowbal,#zsg-md-lowbal *{box-sizing:border-box}',
            '#zsg-md-lowbal{position:fixed;z-index:2147483003;display:none;pointer-events:none;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif}',
            '#zsg-md-lowbal.show{display:block;inset:0;pointer-events:auto}',
            '#zsg-md-lowbal .box{position:fixed;width:417px;height:390px;overflow:hidden;pointer-events:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden}',
            '#zsg-md-lowbal .panel{position:absolute;left:0;top:0;width:417px;height:390px;background:none;pointer-events:none}',
            '#zsg-md-lowbal .head{position:absolute;left:48px;right:48px;top:0;height:59px;z-index:1;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:500;line-height:1;letter-spacing:0;text-align:center;color:#714003;pointer-events:none}',
            '#zsg-md-lowbal .x{position:absolute;top:0;right:0;width:42px;height:42px;z-index:2;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-lowbal .x img{width:42px;height:42px;display:block}',
            '#zsg-md-lowbal .mid{position:absolute;left:24px;right:24px;top:59px;bottom:111px;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}',
            '#zsg-md-lowbal .game{display:flex;align-items:center;justify-content:center;gap:14px}',
            '#zsg-md-lowbal .ico{width:72px;height:72px;border-radius:14px;object-fit:cover;display:block;background:#efe2c8;flex:none}',
            '#zsg-md-lowbal .name{font-size:24px;font-weight:500;line-height:1.2;color:#714003;text-align:left}',
            '#zsg-md-lowbal .ask{font-size:26px;font-weight:500;line-height:1.2;letter-spacing:0;text-align:center;color:#B84A1A}',
            '#zsg-md-lowbal .foot{position:absolute;left:0;right:0;bottom:0;height:111px;z-index:1;display:flex;align-items:center;justify-content:center;gap:24px}',
            '#zsg-md-lowbal .close,#zsg-md-lowbal .view{width:150px;height:60px;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-lowbal .close img,#zsg-md-lowbal .view img{width:150px;height:60px;display:block}',
            '#zsg-md-listfail,#zsg-md-listfail *{box-sizing:border-box}',
            '#zsg-md-listfail{position:fixed;z-index:2147483004;display:none;pointer-events:none;font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,"Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Roboto",sans-serif}',
            '#zsg-md-listfail.show{display:block;inset:0;pointer-events:auto}',
            '#zsg-md-listfail .box{position:fixed;width:417px;height:334px;overflow:hidden;pointer-events:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden}',
            '#zsg-md-listfail .panel{position:absolute;left:0;top:0;width:417px;height:334px;background:none;pointer-events:none}',
            '#zsg-md-listfail .head{position:absolute;left:48px;right:48px;top:0;height:59px;z-index:1;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:500;line-height:1;letter-spacing:0;text-align:center;color:#714003;pointer-events:none}',
            '#zsg-md-listfail .x{position:absolute;top:0;right:0;width:42px;height:42px;z-index:2;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-listfail .x img{width:42px;height:42px;display:block}',
            '#zsg-md-listfail .mid{position:absolute;left:24px;right:24px;top:59px;bottom:111px;z-index:1;display:flex;align-items:center;justify-content:center}',
            '#zsg-md-listfail .ask{font-size:22px;font-weight:400;line-height:1.4;letter-spacing:0;text-align:center;color:#714003}',
            '#zsg-md-listfail .foot{position:absolute;left:0;right:0;bottom:0;height:111px;z-index:1;display:flex;align-items:center;justify-content:center}',
            '#zsg-md-listfail .ok{width:150px;height:60px;border:0;padding:0;background:transparent;cursor:pointer;line-height:0}',
            '#zsg-md-listfail .ok img{width:150px;height:60px;display:block}',
            '#zsg-md-toast{position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:2147483002;background:rgba(60,40,16,.8);color:#fff;padding:8px 12px;border-radius:8px;display:none}'
        ].join('');
        document.documentElement.appendChild(css);

        dock = document.createElement('div');
        dock.id = 'zsg-md';
        dock.className = 'collapsed side-right';
        dock.innerHTML = '<button type="button" class="tab" aria-label="多台下注"><span class="tab-bg"></span><img class="tab-text" alt="多台下注" /><img class="tab-arrow" alt="" /></button><div class="body"><div class="cards"></div></div>';
        dock.querySelector('.tab-text').src = UI_TAB_WORD;
        dock.querySelector('.tab-arrow').src = UI_ARROW;
        cards = dock.querySelector('.cards');
        bindDockDrag(dock.querySelector('.tab'));

        picker = document.createElement('div');
        picker.id = 'zsg-md-picker';
        picker.innerHTML = '<div class="box"><button type="button" class="x" id="zsg-md-x" aria-label="关闭"></button><div class="search"><img class="search-ico" alt="" /><input placeholder="搜索" /></div><div class="list"></div></div>';
        searchEl = picker.querySelector('input');
        listEl = picker.querySelector('.list');
        picker.querySelector('.search-ico').src = UI_SEARCH;
        picker.addEventListener('click', function (e) { if (e.target === picker) picker.classList.remove('show'); });
        picker.querySelector('#zsg-md-x').onclick = function () { picker.classList.remove('show'); };
        searchEl.addEventListener('input', renderPicker);

        spinPop = document.createElement('div');
        spinPop.id = 'zsg-md-spinpop';
        spinPop.innerHTML = '<div class="box"><span class="panel"></span><div class="head">自动旋转</div><button type="button" class="x" aria-label="关闭"><img alt="" /></button><div class="mid"><div class="lab">自动旋转次数</div><div class="opts"></div></div><button type="button" class="go" aria-label="开始"><img alt="开始" /></button></div>';
        spinPop.querySelector('.x img').src = UI_LIST_CLOSE;
        spinPop.querySelector('.go img').src = UI_START;
        var optsEl = spinPop.querySelector('.opts');
        SPIN_OPTS.forEach(function (n) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'opt' + (n >= 1000 ? ' wide' : '');
            b.setAttribute('data-n', String(n));
            b.textContent = String(n);
            b.addEventListener('click', function () {
                spinPick = n;
                paintSpinOpts();
            });
            optsEl.appendChild(b);
        });
        blockOutsidePop(spinPop);
        spinPop.querySelector('.x').addEventListener('click', closeSpinPop);
        spinPop.querySelector('.go').addEventListener('click', confirmSpinPop);
        paintSpinOpts();

        betPop = document.createElement('div');
        betPop.id = 'zsg-md-betpop';
        betPop.innerHTML = '<div class="box"><span class="panel"></span><div class="head">投注设置</div><button type="button" class="x" aria-label="关闭"><img alt="" /></button><div class="mid"><div class="cols"><span>投注大小</span><span>投注倍数</span><span>基础投注</span><span>投注总额</span></div><div class="list"><span class="mark"></span><div class="wheels"><div class="wheel" data-k="cs"><div class="rows"></div></div><div class="wheel" data-k="ml"><div class="rows"></div></div><div class="wheel base"><span class="base"></span></div><div class="wheel" data-k="sum"><div class="rows"></div></div></div><div class="ops"><i>x</i><i>x</i><i>=</i></div></div></div><div class="foot"><button type="button" class="max" aria-label="最大投注"><img alt="最大投注" /></button><button type="button" class="ok" aria-label="确定"><img alt="确定" /></button></div></div>';
        betPop.querySelector('.x img').src = UI_LIST_CLOSE;
        betPop.querySelector('.max img').src = UI_MAXBET;
        betPop.querySelector('.ok img').src = UI_OK;
        blockOutsidePop(betPop);
        betPop.querySelector('.x').addEventListener('click', closeBetPop);
        betPop.querySelector('.max').addEventListener('click', maxBetPop);
        betPop.querySelector('.ok').addEventListener('click', confirmBetPop);

        exitPop = document.createElement('div');
        exitPop.id = 'zsg-md-exitpop';
        exitPop.innerHTML = '<div class="box"><span class="panel"></span><div class="head">退出游戏</div><button type="button" class="x" aria-label="关闭"><img alt="" /></button><div class="mid"><div class="ask"></div></div><div class="foot"><button type="button" class="exit" aria-label="退出"><img alt="退出" /></button><button type="button" class="back" aria-label="返回"><img alt="返回" /></button></div></div>';
        exitPop.querySelector('.x img').src = UI_LIST_CLOSE;
        exitPop.querySelector('.exit img').src = UI_EXIT;
        exitPop.querySelector('.back img').src = UI_BACK;
        blockOutsidePop(exitPop);
        exitPop.querySelector('.x').addEventListener('click', closeExitPop);
        exitPop.querySelector('.back').addEventListener('click', closeExitPop);
        exitPop.querySelector('.exit').addEventListener('click', confirmExitPop);

        lowBalPop = document.createElement('div');
        lowBalPop.id = 'zsg-md-lowbal';
        lowBalPop.innerHTML = '<div class="box"><span class="panel"></span><div class="head">余额不足</div><button type="button" class="x" aria-label="关闭"><img alt="" /></button><div class="mid"><div class="game"><img class="ico" alt="" /><div class="name"></div></div><div class="ask">余额不足无法启动</div></div><div class="foot"><button type="button" class="close" aria-label="关闭"><img alt="关闭" /></button><button type="button" class="view" aria-label="查看"><img alt="查看" /></button></div></div>';
        lowBalPop.querySelector('.x img').src = UI_LIST_CLOSE;
        lowBalPop.querySelector('.close img').src = UI_CLOSE_BTN;
        lowBalPop.querySelector('.view img').src = UI_VIEW_BTN;
        blockOutsidePop(lowBalPop);
        lowBalPop.querySelector('.x').addEventListener('click', closeLowBalPop);
        lowBalPop.querySelector('.close').addEventListener('click', closeLowBalPop);
        lowBalPop.querySelector('.view').addEventListener('click', viewLowBalPop);

        listFailPop = document.createElement('div');
        listFailPop.id = 'zsg-md-listfail';
        listFailPop.innerHTML = '<div class="box"><span class="panel"></span><div class="head">提示</div><button type="button" class="x" aria-label="关闭"><img alt="" /></button><div class="mid"><div class="ask">游戏列表加载失败请重试</div></div><div class="foot"><button type="button" class="ok" aria-label="确定"><img alt="确定" /></button></div></div>';
        listFailPop.querySelector('.x img').src = UI_LIST_CLOSE;
        listFailPop.querySelector('.ok img').src = UI_OK;
        blockOutsidePop(listFailPop);
        listFailPop.querySelector('.x').addEventListener('click', closeListFailPop);
        listFailPop.querySelector('.ok').addEventListener('click', closeListFailPop);

        toastEl = document.createElement('div');
        toastEl.id = 'zsg-md-toast';

        function blockImgDrag(e) { e.preventDefault(); }
        dock.addEventListener('dragstart', blockImgDrag, true);
        picker.addEventListener('dragstart', blockImgDrag, true);
        spinPop.addEventListener('dragstart', blockImgDrag, true);
        betPop.addEventListener('dragstart', blockImgDrag, true);
        exitPop.addEventListener('dragstart', blockImgDrag, true);
        lowBalPop.addEventListener('dragstart', blockImgDrag, true);
        listFailPop.addEventListener('dragstart', blockImgDrag, true);

        var root = document.body || document.documentElement;
        root.appendChild(dock);
        root.appendChild(picker);
        root.appendChild(spinPop);
        root.appendChild(betPop);
        root.appendChild(exitPop);
        root.appendChild(lowBalPop);
        root.appendChild(listFailPop);
        root.appendChild(toastEl);
        renderCards();
    }

    window.addEventListener('message', function (ev) {
        var data = ev.data;
        if (!data || data.type !== 'zsg-runner-stats') return;
        var i;
        for (i = 0; i < state.games.length; i++) {
            var g = state.games[i];
            if (String(g.id) === String(data.gameId) || g.alias === data.alias) {
                if (data.noBalance) {
                    g.loadError = false;
                    g.awaitBet = false;
                    g.noBalShown = false;
                    g.spinOnceAt = 0;
                    // 只停这一台：共用池但各台投注额不同，另一台可能仍够
                    stopGameApi(g);
                } else if (data.loadError) {
                    g.loadError = true;
                } else if (data.ok === true) {
                    g.loadError = false;
                }
                if (!data.noBalance) {
                    if (data.stopped) {
                        g.apiRun = false;
                        g.spinAt = 0;
                        g.remainSpin = 0;
                        g.autoSpin = 0;
                    } else if (g.apiRun && data.ok === true && Number(data.spinCount) > 0) {
                        if (!g.spinAt) g.spinAt = Date.now();
                        playSpinBtnOnce(findSpinBtn(g), g);
                    }
                }
                if (Array.isArray(data.csList) && data.csList.length) g.csList = data.csList;
                if (Array.isArray(data.mlList) && data.mlList.length) g.mlList = data.mlList;
                if (data.mxl != null && isFinite(Number(data.mxl))) g.mxl = Number(data.mxl);
                if (data.cs != null && isFinite(Number(data.cs))) g.cs = Number(data.cs);
                if (data.ml != null && isFinite(Number(data.ml))) g.ml = Number(data.ml);
                if (data.bet != null && isFinite(Number(data.bet))) g.bet = Number(data.bet);
                if (data.prize != null && isFinite(Number(data.prize))) g.prize = Number(data.prize);
                if (data.bl != null && isFinite(Number(data.bl))) syncSharedBalance(data.bl);
                if (!g.pendingResume && data.remainSpin != null && isFinite(Number(data.remainSpin))) {
                    g.remainSpin = Number(data.remainSpin);
                }
                if (data.phase === 'gameinfo' || (Array.isArray(data.csList) && data.csList.length)) {
                    g.runnerReady = true;
                }
                saveState(state);
                renderCards();
                if (data.noBalance) openLowBalPop(g);
                else if (g.awaitBet && g.csList && g.csList.length && g.mlList && g.mlList.length && g.mxl != null) {
                    g.awaitBet = false;
                    saveState(state);
                    openBetPop(g);
                }
                if (g.pendingManualSpin && g.runnerReady) trySendManualSpin(g);
                if (g.pendingResume && g.runnerReady) scheduleResumeAutoSpins();
                return;
            }
        }
    });

    var dockDrag = { active: false, moved: false, top: null, side: 'right' };

    function canvasBox() {
        var el = document.getElementById('canvas-shadow');
        if (!el) return null;
        var r = el.getBoundingClientRect();
        if (r.width < 80 || r.height < 80) return null;
        return r;
    }

    function clampDockTop(r, top) {
        var h = dock.offsetHeight;
        var min = r.top;
        var max = r.top + r.height - h;
        if (max < min) max = min;
        if (top < min) return min;
        if (top > max) return max;
        return top;
    }

    function snapDock(r, top) {
        var scale = r.width / 750;
        var onLeft = dockDrag.side === 'left';
        dock.classList.toggle('side-left', onLeft);
        dock.classList.toggle('side-right', !onLeft);
        dock.style.visibility = 'visible';
        dock.style.transformOrigin = onLeft ? 'left center' : 'right center';
        dock.style.transform = 'scale(' + scale + ')';
        var w = dock.offsetWidth;
        dock.style.left = onLeft
            ? (Math.round(r.left) - 1.5) + 'px'
            : (Math.round(r.right - w) + 1.5) + 'px';
        dock.style.top = Math.round(top) + 'px';
    }

    // 手机展开后 dock 变宽，原触点会落到新露出的卡片上，吞掉随后的穿透 click/touch
    var expandGuardEl = null;
    var expandGuardTimer = 0;
    function clearExpandGuard() {
        if (expandGuardTimer) {
            clearTimeout(expandGuardTimer);
            expandGuardTimer = 0;
        }
        if (expandGuardEl) {
            try { expandGuardEl.remove(); } catch (e0) { /* ignore */ }
            expandGuardEl = null;
        }
    }
    function armExpandGuard() {
        clearExpandGuard();
        var shield = document.createElement('div');
        shield.setAttribute('data-zsg-md-expand-guard', '1');
        shield.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:transparent;touch-action:none;';
        function eat(e) {
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        }
        ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'touchmove', 'mousedown', 'mouseup', 'click', 'contextmenu'].forEach(function (type) {
            shield.addEventListener(type, eat, true);
        });
        (document.body || document.documentElement).appendChild(shield);
        expandGuardEl = shield;
        expandGuardTimer = setTimeout(clearExpandGuard, 450);
    }

    function bindDockDrag(tab) {
        if (!tab) return;
        tab.addEventListener('pointerdown', function (e) {
            if (!allowShowDock || e.button > 0) return;
            var r = canvasBox();
            if (!r) return;
            dockDrag.active = true;
            dockDrag.moved = false;
            dockDrag.canDrag = dock.classList.contains('collapsed');
            dockDrag.sx = e.clientX;
            dockDrag.sy = e.clientY;
            dockDrag.sl = parseFloat(dock.style.left) || 0;
            dockDrag.st = parseFloat(dock.style.top) || 0;
            dockDrag.scale = r.width / 750 || 1;
            if (dockDrag.canDrag) dock.classList.add('dragging');
            try { tab.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            e.preventDefault();
        });
        tab.addEventListener('pointermove', function (e) {
            if (!dockDrag.active || !dockDrag.canDrag) return;
            var dx = e.clientX - dockDrag.sx;
            var dy = e.clientY - dockDrag.sy;
            if (Math.abs(dx) + Math.abs(dy) > 4) dockDrag.moved = true;
            var scale = dockDrag.scale || 1;
            dock.style.left = (dockDrag.sl + dx / scale) + 'px';
            dock.style.top = (dockDrag.st + dy / scale) + 'px';
            placeSpinPop();
        });
        function endDrag(e) {
            if (!dockDrag.active) return;
            dockDrag.active = false;
            dock.classList.remove('dragging');
            if (dockDrag.moved) {
                var r = canvasBox();
                if (!r) return;
                var box = dock.getBoundingClientRect();
                var mid = box.left + box.width / 2;
                dockDrag.side = mid < (r.left + r.width / 2) ? 'left' : 'right';
                dockDrag.top = clampDockTop(r, parseFloat(dock.style.top) || 0);
                snapDock(r, dockDrag.top);
                return;
            }
            var wasCollapsed = dock.classList.contains('collapsed');
            dock.classList.toggle('collapsed');
            placeDock();
            // 展开时面板变宽，触点落到卡片上会误触 spin/切游戏
            if (wasCollapsed && !dock.classList.contains('collapsed')) armExpandGuard();
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
        }
        tab.addEventListener('pointerup', endDrag);
        tab.addEventListener('pointercancel', endDrag);
        tab.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        });
    }

    function placeDock() {
        if (!dock || !allowShowDock || dockDrag.active) return;
        var r = canvasBox();
        if (!r) return;
        var top = dockDrag.top == null
            ? (r.top + r.height * 0.62 - dock.offsetHeight / 2)
            : clampDockTop(r, dockDrag.top);
        if (dockDrag.top != null) dockDrag.top = top;
        snapDock(r, top);
        placePicker();
        placeSpinPop();
        placeBetPop();
        placeExitPop();
        placeLowBalPop();
        placeListFailPop();
        refreshSlices();
    }

    function placePicker() {
        if (!picker) return;
        var box = picker.querySelector('.box');
        if (!box) return;
        var el = document.getElementById('canvas-shadow');
        if (!el) return;
        var r = el.getBoundingClientRect();
        if (r.width < 80 || r.height < 80) return;
        var scale = r.width / 750;
        var w = 716;
        var h = 800;
        box.style.transformOrigin = 'center center';
        box.style.transform = 'scale(' + scale + ')';
        box.style.left = (r.left + r.width / 2 - w / 2) + 'px';
        box.style.top = (r.top + r.height / 2 - h / 2) + 'px';
        refreshSlices();
    }

    function gameStillListed(g) {
        if (g.alias && GAME_IDS[g.alias] && String(GAME_IDS[g.alias].id) === String(g.id)) return true;
        var alias;
        for (alias in GAME_IDS) {
            if (String(GAME_IDS[alias].id) === String(g.id)) return true;
        }
        return false;
    }

    function currentGameListed() {
        var cur = String(currentGameId() || '');
        if (!cur) return false;
        return !!infoOf(cur);
    }

    var gameListTimer = 0;

    function clearGameListRefresh() {
        if (gameListTimer) {
            clearTimeout(gameListTimer);
            gameListTimer = 0;
        }
    }

    function scheduleGameListRefresh() {
        clearGameListRefresh();
        if (!allowShowDock) return;
        // console.log('[multiPlatform] GameList 将在 60s 后刷新');
        gameListTimer = setTimeout(function () {
            gameListTimer = 0;
            refreshGameList();
        }, 60000);
    }

    function closeMulti() {
        allowShowDock = false;
        clearGameListRefresh();
        var cur = String(currentGameId());
        state.games = state.games.filter(function (g) { return String(g.id) === cur; });
        saveState(state);
        mountApis();
        closeSpinPop();
        closeBetPop();
        closeExitPop();
        closeLowBalPop();
        closeListFailPop();
        if (picker) picker.classList.remove('show');
        if (dock) dock.style.visibility = 'hidden';
        renderCards();
    }

    function refreshGameList() {
        if (!allowShowDock) return;
        // console.log('[multiPlatform] GameList 开始刷新');
        fetchGameListRetry().then(function (json) {
            if (!allowShowDock) return;
            var rows = gameListRows(json);
            if (!rows.length && !Array.isArray(json) && !(json && (json.dt || json.data))) {
                // console.log('[multiPlatform] GameList 刷新失败', json);
                return;
            }
            if (!applyGameList(json)) {
                // console.log('[multiPlatform] GameList 为空，关闭多台');
                showToast('多台关闭', 3000);
                closeMulti();
                return;
            }
            if (!currentGameListed()) {
                // console.log('[multiPlatform] 当前游戏不在 GameList，关闭多台');
                showToast('多台关闭', 3000);
                closeMulti();
                return;
            }
            if (picker && picker.classList.contains('show')) renderPicker();
            var cur = String(currentGameId());
            var gone = [];
            state.games.forEach(function (g) {
                if (String(g.id) === cur) return;
                if (!gameStillListed(g)) gone.push(g);
            });
            if (gone.length) {
                showToast(gone.map(function (g) { return g.zh || g.alias || g.id; }).join('、') + '已关闭', 3000);
                gone.forEach(function (g) { closeGame(g); });
            }
        }).catch(function (err) {
            // console.log('[multiPlatform] GameList 刷新失败', err);
        });
    }

    function hookStartThenShow() {
        function show() {
            if (allowShowDock || show.__loading) return;
            show.__loading = true;
            fetchGameListRetry().then(function (json) {
                if (!applyGameList(json)) {
                    show.__loading = false;
                    clearGameListRefresh();
                    // console.log('[multiPlatform] GameList 空数据，不显示多台');
                    return;
                }
                if (!currentGameListed()) {
                    show.__loading = false;
                    clearGameListRefresh();
                    // console.log('[multiPlatform] 当前游戏不在 GameList，不显示多台');
                    return;
                }
                allowShowDock = true;
                startPlaceLoop();
                scheduleGameListRefresh();
                flushPendingLowBal();
            }).catch(function (err) {
                show.__loading = false;
                clearGameListRefresh();
                // console.log('[multiPlatform] GameList 失败', err);
            });
        }
        function bind(btn) {
            if (!btn || btn.__zsgMdStartHook) return !!btn;
            btn.__zsgMdStartHook = true;
            btn.addEventListener('click', show, true);
            return true;
        }
        function findBtn() {
            return document.getElementById('__startedButton')
                || document.querySelector('.start-button');
        }
        if (bind(findBtn())) return;
        var timer = setInterval(function () {
            if (bind(findBtn())) clearInterval(timer);
        }, 250);
    }

    function startPlaceLoop() {
        var tries = 0;
        var timer = setInterval(function () {
            tries++;
            placeDock();
            if (dock.style.visibility === 'visible' || tries > 80) {
                if (tries > 80 && dock.style.visibility !== 'visible') {
                    dock.style.visibility = 'visible';
                    dock.style.right = '0px';
                    dock.style.bottom = '22%';
                }
                clearInterval(timer);
                window.addEventListener('resize', placeDock);
                setInterval(placeDock, 500);
                // 多台真正显示后再挂 runner / 续跑自动旋转
                mountApis();
                resumeAutoSpins();
            }
        }, 250);
    }

    function boot() {
        allowShowDock = false;
        syncDockAfterNav();
        buildUi();
        if (dock) dock.style.visibility = 'hidden';
        mountApis();
        hookStartThenShow();
    }
    if (document.body) boot();
    else document.addEventListener('DOMContentLoaded', boot);
})();
