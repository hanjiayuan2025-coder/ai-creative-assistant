# 🎨 AI 创作助手 · Text-to-Image + 微信群推送

> 输入一句话 → AI 优化 Prompt → 生成画作 → 一键推送到微信群

## 项目演示

当前版本需要通过本地 Node 服务启动，才能使用同源 `/api` 代理：

```bash
npm start
```

启动后访问：

- `http://127.0.0.1:4173`

## 系统架构

```mermaid
graph LR
    A["💬 输入文字描述"] --> B["🧠 LLM 优化 Prompt"]
    B --> C["🎨 DALL·E / SD 生图"]
    C --> D["👁️ 预览 & 编辑"]
    D --> E["📤 推送到微信群"]

    B -.同源代理.-> F["POST /api/prompt"]
    C -.同源代理.-> G["POST /api/generate"]
    E -.同源代理.-> H["POST /api/push"]
```

## 核心功能

| 功能 | 说明 |
|------|------|
| **智能 Prompt 优化** | 将简单中文描述→专业图片 Prompt（风格/构图/光影/细节） |
| **AI 图片生成** | 支持 DALL·E 3 / Stable Diffusion / 自定义 API |
| **实时预览** | 生成后可预览、下载、重新生成 |
| **微信群推送** | 通过企业微信群机器人 Webhook 一键推送到群聊 |
| **创作历史** | 自动保存每次创作记录 |

## 技术栈

| 组件 | 选型 |
|------|------|
| 前端 | HTML5 + CSS3 + Vanilla JS（零依赖） |
| 代理层 | Node.js 内置 http 服务 |
| Prompt 优化 | `/api/prompt` -> OpenAI / DeepSeek |
| 图片生成 | `/api/generate` -> DALL·E 3 API |
| 群聊推送 | `/api/push` -> 企业微信群机器人 Webhook |

## 企业微信 Webhook 接入

1. 企业微信群 → 右键 → 添加群机器人
2. 复制 Webhook URL
3. 二选一：
   - 本地开发：填入 `.env` 的 `WECHAT_WEBHOOK_URL`
   - 临时覆盖：粘贴到应用的「微信推送」配置中
4. 页面点击“推送到群”后，会先走同源 `/api/push`

## 快速开始

1. 安装 Node.js 18+
2. 复制环境变量模板：

```bash
cp .env.example .env
```

3. 在 `.env` 中填入至少一个可用的 Prompt key，以及 OpenAI 图片 key
4. 在项目目录运行 `npm start`
5. 打开 `http://127.0.0.1:4173`
6. 可选在页面里填入 LLM / 图片 / webhook 作为本地覆盖
7. 输入描述 → 点击生成 → 预览满意后一键推送

## 本地环境变量

```bash
PORT=4173
OPENAI_API_KEY=
DEEPSEEK_API_KEY=
WECHAT_WEBHOOK_URL=
```

说明：

- `OPENAI_API_KEY`：OpenAI Prompt 和图片生成都可使用
- `DEEPSEEK_API_KEY`：只用于 DeepSeek Prompt 优化
- `WECHAT_WEBHOOK_URL`：企业微信群机器人推送默认地址

## 部署准备

当前仓库已附带 [render.yaml](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/render.yaml)，可以直接部署到 [Render](https://render.com/)：

1. 把仓库推到 GitHub
2. 在 Render 新建 Web Service
3. 选择仓库并读取 `render.yaml`
4. 在 Render 后台补环境变量：
   - `OPENAI_API_KEY`
   - `DEEPSEEK_API_KEY`
   - `WECHAT_WEBHOOK_URL`
5. 首次部署完成后即可获得公开 URL

## 项目价值

- **创作效率**：从想法到作品分享，全程 30 秒
- **零门槛**：不需要学 Midjourney 复杂指令
- **自动化**：生图+推送一键完成，适合自媒体/社群运营
