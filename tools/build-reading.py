#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把「喵公子」的书源与订阅源全部本地化，做成可离线使用的备份。

用法:
    python tools/build-reading.py                        # 抓取 + 生成，base url 用 https://nanxi.tech
    python tools/build-reading.py https://foo.pages.dev  # 换域名部署时重新生成（订阅里的绝对地址会跟着变）
    python tools/build-reading.py --offline              # 不联网，只用已下载的 sources/*.json 重建产物

产物（全部落在 assets/data/reading/）:
    sources/<slug>.json    11 份原始书源，一份不多一份不少
    all-in-one.json        去重合并版，一次导入全部书源
    miaogongziDY.json      原订阅源原样备份
    subscription.json      指向本站的订阅源（自建备用）
    feed.html              订阅镜像页，供 App 按原规则解析
    manifest.json          清单：中文名 / 条数 / 体积 / sha256 / 原始地址
"""

import base64
import gzip
import hashlib
import json
import os
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "data", "reading")
SRC = os.path.join(OUT, "sources")
UA = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/126.0 Safari/537.36",
    "Accept-Encoding": "gzip",
}

# slug, 中文名, 原始地址, 站点上标注的更新信息
SOURCES = [
    ("01-nyasama-repo", "源仓库书源", "https://shuyuan.nyasama.cc/cdn/5f626361539d546e6fa3a02b24598284.json", "2025-11-25 · 463 个"),
    ("02-xiu2", "XIU2 精品书源", "https://gh.ns114.cc/github.com/XIU2/Yuedu/raw/refs/heads/master/shuyuan", "2026-08 更新"),
    ("03-yicheng", "一程的书源合集", "https://cdn.mgz.la/shuyuan/250701%E6%9C%80%E5%90%8E%E4%B8%80%E7%89%88%E4%B8%80%E7%A8%8B.json", "2025-07-01 · 81 个"),
    ("04-manhua-xiaohan", "漫画源 · 小寒", "https://shuyuan.nyasama.cc/shuyuan/c5dccfb4fea13577819b10e0a3a810ea.json", "2024-12-19 更新"),
    ("05-mingyue", "明月照大江书源合集", "https://sy.nyasama.cc/shuyuan/469b68b8c8e7344eb38664d2fb1bdd17.json", "2025-01-01 更新"),
    ("06-wending", "稳定书源合集", "https://shuyuan-api.yiove.com/import/book-source-collection/eaedccd4-1252-4962-a565-c7a342f95f90", "2026-08 更新"),
    ("07-nanfeng", "楠枫书源合集", "https://shuyuan.nyasama.cc/shuyuan/f5b15e9641d164937061974cfefb675c.json", "2025-07 更新"),
    ("08-guaner", "关耳女频", "https://cdn.mgz.la/shuyuan/guaner25.02.03.txt", "2025-02-03 · 86 个"),
    ("09-pobing", "破冰书源", "https://legado.miaogongzi.org/%E9%98%85%E8%AF%BB%E4%B9%A6%E6%BA%90/sy.json", "9 月更新 · 128 个"),
    ("10-huangfanfan", "黄凡凡书源", "https://legado.miaogongzi.org/%E9%98%85%E8%AF%BB%E4%B9%A6%E6%BA%90/hff.json", "9 月更新 · 68 个"),
    ("11-bushixuanqi", "不世玄奇搜索引擎书源", "https://cdn.miaogongzi.cc/shuyuan/%E6%90%9C%E7%B4%A2%E5%BC%95%E6%93%8E%E9%80%9A%E7%94%A8.json", "通用 · 有更新"),
]

SUB_URL = "http://yuedu.miaogongzi.net/shuyuan/miaogongziDY.json"
GX_PAGE = "https://yuedu.miaogongzi.net/gx.html"


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    text = data.decode("utf-8", "replace").lstrip("\ufeff").strip()
    if text.startswith("<") and not text.startswith("<?"):
        raise ValueError("返回的是 HTML 而不是 JSON，可能被拦截了")
    return text


def sha256_of(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def load_source(path):
    """返回 (条目列表, 文本)"""
    text = open(path, encoding="utf-8").read().strip()
    items = json.loads(text)
    if not isinstance(items, list):
        raise ValueError("不是 JSON 数组")
    return items, text


def source_key(item):
    for k in ("bookSourceUrl", "sourceUrl", "bookSourceName", "sourceName"):
        v = item.get(k)
        if isinstance(v, str) and v.strip():
            return v.strip().lower()
    return None


def build_feed(base):
    """生成订阅镜像页：结构必须匹配 ruleArticles=id.content@h3 / ruleLink=a@href / ruleTitle=a@textNodes"""
    rows = []
    for slug, cn, url, note in SOURCES:
        link = "yuedu://booksource/importonline?src=%s/assets/data/reading/sources/%s.json" % (base, slug)
        rows.append('        <h3><a href="%s">%s（%s）</a></h3>' % (link, cn, note))
    link = "yuedu://booksource/importonline?src=%s/assets/data/reading/all-in-one.json" % base
    rows.insert(0, '        <h3><a href="%s">全部书源合并版（一次导入全部）</a></h3>' % link)
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>NanXi 书源备份 · 订阅源</title>
<style>
  body{font:16px/1.7 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;margin:0;padding:24px;background:#151321;color:#e8e6f0}
  h1{font-size:19px;margin:0 0 6px}
  p{color:#a8a4bd;font-size:13px;margin:0 0 20px}
  #content h3{margin:0 0 10px;padding:14px 16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;font-size:15px;font-weight:500}
  #content a{color:#e8e6f0;text-decoration:none;display:block}
</style>
</head>
<body>
<h1>NanXi 书源备份</h1>
<p>此页供「阅读」App 的订阅源解析，每条对应一份本站镜像的书源备份。</p>
<div id="content">
%s
</div>
</body>
</html>
""" % "\n".join(rows)


