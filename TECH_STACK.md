# TECH_STACK.md

## 1. 当前技术栈

这是一个 `static-first` 项目，当前阶段默认不引入框架，但已经补了最小 Node 代理层承接核心 API。

### 前端

- HTML5
- CSS3
- Vanilla JavaScript（ES2020 语法级别）

### 后端承载

- Node.js 内置 `http` 服务
- 无外部运行时依赖
- 以同源 `/api/*` 方式代理第三方请求

### 本地运行

- `node server.js`
- 或 `npm start`

不再推荐继续使用 `python3 -m http.server 4173`，因为当前阶段已经需要同源 API 代理。

### 浏览器存储

- `localStorage`
  - key: `art_history`

### 第三方接口

- Prompt 优化上游：
  - OpenAI Chat Completions API
  - DeepSeek Chat Completions API
- 图片生成上游：
  - OpenAI Images API
- 群推送：
  - 企业微信群机器人 Webhook

### 当前同源 API

- `GET /api/health`
- `POST /api/prompt`
- `POST /api/generate`
- `POST /api/push`

## 2. 当前代码结构

- `index.html`：页面结构
- `style.css`：视觉系统和响应式布局
- `script.js`：业务逻辑、同源接口请求、历史记录、toast
- `server.js`：最小 Node 代理服务和静态资源服务
- `package.json`：本地启动脚本
- `.env.example`：本地环境变量模板
- `render.yaml`：Render 部署配置
- `README.md`：项目说明

## 3. 当前明确不允许的技术决策

在没有明确批准之前，不允许 AI 自作主张：

1. 把项目迁移到 React / Next.js
2. 无理由引入 npm 依赖和构建系统
3. 引入新的 UI 库
4. 修改为 SSR 或复杂全栈架构
5. 引入状态管理库

原因：

当前阶段目标是把现有 demo 文档化、产品化、可维护化，而不是无边界重写。

## 4. 当前兼容目标

目标浏览器：

- Chrome 最新版
- Safari 最新版
- Edge 最新版

最低要求：

- 支持现代 `fetch`
- 支持 `localStorage`
- 支持 CSS `backdrop-filter` 的降级兼容

## 5. 接口约束

### Prompt 优化接口

- 前端调用：`POST /api/prompt`
- 服务端上游：
  - OpenAI: `https://api.openai.com/v1/chat/completions` / `gpt-4o`
  - DeepSeek: `https://api.deepseek.com/v1/chat/completions` / `deepseek-chat`

### 图片生成接口

- 前端调用：`POST /api/generate`
- 服务端上游：`https://api.openai.com/v1/images/generations`
- model:
  - `dall-e-3`
  - `dall-e-2`

### 企业微信群推送

- 前端调用：`POST /api/push`
- 服务端上游：企业微信群机器人 Webhook
- 支持：
  - 前端临时传入 `webhookUrl`
  - 或服务端使用 `WECHAT_WEBHOOK_URL`

## 6. 环境变量策略

### 当前状态

当前 demo 已支持两种方式：

1. 服务端环境变量注入
2. 用户在界面中临时输入 key / webhook 作为本地覆盖

### 当前本地开发推荐方式

1. 复制 `.env.example` 为 `.env`
2. 在 `.env` 中填入真实密钥
3. 运行 `npm start`

### 生产规则

如果项目进入线上生产阶段：

1. 前端页面中不能再长期暴露密钥输入作为主方案
2. 所有核心第三方 API 访问必须迁移到后端代理
3. 环境变量必须使用部署平台变量管理
4. `.env` 只用于本地开发，不得提交仓库

## 7. 后续可批准的技术栈迁移

只有在 `Phase 2 / Phase 3` 明确启动后，才允许评估迁移到：

- Next.js
- React
- TypeScript
- Tailwind
- Supabase
- Vercel

迁移前必须先更新：

- [PRD.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/PRD.md)
- [BACKEND_STRUCTURE.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/BACKEND_STRUCTURE.md)
- [IMPLEMENTATION_PLAN.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/IMPLEMENTATION_PLAN.md)

## 8. 技术选型原则

### 当前阶段原则

- 少依赖
- 可直接运行
- 易展示
- 易让 AI 理解

### 后续阶段原则

- 安全优先
- 部署优先
- 可维护优先
- 持久化优先
