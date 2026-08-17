# 代客简历生成工具

## 项目简介

本机运行的代客简历生成工具，支持文字/Word/PDF 资料导入、AI 解析、三套 WPS 风格模板、AI 优化、PDF 导出。

## 本地运行

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`。

## DeepSeek 配置

创建 `.env.local`（已 gitignore）：

```text
VITE_DEEPSEEK_API_KEY=你的Key
```

说明：这是本地单用户工具，Key 会随前端代码可见，仅用于本机使用；不要提交 `.env.local`。

## 测试与构建

```bash
npm test
npm run build
```

## 目录结构

- `src/lib`：解析、AI、存储、导出
- `src/components`：页面与模板
- `src/data`：模板注册、新建简历

## 数据存储

简历保存在浏览器 IndexedDB，首次启动会自动迁移旧的 localStorage 数据。

## 功能清单

导入、解析确认、编辑、模板、AI 优化、岗位 JD 图片识别、技能/语言两栏、导出、客户列表。
