import { Activity, Database, HardDrive, Server } from 'lucide-react'
import { RAID_LEVELS } from '../data/raidData.js'

function Navbar({ activeId, onSelect, onChangeRaid }) {
  const handleSelect = (id) => {
    if (id === activeId) return
    if (onChangeRaid) onChangeRaid(id)
    else onSelect(id)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 ring-1 ring-indigo-400/30">
              <Server className="h-5 w-5 text-indigo-300" strokeWidth={1.8} />
              <span className="led-online absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white sm:text-lg">
                  RAID<span className="text-indigo-400">Lab</span>
                </span>
                <span className="hidden rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:inline">
                  Didattica
                </span>
              </div>
              <p className="text-[11px] text-slate-400 sm:text-xs">
                Visualizza, configura e simula un array RAID in tempo reale
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-400 sm:text-xs">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-indigo-400" />
              10 configurazioni
            </span>
            <span className="hidden h-4 w-px bg-slate-700 sm:block" />
            <span className="hidden items-center gap-1.5 sm:flex">
              <HardDrive className="h-3.5 w-3.5 text-teal-400" />
              Layout live
            </span>
            <span className="hidden h-4 w-px bg-slate-700 sm:block" />
            <span className="hidden items-center gap-1.5 sm:flex">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Chaos testing
            </span>
          </div>
        </div>

        <div
          className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-3"
          role="tablist"
          aria-label="Livelli RAID"
        >
          {RAID_LEVELS.map((level, index) => {
            const active = level.id === activeId
            return (
              <button
                key={level.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelect(level.id)}
                className={`group flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)]'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:bg-slate-800/80 hover:text-slate-100'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                    active ? 'bg-indigo-400 text-slate-950' : 'bg-slate-800 text-slate-500 group-hover:text-slate-300'
                  }`}
                >
                  {index + 1}
                </span>
                <span>{level.name}</span>
                <span className={`hidden text-[10px] font-normal lg:inline ${active ? 'text-indigo-200' : 'text-slate-600'}`}>
                  {level.subtitle}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </header>
  )
}

export default Navbar
