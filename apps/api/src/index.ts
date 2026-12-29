import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { analyzeMeeting } from "./analyze.js";

const app = express();

// Vercel — это прокси. Без trust proxy rate limiter видит IP прокси,
// а не клиента, и блокирует всех разом.
app.set("trust proxy", 1);

app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

const MAX_TEXT_LENGTH = 20_000;

// 40 запросов с одного IP за 5 минут
const analyzeLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Слишком много запросов. Попробуйте позже.",
    error: "Too Many Requests",
    statusCode: 429,
  },
});

const AnalyzeSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Текст встречи не может быть пустым")
    .max(
      MAX_TEXT_LENGTH,
      `Текст слишком длинный (максимум ${MAX_TEXT_LENGTH} символов)`,
    ),
});

app.post("/api/analyze", analyzeLimiter, async (req, res) => {
  const parsed = AnalyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: parsed.error.errors.map((e) => e.message),
      error: "Bad Request",
      statusCode: 400,
    });
  }

  try {
    const result = await analyzeMeeting(parsed.data.text);
    return res.json(result);
  } catch (error) {
    console.error(
      "DeepSeek request failed:",
      error instanceof Error ? error.message : "unknown",
    );
    return res.status(502).json({
      message: "Не удалось обработать текст встречи. Попробуйте ещё раз.",
      error: "Bad Gateway",
      statusCode: 502,
    });
  }
});

const port = Number(process.env.PORT ?? 3001);

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

export default app;
