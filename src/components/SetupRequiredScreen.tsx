import React from 'react';
import { Database, Terminal } from 'lucide-react';

export const SetupRequiredScreen: React.FC = () => {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-950">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Supabase Configuration Required
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Connect your centralized PostgreSQL database to start recording entries.
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              1. Run the SQL Migration:
            </span>{' '}
            Open your Supabase SQL Editor and execute{' '}
            <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs dark:bg-slate-700">
              supabase/migrations/001_initial_schema.sql
            </code>
            .
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              2. Set Environment Variables:
            </span>{' '}
            Copy{' '}
            <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs dark:bg-slate-700">
              .env.example
            </code>{' '}
            to{' '}
            <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs dark:bg-slate-700">
              .env
            </code>{' '}
            and fill in <code className="text-xs font-medium">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-xs font-medium">VITE_SUPABASE_ANON_KEY</code>.
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              3. Restart the App:
            </span>{' '}
            <span className="inline-flex items-center gap-1">
              <Terminal className="h-3.5 w-3.5" />
              Rebuild or restart the dev server so Vite picks up the new keys.
            </span>
          </li>
        </ol>
      </div>
    </div>
  );
};
