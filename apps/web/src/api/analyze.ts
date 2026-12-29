import type { AnalyzeResult } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export async function analyzeMeeting(text: string): Promise<AnalyzeResult> {
  let res: Response;

  try {
    res = await fetch(`${API_URL}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch {
    throw new Error(
      "Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.",
    );
  }

  if (!res.ok) {
    let message = "Не удалось обработать текст встречи. Попробуйте ещё раз.";
    try {
      const data = await res.json();
      if (Array.isArray(data.message)) message = data.message.join(", ");
      else if (typeof data.message === "string") message = data.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  return res.json();
}
