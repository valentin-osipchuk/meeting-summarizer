import { useEffect, useRef, useState } from "react";
import { analyzeMeeting } from "./api/analyze";
import type { AnalyzeResult } from "./api/types";

type Status = "idle" | "loading" | "success" | "error";

const MAX_TEXT_LENGTH = 20_000;
const MAX_FILE_SIZE = 1_000_000;

function toMarkdown(result: AnalyzeResult): string {
  const tasks =
    result.tasks.length === 0
      ? "На встрече не обсуждали задачи."
      : result.tasks
          .map((t) => {
            const who = t.assignee ? `${t.assignee} — ` : "";
            const due = t.dueDate ? ` (срок: ${t.dueDate})` : "";
            return `- ${who}${t.title}${due}`;
          })
          .join("\n");

  return `## Резюме встречи\n\n${result.summary}\n\n## Задачи\n\n${tasks}`;
}

function App() {
  const [started, setStarted] = useState(false);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("meeting-text");
    if (saved) setText(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem("meeting-text", text);
  }, [text]);

  async function handleAnalyze() {
    const trimmed = text.trim();

    if (trimmed.length === 0) {
      setValidationError(
        "Введите текст встречи, чтобы получить резюме и задачи.",
      );
      return;
    }

    if (trimmed.length > MAX_TEXT_LENGTH) {
      setValidationError(
        `Текст слишком длинный (максимум ${MAX_TEXT_LENGTH} символов).`,
      );
      return;
    }

    setValidationError(null);
    setError(null);
    setStatus("loading");

    try {
      const data = await analyzeMeeting(trimmed);
      setResult(data);
      setStatus("success");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Не удалось обработать текст встречи.",
      );
      setStatus("error");
    }
  }

  function handleClear() {
    setText("");
    setFileName(null);
    setResult(null);
    setError(null);
    setValidationError(null);
    setStatus("idle");
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setValidationError("Файл слишком большой (максимум 1 МБ).");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setText(content.slice(0, MAX_TEXT_LENGTH));
      setFileName(file.name);
      setValidationError(null);
    };
    reader.onerror = () => {
      setValidationError("Не удалось прочитать файл.");
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  async function handleCopy() {
    if (!result) return;
    await navigator.clipboard.writeText(toMarkdown(result));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Фон */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute -top-32 left-1/4 h-96 w-96">
          <div className="h-full w-full rounded-full bg-indigo-600/30 blur-3xl" />
        </div>
        <div className="absolute top-1/3 right-1/4 h-80 w-80">
          <div className="h-full w-full rounded-full bg-fuchsia-600/25 blur-3xl" />
        </div>
        <div className="absolute bottom-0 left-1/3 h-72 w-72">
          <div className="h-full w-full rounded-full bg-sky-600/25 blur-3xl" />
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {!started ? (
          <section className="relative mt-24 flex flex-col items-center text-center">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 shadow-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8 text-indigo-400"
              >
                <path d="M8 2v4" />
                <path d="M16 2v4" />
                <rect width="18" height="18" x="3" y="4" rx="2" />
                <path d="M3 10h18" />
                <path d="M8 14h.01" />
                <path d="M12 14h.01" />
                <path d="M16 14h.01" />
                <path d="M8 18h.01" />
                <path d="M12 18h.01" />
              </svg>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Meeting Summarizer
            </h1>
            <p className="mt-4 max-w-lg text-base text-slate-400 sm:text-lg">
              Ваш умный помощник для встреч: вставьте текст — получите резюме и
              список задач.
            </p>

            <button
              type="button"
              onClick={() => setStarted(true)}
              className="group mt-10 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-medium text-white shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-500 hover:shadow-indigo-900/60"
            >
              Начать
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </section>
        ) : (
          <div className="animate-fade-in">
            <header className="mb-8">
              <h1 className="text-3xl font-semibold tracking-tight text-white">
                Meeting Summarizer
              </h1>
              <p className="mt-2 text-slate-400">
                Вставьте расшифровку встречи — получите краткое резюме и список
                задач.
              </p>
            </header>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <textarea
                id="meeting-text"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                rows={8}
                maxLength={MAX_TEXT_LENGTH}
                placeholder="Текст встречи: договорённости, задачи, ответственные и сроки…"
                className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-700"
                disabled={status === "loading"}
              />

              <div className="mt-1 flex justify-end text-xs text-slate-500">
                {text.length} / {MAX_TEXT_LENGTH}
              </div>

              {validationError && (
                <p className="mt-2 text-sm text-red-400" role="alert">
                  {validationError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={status === "loading"}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {status === "loading" && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {status === "loading" ? "Обрабатываем…" : "Проанализировать"}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={status === "loading" || text.length === 0}
                  className="cursor-pointer text-sm text-slate-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Очистить
                </button>

                <div className="ml-auto flex items-center gap-3">
                  {fileName && (
                    <span
                      className="max-w-[180px] truncate text-xs text-slate-500"
                      title={fileName}
                    >
                      {fileName}
                    </span>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.text"
                    onChange={handleFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer text-sm text-slate-400 transition hover:text-white"
                  >
                    Загрузить файл
                  </button>
                </div>
              </div>
            </section>

            {status === "error" && error && (
              <section
                className="mt-6 rounded-2xl border border-red-900/60 bg-red-950/40 p-5"
                role="alert"
              >
                <p className="text-sm text-red-300">{error}</p>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="mt-3 cursor-pointer rounded-lg border border-red-800 bg-red-900/40 px-3 py-1.5 text-sm font-medium text-red-200 transition hover:bg-red-900/70"
                >
                  Повторить запрос
                </button>
              </section>
            )}

            {status === "success" && result && (
              <div className="mt-6 space-y-6">
                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-white">
                      Резюме встречи
                    </h2>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="cursor-pointer text-sm text-slate-400 transition hover:text-white"
                    >
                      {copied ? "Скопировано ✓" : "Скопировать"}
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-slate-300">
                    {result.summary}
                  </p>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
                  <h2 className="text-lg font-semibold text-white">Задачи</h2>
                  {result.tasks.length === 0 ? (
                    <p className="mt-2 text-slate-400">
                      На встрече не обсуждали задачи.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {result.tasks.map((task, i) => (
                        <li
                          key={i}
                          className="flex flex-wrap items-baseline gap-x-2 rounded-xl bg-slate-800/60 px-3 py-2"
                        >
                          {task.assignee && (
                            <span className="font-medium text-white">
                              {task.assignee} —
                            </span>
                          )}
                          <span className="text-slate-200">{task.title}</span>
                          {task.dueDate && (
                            <span className="text-sm text-slate-400">
                              · срок: {task.dueDate}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