def main():
    args = [a for a in sys.argv[1:]]
    offline = "--offline" in args
    base = next((a for a in args if a.startswith("http")), "https://nanxi.tech").rstrip("/")

    os.makedirs(SRC, exist_ok=True)
    entries = []

    for slug, cn, url, note in SOURCES:
        path = os.path.join(SRC, slug + ".json")
        if not offline or not os.path.exists(path):
            try:
                text = fetch(url)
                json.loads(text)
                with open(path, "w", encoding="utf-8", newline="\n") as f:
                    f.write(text)
                print("下载 %-22s %s" % (slug, note))
            except Exception as e:
                if os.path.exists(path):
                    print("下载失败，用本地已有文件 %-16s %s" % (slug, e))
                else:
                    print("跳过 %-22s %s" % (slug, e))
                    continue
        items, text = load_source(path)
        entries.append({
            "slug": slug,
            "name": cn,
            "note": note,
            "count": len(items),
            "bytes": len(text.encode("utf-8")),
            "sha256": sha256_of(text),
            "origin": url,
            "local": "assets/data/reading/sources/%s.json" % slug,
            "importUrl": "yuedu://booksource/importonline?src=%s/assets/data/reading/sources/%s.json" % (base, slug),
        })

    # 合并去重
    merged, seen = [], set()
    for e in entries:
        items, _ = load_source(os.path.join(ROOT, e["local"]))
        for item in items:
            k = source_key(item)
            if k and k in seen:
                continue
            seen.add(k)
            merged.append(item)
    merged_text = json.dumps(merged, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(OUT, "all-in-one.json"), "w", encoding="utf-8", newline="\n") as f:
        f.write(merged_text)

    # 订阅源：原样备份 + 改造为指向本站
    sub_path = os.path.join(OUT, "miaogongziDY.json")
    if not offline or not os.path.exists(sub_path):
        try:
            text = fetch(SUB_URL)
            json.dump(json.loads(text), open(sub_path, "w", encoding="utf-8", newline="\n"),
                      ensure_ascii=False, indent=2)
        except Exception as e:
            print("订阅源下载失败:", e)
    orig = json.load(open(sub_path, encoding="utf-8"))
    mine = json.loads(json.dumps(orig))
    icon = os.path.join(ROOT, "assets", "img", "nanxi.png")
    if os.path.exists(icon) and os.path.getsize(icon) < 60000:
        mine[0]["sourceIcon"] = "data:image/png;base64," + base64.b64encode(open(icon, "rb").read()).decode()
    mine[0]["sourceName"] = "NanXi 书源备份"
    mine[0]["sourceUrl"] = base + "/assets/data/reading/feed.html"
    mine[0]["sortUrl"] = "首页::" + base + "/assets/data/reading/feed.html"
    mine[0]["lastUpdateTime"] = int(time.time() * 1000)
    json.dump(mine, open(os.path.join(OUT, "subscription.json"), "w", encoding="utf-8", newline="\n"),
              ensure_ascii=False, indent=2)

    # 镜像页
    with open(os.path.join(OUT, "feed.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(build_feed(base))

    # 清单
    manifest = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "baseUrl": base,
        "originPage": GX_PAGE,
        "originSubscription": SUB_URL,
        "sources": entries,
        "merged": {
            "file": "assets/data/reading/all-in-one.json",
            "count": len(merged),
            "bytes": len(merged_text.encode("utf-8")),
            "importUrl": "yuedu://booksource/importonline?src=%s/assets/data/reading/all-in-one.json" % base,
        },
        "subscription": {
            "file": "assets/data/reading/subscription.json",
            "importUrl": "yuedu://rsssource/importonline?src=%s/assets/data/reading/subscription.json" % base,
            "feed": base + "/assets/data/reading/feed.html",
        },
    }
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8", newline="\n"),
              ensure_ascii=False, indent=2)

    total = sum(e["bytes"] for e in entries)
    print("\n书源 %d 份 / %d 条 / %.1f MB；合并去重 %d 条 / %.1f MB"
          % (len(entries), sum(e["count"] for e in entries), total / 1024 / 1024,
             len(merged), len(merged_text.encode()) / 1024 / 1024))
    print("base url:", base)
    print("输出目录:", OUT)


if __name__ == "__main__":
    main()