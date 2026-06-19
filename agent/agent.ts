import { createOpenAI } from "@ai-sdk/openai";
import { defineAgent } from "eve";

// DeepSeek 提供 OpenAI 兼容接口，所以用 @ai-sdk/openai 的 createOpenAI
// 把 baseURL 指向 DeepSeek 官方端点即可直连（不走 Vercel AI Gateway）。
// 需要 .env.local 里设置 DEEPSEEK_API_KEY。
const deepseek = createOpenAI({
  baseURL: "https://api.deepseek.com/v1",
  apiKey: process.env.DEEPSEEK_API_KEY,
  // @ai-sdk/openai 默认走 OpenAI 的 /responses 端点，DeepSeek 不支持（返回 404）。
  // 下面用 .chat() 显式走 /chat/completions（DeepSeek 兼容的 OpenAI 接口）。
});

export default defineAgent({
  model: deepseek.chat("deepseek-v4-pro"),
  // DeepSeek-V4-Pro 不在 AI Gateway 已知 catalog 里，eve 编译 compaction 时
  // 拿不到它的上下文窗口元数据会报错。这里显式告知窗口大小（token 数），
  // compaction 便以此为准，不再去 catalog 查询。
  modelContextWindowTokens: 128_000,
});
