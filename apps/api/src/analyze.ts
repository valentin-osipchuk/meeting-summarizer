import OpenAI from "openai";
import type { AnalyzeResult } from "./types.js";

const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
});

const MODEL = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";

const SYSTEM_PROMPT = `Ты — ассистент, который анализирует расшифровки встреч.
Верни краткое резюме встречи и список задач.

Правила:
- Резюме — 1–3 предложения о ключевых договорённостях.
- Задачи — только то, что реально обсуждали как задачу.
- assignee указывай ТОЛЬКО если ответственный явно назван.
- dueDate указывай ТОЛЬКО если срок назван именно для этой задачи.
- Если дата упомянута как дата релиза/события, а не дедлайн задачи — НЕ ставь её в dueDate.
- Если задач не обсуждали — верни пустой массив tasks.
- Не выдумывай ответственных и сроки.`;

const ANALYZE_TOOL: OpenAI.Chat.Completions.ChatCompletionTool = {
  type: "function",
  function: {
    name: "save_analysis",
    description: "Сохранить резюме встречи и список задач",
    parameters: {
      type: "object",
      properties: {
        summary: { type: "string", description: "Краткое резюме встречи" },
        tasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string", description: "Что нужно сделать" },
              assignee: {
                type: "string",
                description: "Ответственный, если назван",
              },
              dueDate: {
                type: "string",
                description: "Срок, если назван для этой задачи",
              },
            },
            required: ["title"],
          },
        },
      },
      required: ["summary", "tasks"],
    },
  },
};

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** i));
      }
    }
  }
  throw lastError;
}

export async function analyzeMeeting(text: string): Promise<AnalyzeResult> {
  const completion = await withRetry(() =>
    client.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: text },
      ],
      tools: [ANALYZE_TOOL],
      tool_choice: { type: "function", function: { name: "save_analysis" } },
      temperature: 0.2,
    }),
  );

  const toolCall = completion.choices[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.type !== "function") {
    throw new Error("Модель не вернула структурированный результат");
  }

  const args = JSON.parse(toolCall.function.arguments) as AnalyzeResult;
  return {
    summary: args.summary ?? "",
    tasks: Array.isArray(args.tasks) ? args.tasks : [],
  };
}
