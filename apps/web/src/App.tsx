import { Layers } from "lucide-react";

/**
 * Step 1 placeholder shell.
 * Full authentication, workspace navigation, and real-time Kanban UI will be built in subsequent steps.
 */
export function App() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
      <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Mini-Jira Workspace</h1>
            <p className="text-xs text-slate-400">Step 1: Architecture & Foundation Ready</p>
          </div>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Monorepo, Prisma PostgreSQL schema, Socket.io server, Axios refresh-token interceptor,
          and frontend workspace structure are initialized and ready for feature implementation.
        </p>
      </div>
    </main>
  );
}

export default App;
