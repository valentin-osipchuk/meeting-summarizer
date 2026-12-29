# Meeting Summarizer

Веб-приложение, которое превращает расшифровку встречи в краткое резюме и список задач.

## Стек

- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, Inter
- **Backend:** Express, TypeScript, zod
- **LLM:** DeepSeek через OpenAI SDK
- **Монорепо:** pnpm workspaces
- **Деплой:** Vercel (фронт и бэк)

## Структура

```
apps/
  web/   — React + Vite + Tailwind
    src/
      App.tsx          — онбординг, форма, состояния, результат
      api/
        analyze.ts     — fetch к /api/analyze
        types.ts       — Task, AnalyzeResult
  api/   — Express + DeepSeek
    src/
      index.ts         — Express-сервер, роут POST /api/analyze
      analyze.ts       — вызов DeepSeek с tool calling + retry
      types.ts         — Task, AnalyzeResult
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

1. При первом заходе — приветственный экран с кнопкой «Начать». После нажатия форма появляется с fade-in. Состояние сбрасывается только перезагрузкой страницы.
2. Пользователь вставляет текст. Счётчик показывает `N / 20 000`. Текст сохраняется в `localStorage`. Текст можно вставить вручную или загрузить из файла `.txt` / `.md` (до 1 МБ). Содержимое попадает в поле, имя файла показывается рядом с кнопкой.
3. Клиент валидирует: пустой/пробелы → сообщение, запрос не уходит; >20 000 символов → сообщение, запрос не уходит.
4. `POST /api/analyze` с `{ text }`.
5. Сервер валидирует через zod (`trim().min(1).max(20000)`) и вызывает DeepSeek с **tool calling** — модель обязана вернуть `{ summary, tasks[] }` по схеме. При временных ошибках — retry с экспоненциальной задержкой (3 попытки).
6. Клиент показывает резюме и задачи. Нет задач → «На встрече не обсуждали задачи».
7. Ошибка → понятное сообщение + «Повторить», текст сохраняется.
8. Кнопка «Скопировать» кладёт результат в Markdown в буфер обмена.

## Технические решения

- **Express** — Express на Vercel работает предсказуемо.
- **zod для валидации** — проще class-validator, не требует декораторов и reflect-metadata.
- **DeepSeek** — совместим с OpenAI SDK, дёшево и быстро.
- **Tool calling, а не JSON Output** — гарантированная структура ответа, не нужно парсить свободный текст.
- **Промпт** явно запрещает выдумывать ответственных и сроки; дата релиза не считается дедлайном задачи.
- **`if (!process.env.VERCEL) app.listen(...)`** — локально сервер слушает порт, на Vercel экспортируется `app` как serverless-функция.
- **Retry с экспоненциальной задержкой** — 3 попытки, задержки 500ms / 1000ms.
- **`allowBuilds: { esbuild: true }`** в `pnpm-workspace.yaml` — иначе pnpm 12 блокирует postinstall esbuild и сборка на Vercel падает.
- **Rate limiting** — `express-rate-limit`, 40 запросов с одного IP за 5 минут. На Vercel стоит `trust proxy`, иначе лимитер видит IP прокси, а не клиента. In-memory store на serverless — best-effort: счётчик сбрасывается при холодном старте. Для полноценной защиты нужен внешний store (Redis).

## Ограничения

- Нет аутентификации.
- Нет стриминга ответа.
- Лимит текста — 20 000 символов, без чанкинга.
- Нет кэширования.
- DeepSeek prepaid — при нулевом балансе вернётся ошибка.
- Vercel serverless — холодный старт, лимит времени функции.

## Что бы улучшил

- Стриминг ответа (SSE).
- Чанкинг для длинных транскриптов.
- Кэш и рейт-лимит.
- Тесты: unit на `analyzeMeeting`, e2e на `POST /api/analyze`.
- Нормализация `dueDate` в ISO.

## Переменные окружения

| Переменная          | Где             | Обязательна | По умолчанию               |
| ------------------- | --------------- | ----------- | -------------------------- |
| `DEEPSEEK_API_KEY`  | `apps/api/.env` | Да          | —                          |
| `DEEPSEEK_BASE_URL` | `apps/api/.env` | Нет         | `https://api.deepseek.com` |
| `DEEPSEEK_MODEL`    | `apps/api/.env` | Нет         | `deepseek-chat`            |
| `PORT`              | `apps/api/.env` | Нет         | `3001`                     |
| `VITE_API_URL`      | `apps/web/.env` | Нет         | `http://localhost:3001`    |
