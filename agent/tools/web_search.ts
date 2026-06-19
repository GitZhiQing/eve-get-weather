import { disableTool } from "eve/tools";

// 禁用内置的 web_search 工具。
// 原因：web_search 是 provider 侧能力（由模型供应商执行），DeepSeek 不支持，
// 会触发 AI SDK 警告 "tool type: provider is not supported"。
// 本天气助手的天气数据来自 get_weather 工具，用不到 web_search，禁掉它：
// 既消除警告，也避免模型误调用一个不可用的工具。
export default disableTool();
