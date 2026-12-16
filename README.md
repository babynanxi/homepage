# homepage

一个简洁美观、响应式的多功能个人主页模板，适合开发者、极客、博主展示自我、作品、导航等内容。

copy of [Deer](https://github.com/deerwan) 
---

## ✨ 特性

- 个人简介、技能、兴趣展示
- 博客、导航、留言等多区块
- 自定义常用导航
- GitHub Discussions/Issues 留言板
- 网易云音乐播放器
- 响应式设计，适配 PC & 移动端
- SEO 优化，社交媒体预览
- 丰富图标，极简加载动画

---

## 🚀 快速部署

1. **Fork 本仓库** 到你的 GitHub 账号。
2. 进入仓库 `Settings` → `Pages`，选择 `main` 分支，保存。
3. 访问自动生成的网址即可上线。

> 也可用 Cloudflare Pages，直接导入仓库、默认设置一键部署。

---

## 🗂️ 目录结构

```
homepage/
├── assets/         # 静态资源
│   ├── css/        # 样式
│   ├── data/       # 数据文件（书源备份，见 assets/data/reading/README.md）
│   ├── fonts/      # 字体（子集 + 完整兜底）
│   ├── img/        # 图片
│   ├── js/         # 脚本
│   └── sounds/     # 音效
├── tools/          # 维护脚本（build-reading.py 抓取并本地化阅读书源）
├── deploy/         # 部署用的 nginx 参考配置与说明
├── docs/           # 使用文档
├── index.html      # 主页入口
├── reading.html    # 阅读书源备份页
├── manifest.json   # PWA 配置
├── web.config      # 部署配置
├── CNAME           # 自定义域名
├── LICENSE         # 许可证
└── README.md
```

---

## ⚙️ 配置说明

- **API 配置**：在 `main.js` 填写壁纸、一言等 API 地址。
- **留言板**：用 [Giscus](https://giscus.app/zh-CN) 配置 GitHub Discussions 留言。
- **书源备份**：`python tools/build-reading.py` 重新抓取；换域名部署时带上新地址，订阅里的绝对链接会一起更新。
- **改样式或脚本后**：同步改 `index.html` 里 `style.css?v=` / `main.js?v=` 的版本号，否则浏览器和 CDN 会继续用旧文件。

---

## 📄 License

Apache-2.0 license

---

## 🤝 贡献

欢迎 PR、Issue 反馈与贡献！