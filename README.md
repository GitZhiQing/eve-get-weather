# Get Weather — An eve Agent Demo

一个最小 demo，展示如何用 [Vercel eve](https://vercel.com/eve) 接入**第三方模型服务**（[DeepSeek](https://www.deepseek.com/)）构建一个带工具调用的简单 Agent。

Agent 收到天气相关问题时，会调用自定义的 `get_weather` 工具获取真实天气数据，再用自然语言回答。

> eve 目前处于 public beta，API 可能在正式发布前调整。本项目固定在 `eve@0.11.7`。

## 前置要求

- **Node.js ≥ 24**（eve 硬性要求）
- **DeepSeek API key**（https://platform.deepseek.com/ 申请）

## 快速开始

```bash
npm install
cp .env.example .env.local   # 填入 DEEPSEEK_API_KEY
npm run dev                  # 启动后监听 http://127.0.0.1:2000
```

通过 HTTP session API 调用：

```bash
curl -X POST http://127.0.0.1:2000/eve/v1/session \
  -H 'content-type: application/json' \
  -d '{"message":"上海天气怎么样？"}'

curl http://127.0.0.1:2000/eve/v1/session/<sessionId>/stream
```

## 项目结构

```
agent/
├── agent.ts            # 模型配置：DeepSeek 直连
├── instructions.md     # 系统提示词
├── channels/eve.ts     # 默认 HTTP 通道
└── tools/
    ├── get_weather.ts  # 自定义工具（Open-Meteo 天气数据）
    └── web_search.ts   # 禁用内置 web_search
```

eve 是「文件即配置」：`agent/tools/` 下每个文件就是一个工具，文件名即工具名；`instructions.md` 即系统提示词。

## 接入第三方模型的关键点

eve 默认通过 `model: "provider/model"` 字符串走 Vercel AI Gateway。要直连第三方模型服务，传一个 provider 实例即可（见 `agent/agent.ts`）：

```ts
import { createOpenAI } from "@ai-sdk/openai";
import { defineAgent } from "eve";

const deepseek = createOpenAI({
  baseURL: "https://api.deepseek.com/v1",
  apiKey: process.env.DEEPSEEK_API_KEY,
});

export default defineAgent({
  model: deepseek.chat("deepseek-v4-pro"),
  modelContextWindowTokens: 128_000,
});
```

用 DeepSeek（OpenAI 兼容接口）时有两个坑：

1. **用 `.chat()` 工厂，不要用默认工厂**：`deepseek.chat(...)` 走 `/chat/completions`；默认的 `deepseek(...)` 会打 OpenAI 的 `/v1/responses` 端点，DeepSeek 不支持，返回 404。
2. **传 `modelContextWindowTokens`**：第三方模型不在 AI Gateway catalog 里，eve 编译 compaction 时拿不到上下文窗口会报错，手传一个值即可。

换其他模型同理：装对应 `@ai-sdk/*` 包，构造 provider 实例传入。

## 脚本

| 命令                | 说明                           |
| ------------------- | ------------------------------ |
| `npm run dev`       | 启动开发服务（TUI + HTTP API） |
| `npm run build`     | 构建生产产物（Nitro server）   |
| `npm run typecheck` | 类型检查                       |

## 许可证

[MIT](./LICENSE)
