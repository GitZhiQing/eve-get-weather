# eve Agent App

This project uses the [eve](https://github.com/vercel/eve) framework. Before writing code, always read the relevant guide in `node_modules/eve/docs/`.

这是一个展示「eve 接入第三方模型服务构建简单 Agent」的最小 demo。

## 项目要点

- **目的**：演示如何让 eve 直连第三方模型（DeepSeek）并使用自定义工具。Agent 收到天气问题时调用 `agent/tools/get_weather.ts`（基于 Open-Meteo 取真实天气）再回答。系统提示词在 `agent/instructions.md`。
- **模型**：DeepSeek 直连（`agent/agent.ts`），用 `@ai-sdk/openai` 的 `createOpenAI` 指向 DeepSeek 的 OpenAI 兼容端点。**必须用 `.chat()` 工厂**（否则 404），且**必须传 `modelContextWindowTokens`**（DeepSeek 不在 gateway catalog，否则 compaction 编译报错）。详见 README「接入第三方模型的关键点」。
- **运行要求**：Node ≥ 24（eve 硬性要求）。`npm run dev` 监听 `http://127.0.0.1:2000`。
- **敏感信息**：`DEEPSEEK_API_KEY` 放 `.env.local`（已被 `.gitignore` 忽略）。**永远不要把 API key 写进命令行或代码**——让进程从 `process.env` 读取。

## 开发约定

- eve 是「文件即配置」：`agent/tools/<name>.ts` 即工具（文件名 = 工具名），`instructions.md` 即系统提示词。
- 改完代码用 `npm run typecheck` 和 `npm run build` 验证。
- `agent/tools/web_search.ts` 用 `disableTool()` 禁用了内置的 provider 侧 web_search（DeepSeek 不支持，会报警告）。
