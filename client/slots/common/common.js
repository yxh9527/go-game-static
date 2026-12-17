/**
 * 通用页面方法。
 */
(function (global) {
    'use strict';

    // 游戏 ID -> 余额不足弹窗按钮背景色映射（默认 'rgb(180, 120, 80)'）
    var GAME_BG_COLORS = (function () {
        var entries = [
            [['74', '106', '108', '94', '1727711','1834850'], 'rgb(245, 172, 88)'],
            [['84'], 'rgb(255, 165, 36)'],
            [['87', '50', '35','29'], 'rgb(247, 186, 101)'],
            [['118'], 'rgb(216, 139, 115)'],
            [['135', '1448762'], 'rgb(252, 210, 0)'],
            [['67', '80', '20', '59'], 'rgb(251, 177, 66)'],
            [['104'], 'rgb(110, 231, 141)'],
            [['1381200', '1738001', '1601012', '129', '26', '102', '44', '54', '1695365', '89', '98', '48', '60', '24', '68', '63', '39', '1778752', '126', '1372643', '128', '64', '40', '3', '61', '91', '105', '115', '107', '125', '121', '36', '113', '24'], 'rgb(255, 200, 36)'],
            [['1671262'], 'rgb(196, 127, 55)'],
            [['117', '100'], 'rgb(111, 216, 255)'],
            [['71', '57', '83'], 'rgb(224, 149, 99)'],
            [['75'], 'rgb(255, 190, 13)'],
            [['1543462'], 'rgb(255, 178, 102)'],
            [['127'], 'rgb(255, 146, 66)'],
            [['1702123'], 'rgb(204, 136, 102)'],
            [['1451122'], 'rgb(153, 184, 118)'],
            [['73'], 'rgb(172, 109, 19)'],
            [['1312883'], 'rgb(217, 219, 62)'],
            [['1623475'], 'rgb(224, 171, 90)'],
            [['85'], 'rgb(27, 183, 255)'],
            [['79'], 'rgb(255, 161, 69)'],
            [['1508783'], 'rgb(112, 255, 131)'],
            [['1879752','1897678'], 'rgb(255, 120, 31)'],
            [['1492288'], 'rgb(255, 223, 61)'],
            [['1340277'], 'rgb(0, 222, 255)'],
            [['1815268'], 'rgb(245, 190, 108)'],
            [['103'], 'rgb(66, 193, 235)'],
            [['1666445'], 'rgb(255, 200, 105)'],
            [['1580541'], 'rgb(154, 140, 184)'],
            [['123'], 'rgb(221, 135, 83)'],
            [['1402846', '110'], 'rgb(207, 168, 124)'],
            [['1513328'], 'rgb(168, 206, 94)'],
            [['92'], 'rgb(255, 209, 26)'],
            [['70'], 'rgb(255, 192, 0)'],
            [['1635221'], 'rgb(121, 245, 39)'],
            [['132'], 'rgb(255, 201, 56)'],
            [['1717688'], 'rgb(194, 132, 101)'],
            [['1489936'], 'rgb(88, 245, 109)'],
            [['119'], 'rgb(224, 153, 90)'],
            [['90'], 'rgb(255, 184, 81)'],
            [['53', '95'], 'rgb(103, 232, 255)'],
            [['1682240'], 'rgb(151, 217, 113)'],
            [['88', '25'], 'rgb(241, 179, 59)'],
            [['1615454'], 'rgb(245, 153, 49)'],
            [['1418544'], 'rgb(199, 153, 100)'],
            [['130'], 'rgb(33, 187, 237)'],
            [['82'], 'rgb(185, 124, 52)'],
            [['42'], 'rgb(221, 92, 42)'],
            [['1397455'], 'rgb(255, 173, 233)'],
            [['101'], 'rgb(255, 201, 51)'],
            [['93'], 'rgb(147, 123, 197)'],
            [['1420892'], 'rgb(248, 153, 255)'],
            [['62'], 'rgb(246, 149, 50)'],
            [['1555350'], 'rgb(255, 179, 92)'],
            [['120'], 'rgb(229, 156, 92)'],
            [['1572362'], 'rgb(224, 93, 27)'],
            [['112'], 'rgb(224, 182, 145)'],
            [['41'], 'rgb(230, 82, 13)'],
            [['124'], 'rgb(184, 153, 92)'],
            [['1760238'], 'rgb(184, 125, 95)'],
            [['1655268'], 'rgb(255, 218, 71)'],
            [['122'], 'rgb(229, 172, 102)'],
            [['1473388'], 'rgb(224, 111, 54)'],
            [['2', '38'], 'rgb(48, 128, 255)'],
            [['1529867'], 'rgb(173, 87, 55)'],
            [['58'], 'rgb(204, 63, 63)'],
            [['6'], 'rgb(65, 175, 167)'],
            [['69'], 'rgb(255, 224, 4)'],
            [['34'], 'rgb(180, 104, 80)'],
            [['86'], 'rgb(255, 196, 36)'],
            [['1594259'], 'rgb(235, 152, 122)'],
            [['1755623'], 'rgb(204, 132, 114)'],
            [['33'], 'rgb(69, 129, 247)'],
            [['1648578'], 'rgb(107, 191, 135)'],
            [['28'], 'rgb(188, 32, 32)'],
            [['1432733'], 'rgb(219, 183, 110)'],
            [['1'], 'rgb(255, 124, 6)'],
            [['1850016'], 'rgb(251, 192, 64)'],
            [['18'], 'rgb(209, 80, 152)'],
            [['37'], 'rgb(78, 194, 36)'],
            [['97'], 'rgb(255, 163, 212)'],
            [['114'], 'rgb(150, 224, 0)'],
            [['1568554'], 'rgb(255, 213, 100)'],
            [['1368367'], 'rgb(163, 109, 82)'],
            [['1747549'], 'rgb(24, 245, 98)'],
            [['1338274'], 'rgb(92, 201, 255)'],
            [['7'], 'rgb(24, 170, 128)'],
            [['1786529'], 'rgb(155, 224, 76)'],
            [['1827457'], 'rgb(255, 84, 0)'],
            [['1804577'], 'rgb(96, 216, 104)'],
            [['1964781'], 'rgb(245, 193, 49)'],
            [['1935269'], 'rgb(230, 101, 195)'],
            [['1918451'], 'rgb(224, 119, 27)'],
            [['1940257'], 'rgb(224, 151, 75)'],
            [['2012025'], 'rgb(240, 97, 58)'],
            [['1903012'], 'rgb(96, 204, 24)'],
            [['1929177'], 'rgb(255, 196, 133)'],
            [['1971587'], 'rgb(255, 118, 7)'],
        ];
        var map = {};
        entries.forEach(function (entry) {
            entry[0].forEach(function (id) {
                map[id] = entry[1];
            });
        });
        return map;
    })();

    function detectGameId() {
        var gameInfo = {
            id: null
        };

        try {
            var urlParams = new URLSearchParams(global.location.search);
            var gameIdFromUrl = urlParams.get('gid');
            if (gameIdFromUrl) {
                gameInfo.id = gameIdFromUrl;
            }
        } catch (e) {
            /* ignore */
        }

        return gameInfo;
    }

    function getGameId() {
        if (global.gameInfo && global.gameInfo.id) {
            return String(global.gameInfo.id);
        }
        return detectGameId().id || '';
    }

    function getBalanceNotEnoughText() {
        var lang = 'zh';
        try {
            lang = new URLSearchParams(global.location.search).get('l') || 'zh';
        } catch (e) { /* ignore */ }

        if (lang === 'en') {
            return {
                title: 'Insufficient Balance',
                message: 'Please top up your cash wallet.<br><span style="font-size: 10px">Refresh your cash wallet if the balance doesn\'t update after topping up.</span>',
                buttonText: 'OK'
            };
        }
        if (lang === 'pt') {
            return {
                title: 'Saldo Insuficiente',
                message: 'Por favor, carregue a sua carteira de dinheiro.<br><span style="font-size: 10px">Atualize a sua carteira de dinheiro se o saldo não for atualizado após o carregamento.</span>',
                buttonText: 'OK'
            };
        }
        return {
            title: '余额不足',
            message: '请为您的现金钱包充值。<br><span style="font-size: 10px">如果充值后余额没有更新，请刷新您的现金钱包。</span>',
            buttonText: '确定'
        };
    }

    function buildBalanceNotEnoughHtml(gameId) {
        var text = getBalanceNotEnoughText();
        var backgroundColor = GAME_BG_COLORS[gameId] || 'rgb(180, 120, 80)';
        var alertHtml = '<div class="ui_block" tabindex="100" style="animation: 0.15s ease-out 0s 1 normal forwards running ui_block_show; z-index: 1000; width: 360px; height: 780px;"></div><div class="alert_holder" style="height: 682px; width: 360px;"><div class="screen_center" style="top: 227px; width: 287px; height: 190px;"><div class="slot_alert slot_alert_show"><div class="title title_padding " style="white-space: normal; word-break: break-word; color: rgb(255, 255, 255);"><b>' + text.title + '</b></div><div class="message message_padding " style="white-space: normal; word-break: break-word; color: rgb(255, 255, 255);">' + text.message + '</div><div class="line_separator"></div><div class="btn_content"><div class="button" style="color: rgb(255, 255, 255); background-color: ' + backgroundColor + '"><div class="text">' + text.buttonText + '</div></div></div></div></div></div>';

        if (['100', '58', '107', '33', '85', '67', '63', '39', '40', '53', '1682240', '130', '1747549', '1727711', '69', '107', '1312883', '117','1981965'].includes(gameId)) {
            alertHtml = '<div class="ui_block" tabindex="100" style="animation: 0.15s ease-out 0s 1 normal forwards running ui_block_show; z-index: 1000; width: 360px; height: 780px;"></div><div class="alert_holder" style="height: 682px; width: 360px;"><div class="screen_center" style="top: 223.5px; width: 287px; height: 190px;"><div class="slot_alert slot_alert_show"><div class="title title_padding " style="white-space: normal; word-break: break-word; color: rgb(255, 255, 255);"><b>' + text.title + '</b></div><div class="message message_padding " style="white-space: normal; word-break: break-word; color: rgb(255, 255, 255);opacity:.5;font-size: 11px;">' + text.message + '</div><div class="line_separator"></div><div class="btn_content"><div class="button" style="color: rgb(255, 255, 255); background-color: ' + backgroundColor + ';width: 96px;border-radius: 20px;display: inline-block;"><div class="text">' + text.buttonText + '</div></div></div></div></div></div>';
        }

        return alertHtml;
    }

    function bindAlertClose(gameOverlay, delay) {
        setTimeout(function () {
            var alertHolder = gameOverlay.querySelector('.alert_holder:last-child');
            if (!alertHolder) {
                return;
            }
            var uiBlock = alertHolder.previousElementSibling;
            var button = alertHolder.querySelector('.btn_content .button');
            if (!button) {
                return;
            }
            button.addEventListener('click', function () {
                alertHolder.remove();
                if (uiBlock && uiBlock.classList && uiBlock.classList.contains('ui_block')) {
                    uiBlock.remove();
                }
            });
        }, delay || 0);
    }

    function alertBalanceNotEnough(options) {
        var gameOverlay = document.getElementById('game-overlay');
        if (!gameOverlay) {
            console.warn('⚠️ 未找到 id="game-overlay" 的元素');
            return;
        }

        gameOverlay.insertAdjacentHTML('beforeend', buildBalanceNotEnoughHtml(getGameId()));
        bindAlertClose(gameOverlay, options && options.delay);
    }

    function absoluteUrlMaybe(url) {
        var s = url == null ? '' : String(url);
        if (!s || /^https?:\/\//i.test(s)) {
            return s;
        }
        try {
            return new URL(s, global.location.href).href;
        } catch (e) {
            return s;
        }
    }

    function isSpinUrl(url) {
        var raw = String(url || '');
        var abs = absoluteUrlMaybe(raw);
        var hay = raw + '\n' + abs;
        var frags = ['v2/Spin?', '/v2/spin?','/v4/Spin','/v4/spin'];
        for (var i = 0; i < frags.length; i++) {
            if (hay.indexOf(frags[i]) !== -1) {
                return true;
            }
        }
        return false;
    }

    function captureSpinXhrResponse(xhr) {
        try {
            var text = xhr.response || '';
            if (text.dt && text.err == null) {
                window.__ZSG_simulateNodeTouch(text);
            }
        } catch (e) {
            /* 跨域或非 text 时可能不可读 */
        }
    }

    function attachSpinXhrResponseListener(xhr) {
        var done = false;
        xhr.addEventListener('readystatechange', function zsgSpinReadyState() {
            if (xhr.readyState !== 4) {
                return;
            }
            if (done) {
                return;
            }
            done = true;
            xhr.removeEventListener('readystatechange', zsgSpinReadyState);
            try {
                captureSpinXhrResponse(xhr);
            } catch (e) {
                /* 只存结果，不处理 */
            }
        });
    }

    global.__ZSG_alertBalanceNotEnough = alertBalanceNotEnough;
    global.__ZSG_detectGameId = detectGameId;
    global.__ZSG_isSpinUrl = isSpinUrl;
    global.__ZSG_captureSpinXhrResponse = captureSpinXhrResponse;
    global.__ZSG_attachSpinXhrResponseListener = attachSpinXhrResponseListener;
})(typeof window !== 'undefined' ? window : this);
