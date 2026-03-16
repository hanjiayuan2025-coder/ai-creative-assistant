# CLAUDE.md

你正在处理的项目是：

`ai-creative-assistant`

这是一个以 `static-first` 为原则的 AI 创作助手项目，当前目标是：

1. 保持前端 demo 可运行
2. 保持作品集展示质量
3. 通过文档系统让 AI 在后续会话中稳定工作

## 会话开始时必须先读

1. [PRD.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/PRD.md)
2. [APP_FLOW.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/APP_FLOW.md)
3. [TECH_STACK.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/TECH_STACK.md)
4. [FRONTEND_GUIDELINES.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/FRONTEND_GUIDELINES.md)
5. [BACKEND_STRUCTURE.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/BACKEND_STRUCTURE.md)
6. [IMPLEMENTATION_PLAN.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/IMPLEMENTATION_PLAN.md)
7. [progress.txt](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/progress.txt)
8. [lessons.md](/Users/hanjiayuan/Desktop/产品经理/ai-creative-assistant/lessons.md)

## 项目硬规则

### 规则 1：文档优先

不要先写代码再倒推需求。

如果需求、流程、边界或技术方案没写清楚，先更新文档。

### 规则 2：当前阶段是 static-first

在没有明确批准前，不要：

- 引入 React / Next.js
- 引入 npm UI 库
- 引入 TypeScript
- 引入数据库
- 引入认证系统
- 大规模重构项目结构

### 规则 3：保留现有关键挂点

以下 DOM id 是当前脚本逻辑依赖的关键挂点，改 UI 时不能擅自删除：

- `user-input`
- `generate-btn`
- `llm-model`
- `img-model`
- `llm-key`
- `img-key`
- `webhook-url`
- `prompt-card`
- `optimized-prompt`
- `result-card`
- `result-image`
- `push-status`
- `history-grid`
- `config-card`
- `config-body`
- `canvas-empty`

### 规则 4：不要把“展示感”做成“屎山”

允许做高级 UI，但必须：

- 结构清晰
- 状态清晰
- 可维护
- 不牺牲主流程

### 规则 5：安全边界要说清楚

当前 demo 允许用户前端输入 key，是为了本地体验，不代表生产可接受。

如果你要实现生产级能力，必须先走 `Phase 2`。

### 规则 6：本地环境变量优先，前端输入只是覆盖层

当前项目已经支持 `.env`。

默认规则：

- 本地开发优先读 `.env`
- 前端配置栏里的 key / webhook 只是临时覆盖
- 不要再把“前端手填密钥”写成主流程文案

## 实施规则

1. 一次只推进一个明确步骤
2. 每次改动后都要想：是否影响当前主流程
3. 如果修正了一个容易重复犯的错误，更新 `lessons.md`
4. 如果完成了一个阶段任务，更新 `progress.txt`

## 输出风格要求

1. 解释要用 plain language
2. 先说改了什么，再说为什么
3. 不要用空泛的大词掩盖真实状态
4. 实习 / demo 项目不要假装成成熟生产系统

## 如果不确定怎么办

优先遵循：

1. PRD 的范围
2. IMPLEMENTATION_PLAN 的阶段顺序
3. FRONTEND_GUIDELINES 的视觉规则
4. TECH_STACK 的技术边界

如果还是不确定，先保守，不要擅自加复杂度。
