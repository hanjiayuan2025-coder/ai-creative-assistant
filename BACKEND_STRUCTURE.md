# BACKEND_STRUCTURE.md

## 1. 当前状态说明

当前项目已经进入 `Phase 2` 的最小后端阶段。

它目前的真实结构是：

- 前端通过同源 `POST /api/prompt` 请求 Prompt 优化
- 前端通过同源 `POST /api/generate` 请求图片生成
- 前端通过同源 `POST /api/push` 请求企业微信群推送
- 历史记录保存在浏览器 `localStorage`

也就是说，它现在是“有最小代理层的 demo”，还不是完整生产后端。

## 2. 当前数据结构

### 本地历史记录

存储位置：

- `localStorage.art_history`

结构：

```json
{
  "input": "用户原始中文描述",
  "prompt": "优化后的英文 Prompt",
  "image": "生成图片 URL",
  "time": "本地时间字符串"
}
```

## 3. 当前外部服务依赖

### 同源代理层

- `GET /api/health`
- `POST /api/prompt`
- `POST /api/generate`
- `POST /api/push`

运行载体：

- `server.js`
- Node.js 内置 `http` 服务

### LLM 服务上游

- OpenAI Chat Completions
- DeepSeek Chat Completions

### 图片生成服务上游

- OpenAI Images API

### 分发服务

- 企业微信群机器人 Webhook

## 4. 当前风险

1. 当前代理层还没有统一日志、限流、失败重试
2. 历史记录只保存在本地，换设备即丢失
3. 无用户体系，无法做云端项目管理
4. 还没有真正的持久化 webhook 配置能力
5. 还没有真正的线上部署实例和运行监控

## 5. 目标后端结构（Phase 2 起）

如果项目继续往生产级阶段推进，后端应至少提供以下能力：

### API 路由

- `POST /api/prompt`
  - 输入：`input`, `model`
  - 输出：`optimizedPrompt`

- `POST /api/generate`
  - 输入：`prompt`, `model`
  - 输出：`imageUrl`

- `POST /api/push`
  - 输入：`imageUrl`, `description`, `webhookId or webhookUrl`
  - 输出：`success`, `message`

- `GET /api/history`
  - 输出：用户历史记录列表

- `POST /api/history`
  - 保存一条创作记录

## 6. 目标数据库结构（Phase 3 起）

推荐：Supabase

### users

- `id`
- `email`
- `name`
- `avatar_url`
- `created_at`

### projects

- `id`
- `user_id`
- `title`
- `description`
- `created_at`
- `updated_at`

### generations

- `id`
- `user_id`
- `project_id`
- `input_text`
- `optimized_prompt`
- `image_url`
- `llm_provider`
- `image_provider`
- `status`
- `created_at`

### webhook_configs

- `id`
- `user_id`
- `name`
- `provider`
- `encrypted_secret`
- `created_at`

## 7. 认证结构（Phase 3 起）

推荐：

- Supabase Auth 或 Clerk

需求：

1. 用户登录
2. 用户只能查看自己的项目和生成历史
3. webhook 配置不能暴露给其他用户

## 8. 安全规则

1. 生产阶段禁止把第三方密钥直接放前端
2. 所有敏感请求必须通过后端
3. webhook 配置不能明文持久化到前端
4. 所有用户输入必须在后端做校验
5. 所有失败请求应记录日志

## 9. 当前阶段的实现边界

当前已允许：

- 创建最小 Node 代理代码
- 为 Prompt 优化和图片生成提供同源 API
- 为 webhook 推送提供同源 API
- 使用 `.env` 做本地环境变量管理
- 增加部署配置文件

当前仍不允许：

- 引入数据库
- 构建登录系统
- 直接跳到复杂全栈框架

## 10. 后续迁移原则

从当前静态版走向生产版时，必须遵守：

1. 先补 API 代理
2. 再补环境变量
3. 再补数据库和认证
4. 最后补多项目和团队协作

不要反过来。
