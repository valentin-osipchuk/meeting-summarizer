# Meeting Summarizer

Веб-приложение: вставляешь расшифровку встречи — получаешь краткое резюме и список задач.

## Стек

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Express, TypeScript, zod
- **LLM:** DeepSeek через OpenAI SDK
- **Монорепо:** pnpm workspaces
- **Деплой:** Vercel (фронт и бэк)

## Структура

```
apps/
  web/   — React + Vite + Tailwind
  api/   — Express + DeepSeek
    src/
      index.ts     — Express-сервер, роут POST /api/analyze
      analyze.ts   — вызов DeepSeek с tool calling
      types.ts     — Task, AnalyzeResult
```

## Требования

- Node.js 24.x
- pnpm 12.x
- Ключ DeepSeek API с балансом

## Запуск

```bash
pnpm install
```

Создай `apps/api/.env`:

```env
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
PORT=3001
```

Запуск:

```bash
pnpm dev:api   # http://localhost:3001
pnpm dev:web   # http://localhost:5173
```

Или оба сразу: `pnpm dev`.

Опционально для фронта — `apps/web/.env`:

```env
VITE_API_URL=http://localhost:3001
```

## Как работает

1. Клиент валидирует текст: пустой или из пробелов → сообщение, запрос не уходит.
2. `POST /api/analyze` с `{ text }`.
3. Сервер валидирует через zod (`trim().min(1)`) и вызывает DeepSeek с **tool calling** — модель обязана вернуть `{ summary, tasks[] }` по схеме.
4. Клиент показывает резюме и задачи. Нет задач → «На встрече не обсуждали задачи».
5. Ошибка → понятное сообщение + «Повторить», текст сохраняется.

## Технические решения

- **Express, а не NestJS** — NestJS 12 (ESM-only) плохо деплоится на Vercel в монорепо с pnpm: runtime не переваривает ESM, теряются symlinks, zero-config не находит точку входа. Express на Vercel работает предсказуемо и без магии.
- **zod для валидации** — проще, чем class-validator, и не требует декораторов/reflect-metadata.
- **DeepSeek** — совместим с OpenAI SDK, дёшево и быстро.
- **Tool calling, а не JSON Output** — гарантированная структура ответа, не нужно парсить свободный текст.
- **Промпт** явно запрещает выдумывать ответственных и сроки; дата релиза не считается дедлайном задачи.
- **`if (!process.env.VERCEL) app.listen(...)`** — локально сервер слушает порт, на Vercel экспортируется `app` как serverless-функция.

## Деплой на Vercel

Два проекта из одного репозитория:

**Бэкенд:**

- Root Directory: `apps/api`
- Framework Preset: Other
- Build Command: `pnpm vercel-build`
- Env: `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`

**Фронтенд:**

- Root Directory: `apps/web`
- Framework Preset: Vite
- Env: `VITE_API_URL=https://<бэкенд>.vercel.app`

В `pnpm-workspace.yaml` добавлен `allowBuilds: { esbuild: true }` — иначе pnpm 12 блокирует postinstall esbuild и сборка на Vercel падает.

## Ограничения

- Нет аутентификации и рейт-лиминга.
- Нет стриминга и лимита длины текста.
- Нет кэширования.
- DeepSeek prepaid — при нулевом балансе вернётся ошибка.
- Vercel serverless — холодный старт, лимит времени функции.

## Что бы улучшил

- Стриминг ответа (SSE).
- Лимит длины текста + чанкинг.
- Кэш и рейт-лимит.
- Тесты: unit на `analyzeMeeting`, e2e на `POST /api/analyze`.
- Retry с экспоненциальной задержкой при ошибках DeepSeek.

## Переменные окружения

| Переменная          | Где             | Обязательна | По умолчанию               |
| ------------------- | --------------- | ----------- | -------------------------- |
| `DEEPSEEK_API_KEY`  | `apps/api/.env` | Да          | —                          |
| `DEEPSEEK_BASE_URL` | `apps/api/.env` | Нет         | `https://api.deepseek.com` |
| `DEEPSEEK_MODEL`    | `apps/api/.env` | Нет         | `deepseek-chat`            |
| `PORT`              | `apps/api/.env` | Нет         | `3001`                     |
| `VITE_API_URL`      | `apps/web/.env` | Нет         | `http://localhost:3001`    |
