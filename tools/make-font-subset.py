#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""重切字体子集：页面文案改了之后跑一次，避免新字回退到系统字体。

做法：
  1. 扫 index.html / reading.html / assets/js/*.js / 书源清单，收集实际用字
  2. 用 pyftsubset 从完整字体切出 woff2 子集（400 / 700 两套）
  3. 把新的 unicode-range 写回 style.css 的 @font-face

用法：
    python tools/make-font-subset.py

注意：改完记得 bump index.html / reading.html 里的 style.css?v=。
"""

import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(ROOT, "assets", "fonts")
CSS = os.path.join(ROOT, "assets", "css", "style.css")
CHARS_FILE = os.path.join(ROOT, "tools", "subset-chars.txt")

SCAN = [
    "index.html",
    "reading.html",
    "assets/js/main.js",
    "assets/js/reading.js",
    "assets/data/reading/manifest.json",
]

PAIRS = [
    ("zihunshuiyun.woff2", "zihun-shuiyun-sub.woff2"),
    ("zihungaobai.woff2", "zihun-gaobai-sub.woff2"),
]

# 文字之外还要保住的东西：ASCII 可打印、常用标点
EXTRA = "".join(chr(c) for c in range(0x20, 0x7F)) + "·—–…“”‘’《》〈〉「」『』【】％＋－×÷±°→←↑↓✓✕"


def collect_chars():
    chars = set(EXTRA)
    for rel in SCAN:
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            continue
        text = open(path, encoding="utf-8").read()
        if rel.endswith(".json"):
            try:
                data = json.loads(text)
                for s in data.get("sources", []):
                    text += s.get("name", "") + s.get("note", "")
            except Exception:
                pass
        chars |= set(text)
    return sorted({ord(c) for c in chars if ord(c) >= 0x20})


def to_range(cps):
    ranges, start, prev = [], cps[0], cps[0]
    for c in cps[1:]:
        if c == prev + 1:
            prev = c
        else:
            ranges.append((start, prev))
            start = prev = c
    ranges.append((start, prev))
    out = []
    for a, b in ranges:
        out.append("U+%04X" % a if a == b else "U+%04X-%04X" % (a, b))
    return ", ".join(out), len(ranges)


def main():
    cps = collect_chars()
    text = "".join(chr(c) for c in cps)
    open(CHARS_FILE, "w", encoding="utf-8", newline="\n").write(text)
    css_range, n_ranges = to_range(cps)
    print("用字 %d 个 / %d 个区间" % (len(cps), n_ranges))

    for src, out in PAIRS:
        src_path = os.path.join(FONT_DIR, src)
        out_path = os.path.join(FONT_DIR, out)
        if not os.path.exists(src_path):
            print("缺少源字体:", src)
            return 1
        before = os.path.getsize(out_path) if os.path.exists(out_path) else 0
        cmd = [sys.executable, "-m", "fontTools.subset", src_path,
               "--text-file=" + CHARS_FILE, "--flavor=woff2",
               "--output-file=" + out_path]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)
        after = os.path.getsize(out_path)
        print("%-28s %7.1f KB -> %7.1f KB" % (out, before / 1024, after / 1024))

    css = open(CSS, encoding="utf-8").read()
    for _, out in PAIRS:
        name = out.replace(".woff2", "")
        pat = re.compile(
            r"(url\('\.\./fonts/" + re.escape(name) + r"\.woff2'\)\s*format\('woff2'\);[\s\S]*?unicode-range:\s*)[^;]+(;)")
        css, hits = pat.subn(lambda m: m.group(1) + css_range + m.group(2), css, count=1)
        if hits != 1:
            print("警告：%s 的 unicode-range 没替换成功" % name)
    open(CSS, "w", encoding="utf-8", newline="\n").write(css)
    print("style.css 的 unicode-range 已更新，记得 bump ?v=")
    return 0


if __name__ == "__main__":
    sys.exit(main())