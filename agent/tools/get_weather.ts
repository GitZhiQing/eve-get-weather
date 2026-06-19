import { defineTool } from "eve/tools";
import { z } from "zod";

// WMO weather interpretation codes -> 简体中文描述
// 参考: https://open-meteo.com/en/docs (weather_code)
const WMO_ZH: Record<number, string> = {
  0: "晴",
  1: "晴间多云",
  2: "多云",
  3: "阴",
  45: "雾",
  48: "雾凇",
  51: "毛毛雨",
  53: "毛毛雨",
  55: "毛毛雨",
  56: "冻毛毛雨",
  57: "冻毛毛雨",
  61: "小雨",
  63: "中雨",
  65: "大雨",
  66: "冻雨",
  67: "冻雨",
  71: "小雪",
  73: "中雪",
  75: "大雪",
  77: "阵雪",
  80: "阵雨",
  81: "阵雨",
  82: "强阵雨",
  85: "阵雪",
  86: "强阵雪",
  95: "雷阵雨",
  96: "雷阵雨伴冰雹",
  99: "强雷阵雨伴冰雹",
};

function describeWeatherCode(code: number): string {
  return WMO_ZH[code] ?? "未知天气";
}

// 根据天气数据给出贴心建议的关键词，供人设参考（模型会据此组织语言）
function hints(input: {
  condition: string;
  tempC: number;
  feelsLikeC: number;
  windKmh: number;
  humidity: number;
}): string[] {
  const hints: string[] = [];
  const { condition, tempC, feelsLikeC, windKmh } = input;

  if (/雨|雪|阵雨/.test(condition)) hints.push("带伞、注意路滑");
  if (/雷阵雨|冰雹/.test(condition)) hints.push("避免户外活动、注意防雷");
  if (/雾/.test(condition)) hints.push("能见度低、出行注意安全");
  if (tempC >= 32) hints.push("防暑降温、多喝水、防晒");
  else if (tempC >= 28) hints.push("注意防晒");
  if (tempC <= 0) hints.push("严寒、注意保暖防冻");
  else if (tempC <= 8) hints.push("寒冷、加衣保暖");
  if (feelsLikeC - tempC <= -3) hints.push("体感比实际更冷，多穿一点");
  if (windKmh >= 30) hints.push("风大、注意防风");

  return hints;
}

export default defineTool({
  description:
    "查询某个城市当前的真实天气。返回城市、天气状况（中文）、气温(°C)、体感温度(°C)、湿度(%)、风速(km/h) 以及贴心建议。当用户问天气、温度、要不要带伞、穿什么、适不适合出门时调用。",
  inputSchema: z.object({
    city: z.string().min(1).describe("城市名，可以是中文或英文，例如：上海、北京、Tokyo"),
  }),
  async execute({ city }) {
    // 1. 城市名 -> 经纬度（Open-Meteo Geocoding，免费、无需 key）
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city,
    )}&count=1&language=zh&format=json`;
    const geo = (await fetch(geoUrl).then((r) => r.json())) as {
      results?: Array<{
        name: string;
        latitude: number;
        longitude: number;
        country?: string;
        admin1?: string;
      }>;
    };

    const hit = geo?.results?.[0];
    if (!hit) {
      return {
        city,
        found: false,
        message: `没查到「${city}」这个城市，可能名字写错了或换个相近的城市试试。`,
      };
    }

    // 2. 经纬度 -> 当前天气（Open-Meteo Forecast，免费、无需 key）
    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&timezone=auto`;
    const w = (await fetch(forecastUrl).then((r) => r.json())) as {
      current?: {
        temperature_2m: number;
        relative_humidity_2m: number;
        apparent_temperature: number;
        weather_code: number;
        wind_speed_10m: number;
      };
    };

    const c = w?.current;
    if (!c) {
      return {
        city: hit.name,
        found: true,
        message: `查到了「${hit.name}」，但暂时取不到实时天气数据，稍后再试试呀。`,
      };
    }

    const condition = describeWeatherCode(c.weather_code);
    const result = {
      city: hit.name,
      region: hit.admin1 ?? null,
      country: hit.country ?? null,
      found: true,
      condition,
      temperatureC: c.temperature_2m,
      feelsLikeC: c.apparent_temperature,
      humidity: c.relative_humidity_2m,
      windSpeedKmh: c.wind_speed_10m,
      tips: hints({
        condition,
        tempC: c.temperature_2m,
        feelsLikeC: c.apparent_temperature,
        windKmh: c.wind_speed_10m,
        humidity: c.relative_humidity_2m,
      }),
    };
    return result;
  },
});
