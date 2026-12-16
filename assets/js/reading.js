/* 阅读页：把 manifest.json 渲染成「原版 / 备份」两栏的书源列表，
   并把 yuedu:// 导入链接改成绝对地址。
   用 location.href 拼绝对地址，所以同一套页面放在任何域名（nanxi.tech / Pages / 内网）都能用。 */
(function () {
    'use strict';

    var BASE = 'assets/data/reading/';
    var IMPORT = 'yuedu://booksource/importonline?src=';

    function absolute(path) {
        try {
            return new URL(path, location.href).href;
        } catch (e) {
            return path;
        }
    }

    function size(bytes) {
        if (!bytes) return '';
        return bytes >= 1048576
            ? (bytes / 1048576).toFixed(1) + ' MB'
            : Math.round(bytes / 1024) + ' KB';
    }

    // 长 URL 只显示能认出来的一段：原版显示「域名/文件名」，本站备份显示「…/上级目录/文件名」
    function shortUrl(url, isLocal) {
        try {
            var u = new URL(url, location.href);
            var parts = u.pathname.split('/').filter(Boolean);
            var last = parts.length ? decodeURIComponent(parts[parts.length - 1]) : '';
            if (last.length > 24) last = last.slice(0, 22) + '…';
            if (isLocal) {
                // 本站备份都在 assets/data/reading 下，去掉 .json 后缀才放得进一行
                return last.replace(/\.json$/i, '');
            }
            return u.host + '/' + last;
        } catch (e) {
            return url;
        }
    }

    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    // 一栏：标签 + 地址 + 动作按钮
    function lane(opt) {
        var box = el('div', 'rd-src');
        box.appendChild(el('span', 'rd-src-label ' + opt.kind, opt.label));

        var url = el('a', 'rd-src-url', opt.show);
        url.href = opt.href;
        url.title = opt.full || opt.href;
        if (opt.external) {
            url.target = '_blank';
            url.rel = 'noopener';
        }
        box.appendChild(url);

        var act = el('div', 'rd-actions-inline');
        opt.actions.forEach(function (a) {
            var btn = el('a', 'rd-btn sm' + (a.primary ? ' primary' : ''), a.text);
            btn.href = a.href;
            if (a.download) btn.setAttribute('download', '');
            if (a.external) {
                btn.target = '_blank';
                btn.rel = 'noopener';
            }
            act.appendChild(btn);
        });
        box.appendChild(act);
        return box;
    }

    // 站点上的更新说明里已经带了「几个」，日期单独留一份就够了
    function cleanNote(note) {
        if (!note) return '';
        return note.split('·')
            .map(function (s) { return s.trim(); })
            .filter(function (s) { return s && s.indexOf('个') === -1; })
            .join(' · ');
    }

    function row(opt) {
        var item = el('div', 'rd-item');

        var head = el('div', 'rd-item-head');
        var name = el('span', 'rd-item-name', opt.name);
        if (opt.tag) name.appendChild(el('span', 'rd-tag' + (opt.warn ? ' warn' : ''), opt.tag));
        head.appendChild(name);
        if (opt.meta) head.appendChild(el('span', 'rd-item-meta', opt.meta));
        item.appendChild(head);

        var pair = el('div', 'rd-pair' + (opt.origin ? '' : ' single'));

        // 原版
        if (opt.origin) {
            pair.appendChild(lane({
                kind: 'origin',
                label: '原版',
                href: opt.origin,
                show: shortUrl(opt.origin, false),
                full: opt.origin,
                external: true,
                actions: [{ text: '导入', href: IMPORT + opt.origin }]
            }));
        }

        // 本站备份
        pair.appendChild(lane({
            kind: 'backup',
            label: '备份',
            href: opt.local,
            show: shortUrl(absolute(opt.local), true),
            full: absolute(opt.local),
            actions: [
                { text: '导入', href: IMPORT + absolute(opt.local), primary: true },
                { text: '下载', href: opt.local, download: true }
            ]
        }));

        item.appendChild(pair);
        return item;
    }

    // 订阅：地址文本与订阅按钮
    var subPath = BASE + 'subscription.json';
    var subUrlEl = document.getElementById('rd-sub-url');
    var subBtn = document.getElementById('rd-sub-import');
    if (subUrlEl) {
        subUrlEl.textContent = shortUrl(absolute(subPath), true);
        subUrlEl.title = absolute(subPath);
        subUrlEl.href = subPath;
    }
    if (subBtn) subBtn.href = 'yuedu://rsssource/importonline?src=' + absolute(subPath);

    fetch(BASE + 'manifest.json')
        .then(function (r) {
            if (!r.ok) throw new Error('manifest ' + r.status);
            return r.json();
        })
        .then(function (m) {
            var list = document.getElementById('rd-list');
            if (!list) return;
            list.innerHTML = '';

            var sources = m.sources || [];
            var total = sources.reduce(function (n, s) { return n + (s.count || 0); }, 0);

            if (m.merged) {
                list.appendChild(row({
                    name: '全部书源合并版',
                    tag: '一次导入',
                    warn: true,
                    meta: m.merged.count + ' 条 · ' + size(m.merged.bytes) + ' · 已按书源地址去重，首次导入稍慢',
                    local: m.merged.file
                }));
            }

            sources.forEach(function (s) {
                var meta = [s.count + ' 条', size(s.bytes), cleanNote(s.note)]
                    .filter(Boolean).join(' · ');
                list.appendChild(row({
                    name: s.name,
                    meta: meta,
                    origin: s.origin,
                    local: s.local
                }));
            });

            var count = document.getElementById('rd-count');
            if (count) count.textContent = sources.length + ' 份 · ' + total + ' 条';

            var foot = document.getElementById('rd-foot');
            if (foot && m.generatedAt) {
                foot.insertAdjacentHTML('afterbegin',
                    '本页清单生成于 ' + String(m.generatedAt).slice(0, 10) + '。<br>');
            }
        })
        .catch(function (err) {
            var list = document.getElementById('rd-list');
            if (list) {
                list.innerHTML = '';
                list.appendChild(el('p', 'rd-note',
                    '清单读取失败（' + err.message + '）。文件都在 assets/data/reading/sources/ 目录里，可直接下载导入。'));
            }
        });
})();