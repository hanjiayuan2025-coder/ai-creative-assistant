# AI 创作助手 · Vibe Coding System

这不是一份空泛的方法论摘要，而是当前 `ai-creative-assistant` 项目的执行入口。

如果你要继续用 AI 迭代这个项目，默认顺序是：

1. 先读 [PRD.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/PRD.md)
2. 再读 [APP_FLOW.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/APP_FLOW.md)
3. 再读 [TECH_STACK.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/TECH_STACK.md)
4. 再读 [FRONTEND_GUIDELINES.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/FRONTEND_GUIDELINES.md)
5. 如果涉及数据、鉴权、部署或安全，再读 [BACKEND_STRUCTURE.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/BACKEND_STRUCTURE.md)
6. 按 [IMPLEMENTATION_PLAN.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/IMPLEMENTATION_PLAN.md) 的步骤推进
7. 每次开新会话，先读 [CLAUDE.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/CLAUDE.md)、[progress.txt](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/progress.txt)、[lessons.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/lessons.md)

## 当前项目定位

当前项目不是生产级 SaaS，而是一个适合作品集展示和功能验证的 AI 创作工作台 demo：

- 输入中文画面描述
- 调用 LLM 优化 Prompt
- 调用图片模型生成图像
- 本地预览、下载、重生成
- 可选推送到企业微信群
- 用 `localStorage` 保存最近历史

## 当前阶段

项目目前处于：

`Phase 0 / 文档优先重构后的静态 demo 阶段`

已有成果：

- Dashboard 风格前端已完成
- 主流程可运行
- 文档栈已建立

尚未完成：

- 后端代理
- 生产级密钥管理
- 用户认证
- 云端历史记录
- 真正可上线的部署结构

## 如何用这套系统

### 场景 1：你要继续改 UI

先读：

- [PRD.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/PRD.md)
- [FRONTEND_GUIDELINES.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/FRONTEND_GUIDELINES.md)
- [progress.txt](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/progress.txt)

然后只做当前阶段允许的 UI 优化，不擅自改架构。

### 场景 2：你要加功能

先问 5 个问题：

1. 这个功能属于 `P0 / P1 / P2` 哪一层？
2. 它会新增页面还是只改现有流程？
3. 它会不会新增状态、接口或数据结构？
4. 它是不是必须要后端？
5. 它完成后如何验证？

答完之后，再更新对应文档，再写代码。

### 场景 3：你要把 demo 变成正式产品

不要直接在当前静态页上硬堆。

先按 [IMPLEMENTATION_PLAN.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/IMPLEMENTATION_PLAN.md) 执行：

- 先补后端代理
- 再补环境变量和部署
- 再补用户体系和持久化
- 最后做多项目和团队协作

## 核心规则

- 文档第一，代码第二。
- 没更新文档就不算真的想清楚。
- 当前仓库默认是 `static-first`，不要未经批准引入框架。
- 所有 AI 会话默认先读 `CLAUDE.md + progress.txt + lessons.md`。
- 每完成一个可验证步骤，就更新 `progress.txt`。
- 每发现一次容易重复犯的错误，就更新 `lessons.md`。
