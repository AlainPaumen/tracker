import { Compass } from 'lucide-react'

export default function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3 text-white">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">GeoPulse</p>
            <p className="text-lg font-semibold">Background Location Monitor</p>
          </div>
        </div>

        <a
          href="https://tanstack.com/start"
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
        >
          Built with TanStack Start ↗
        </a>
      </div>
    </header>
  )
}
