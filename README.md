# 🎨 AI 创作助手 · Text-to-Image + 微信群推送

> 输入一句话 → AI 优化 Prompt → 生成画作 → 一键推送到微信群

## 项目演示

打开 `index.html` 即可体验完整流程。

## 系统架构

```mermaid
graph LR
    A["💬 输入文字描述"] --> B["🧠 LLM 优化 Prompt"]
    B --> C["🎨 DALL·E / SD 生图"]
    C --> D["👁️ 预览 & 编辑"]
    D --> E["📤 推送到微信群"]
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
| Prompt 优化 | OpenAI / DeepSeek API |
| 图片生成 | DALL·E 3 API |
| 群聊推送 | 企业微信群机器人 Webhook |

## 企业微信 Webhook 接入

1. 企业微信群 → 右键 → 添加群机器人
2. 复制 Webhook URL
3. 粘贴到应用的「微信推送」配置中
4. 调用方式：`POST webhook_url`，body 中传图片 base64

## 快速开始

1. 双击 `index.html` 打开
2. 分别配置 LLM API Key 和 图片生成 API Key
3. 输入描述 → 点击生成 → 预览满意后一键推送

## 项目价值

- **创作效率**：从想法到作品分享，全程 30 秒
- **零门槛**：不需要学 Midjourney 复杂指令
- **自动化**：生图+推送一键完成，适合自媒体/社群运营
