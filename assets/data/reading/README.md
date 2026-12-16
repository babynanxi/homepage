# 阅读书源备份

喵公子（yuedu.miaogongzi.net）书源汇总页的全量镜像。汇总页或原始链接哪天打不开，这里的东西仍然可用。

页面入口：[/reading.html](../../../reading.html)（个人导航 → 阅读 → 书源库）

## 目录说明

| 文件 | 用途 |
| --- | --- |
| `sources/*.json` | 汇总页上的 11 份书源合集，逐份原样保存，一份不多一份不少 |
| `all-in-one.json` | 上面 11 份按书源地址去重合并后的版本，一次导入全部（1076 条，约 8.3 MB） |
| `miaogongziDY.json` | 原版订阅源 `miaogongziDY.json` 的原样备份 |
| `subscription.json` | 改造后的订阅源，指向本站镜像页，替代原版使用 |
| `feed.html` | 订阅镜像页，`subscription.json` 的解析目标，每条列一份书源备份 |
| `manifest.json` | 清单：中文名、条数、体积、sha256、原始地址、导入链接 |

## 怎么用

**导入某一份书源**：`yuedu://booksource/importonline?src=<本站>/assets/data/reading/sources/01-nyasama-repo.json`
在手机上点这个链接会唤起「阅读」App，也可以在 App 里手动粘贴地址导入。

**一次导入全部**：把 `all-in-one.json` 的地址交给 App。1076 条一次导入会比较慢，建议只装需要的合集。

**订阅**：`yuedu://rsssource/importonline?src=<本站>/assets/data/reading/subscription.json`
导入后在「阅读 → 订阅」里会看到「NanXi 书源备份」，点进去能看到全部书源并逐个导入。原版订阅地址是
`http://yuedu.miaogongzi.net/shuyuan/miaogongziDY.json`，指向喵公子的汇总页。

## 怎么更新

```bash
python tools/build-reading.py                        # 重新抓取全部书源与订阅，base url 用 https://nanxi.tech
python tools/build-reading.py https://foo.pages.dev  # 换域名部署时重新生成，订阅里的绝对地址跟着变
python tools/build-reading.py --offline              # 不联网，只用已下载的文件重建清单/订阅/镜像页
```

抓取会对 gzip 响应解压、校验 JSON 数组、记录条数与 sha256；某个源挂了会退回本地已有文件，不会把已有备份冲掉。

`subscription.json` 和 `feed.html` 里写死了 base url（阅读 App 不执行 JS，订阅源必须给绝对地址）。所以换域名部署、又想让订阅仍然指向自己时，重跑一次脚本带上新域名即可。

## 说明

书源版权归各自作者所有，这里只做可用性备份，不做任何修改。书源规则里的接口地址还是原来站点的，如果某个书源失效，需要原作者更新，本站只能保住「规则文本不丢」。