import { useState } from 'react';
import { analyzeMeeting } from './api/analyze';
import type { AnalyzeResult } from './api/types';

type Status = 'idle' | 'loading' | 'success' | 'error';

function App() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (text.trim().length === 0) {
      setValidationError('Введите текст встречи, чтобы получить резюме и задачи.');
      return;
    }

    setValidationError(null);
    setError(null);
    setStatus('loading');

    try {
      const data = await analyzeMeeting(text);
      setResult(data);
      setStatus('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось обработать текст встречи.');
      setStatus('error');
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Meeting Summarizer</h1>
          <p className="mt-2 text-slate-400">
            Вставьте расшифровку встречи — получите краткое резюме и список задач.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
          <label htmlFor="meeting-text" className="block text-sm font-medium text-slate-300">
            Текст встречи
          </label>
          <textarea
            id="meeting-text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (validationError) setValidationError(null);
            }}
            rows={8}
            placeholder="Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму."
            className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-700"
            disabled={status === 'loading'}
          />

          {validationError && (
            <p className="mt-2 text-sm text-red-400" role="alert">{validationError}</p>
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={status === 'loading'}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === 'loading' && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {status === 'loading' ? 'Обрабатываем…' : 'Проанализировать'}
            </button>
          </div>
        </section>

        {status === 'error' && error && (
          <section className="mt-6 rounded-2xl border border-red-900/60 bg-red-950/40 p-5" role="alert">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={handleAnalyze}
              className="mt-3 rounded-lg border border-red-800 bg-red-900/40 px-3 py-1.5 text-sm font-medium text-red-200 transition hover:bg-red-900/70"
            >
              Повторить запрос
            </button>
          </section>
        )}

        {status === 'success' && result && (
          <div className="mt-6 space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <h2 className="text-lg font-semibold text-white">Резюме встречи</h2>
              <p className="mt-2 whitespace-pre-line text-slate-300">{result.summary}</p>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg">
              <h2 className="text-lg font-semibold text-white">Задачи</h2>
              {result.tasks.length === 0 ? (
                <p className="mt-2 text-slate-400">На встрече не обсуждали задачи.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {result.tasks.map((task, i) => (
                    <li key={i} className="flex flex-wrap items-baseline gap-x-2 rounded-xl bg-slate-800/60 px-3 py-2">
                      {task.assignee && (
                        <span className="font-medium text-white">{task.assignee} —</span>
                      )}
                      <span className="text-slate-200">{task.title}</span>
                      {task.dueDate && (
                        <span className="text-sm text-slate-400">· срок: {task.dueDate}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
