import { HardDrive, Minus, Plus, SlidersHorizontal } from 'lucide-react'
import { BLOCK_COLORS, CAPACITY_OPTIONS } from '../data/raidData.js'

const MAX_EXTRA_DISKS = 10

function CapacityBar({ info }) {
  const total = info.total || 1
  const parts = [
    { key: 'usable', label: 'Dati utilizzabili', value: info.usable, className: 'bg-emerald-400' },
    { key: 'redundancy', label: 'Ridondanza', value: info.redundancy, className: 'bg-amber-400' },
    { key: 'wasted', label: 'Spazio non allocato', value: info.wasted, className: 'bg-slate-600' },
  ]

  return (
    <div className="space-y-2">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800 ring-1 ring-slate-700/60">
        {parts.map((part) => {
          const percent = (part.value / total) * 100
          if (percent <= 0) return null
          return (
            <div
              key={part.key}
              className={`${part.className} transition-all duration-500`}
              style={{ width: `${percent}%` }}
              title={`${part.label}: ${part.value} TB`}
            />
          )
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
        {parts.map((part) => (
          <span key={part.key} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${part.className}`} />
            {part.label}
            <strong className="font-semibold text-slate-200">{part.value} TB</strong>
          </span>
        ))}
      </div>
    </div>
  )
}

function ControlBar({
  level,
  diskCount,
  capacities,
  mixed,
  uniformCapacity,
  capacityInfo,
  onDiskCountChange,
  onUniformChange,
  onMixedChange,
  onCapacityChange,
  onReset,
}) {
  const maxDisks = level.minDisks + MAX_EXTRA_DISKS * level.stepDisks
  const canDecrease = diskCount - level.stepDisks >= level.minDisks
  const canIncrease = diskCount + level.stepDisks <= maxDisks

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-xl shadow-black/20 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 ring-1 ring-indigo-400/25">
            <SlidersHorizontal className="h-4 w-4 text-indigo-300" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">Configura l'array</h2>
            <p className="text-[11px] text-slate-500">
              Modifica dischi e capacità: il layout si aggiorna subito
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-700 hover:text-white"
        >
          Ripristina configurazione
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Numero di dischi
              </label>
              <span className="text-[11px] text-slate-500">
                minimo {level.minDisks} · passo {level.stepDisks}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onDiskCountChange(-level.stepDisks)}
                disabled={!canDecrease}
                aria-label="Rimuovi dischi"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:border-indigo-400 hover:text-white disabled:opacity-30 disabled:hover:border-slate-700"
              >
                <Minus className="h-4 w-4" />
              </button>
              <div className="flex min-w-16 flex-col items-center">
                <span className="text-2xl font-black leading-none text-white">{diskCount}</span>
                <span className="text-[10px] uppercase tracking-wider text-slate-500">dischi</span>
              </div>
              <button
                type="button"
                onClick={() => onDiskCountChange(level.stepDisks)}
                disabled={!canIncrease}
                aria-label="Aggiungi dischi"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:border-indigo-400 hover:text-white disabled:opacity-30 disabled:hover:border-slate-700"
              >
                <Plus className="h-4 w-4" />
              </button>
              <div className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-500">
                <HardDrive className="h-3.5 w-3.5" />
                {diskCount} slot fisici
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <label htmlFor="uniform-capacity" className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Capacità per disco
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-slate-300">
                <input
                  type="checkbox"
                  checked={mixed}
                  onChange={(event) => onMixedChange(event.target.checked)}
                  className="h-3.5 w-3.5 accent-indigo-500"
                />
                Dischi misti
              </label>
            </div>
            <select
              id="uniform-capacity"
              value={uniformCapacity}
              onChange={(event) => onUniformChange(Number(event.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition-colors focus:border-indigo-400"
            >
              {CAPACITY_OPTIONS.map((capacity) => (
                <option key={capacity} value={capacity}>
                  {capacity} TB
                </option>
              ))}
            </select>
            {mixed && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {capacities.map((capacity, index) => (
                  <label key={index} className="flex items-center gap-2 rounded-lg bg-slate-900/80 px-2 py-1.5 text-[11px] text-slate-400">
                    D{index}
                    <select
                      value={capacity}
                      onChange={(event) => onCapacityChange(index, Number(event.target.value))}
                      aria-label={`Capacità disco ${index}`}
                      className="ml-auto rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-200 outline-none focus:border-indigo-400"
                    >
                      {CAPACITY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option} TB
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
            {mixed && (
              <p className="mt-2 text-[11px] leading-relaxed text-amber-300/80">
                Con dischi di dimensioni diverse il controller usa la capacità del disco più piccolo
                come riferimento: la differenza diventa spazio non allocato.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Capacità visiva
              </label>
              <span className="text-xs font-bold text-white">
                {capacityInfo.usable} TB <span className="font-normal text-slate-500">utili su {capacityInfo.total} TB</span>
              </span>
            </div>
            <CapacityBar info={capacityInfo} />
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {level.metrics.efficiency.formula} · {level.metrics.efficiency.evaluation}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Legenda dei blocchi
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(BLOCK_COLORS).map(([key, color]) => (
                <div key={key} className="flex items-center gap-2 text-[11px] text-slate-300">
                  <span className={`h-3 w-3 shrink-0 rounded ${color.dot}`} />
                  {color.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ControlBar
