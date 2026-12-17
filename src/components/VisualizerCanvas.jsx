import { useMemo } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseZap,
  HardDrive,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { BLOCK_COLORS } from '../data/raidData.js'
import { annotateRecovery, HEALTH_LABELS } from '../utils/raidEngine.js'

const STATUS_STYLES = {
  HEALTHY: {
    wrapper: 'border-emerald-500/30 bg-emerald-500/10',
    icon: 'text-emerald-400',
    title: 'text-emerald-200',
    text: 'text-emerald-100/80',
    Icon: CheckCircle2,
  },
  DEGRADED: {
    wrapper: 'border-amber-500/30 bg-amber-500/10',
    icon: 'text-amber-400',
    title: 'text-amber-200',
    text: 'text-amber-100/80',
    Icon: AlertTriangle,
  },
  CRITICAL_FAILURE: {
    wrapper: 'border-red-500/40 bg-red-500/10',
    icon: 'text-red-400',
    title: 'text-red-300',
    text: 'text-red-100/85',
    Icon: ShieldAlert,
  },
}

function groupLabel(levelId, group) {
  if (levelId === 'raid10') return `Coppia ${group + 1}`
  if (levelId === 'raid01') return group === 0 ? 'Copia A' : 'Copia B'
  if (levelId === 'raid50') return `Gruppo ${group + 1}`
  return null
}

function Slot({ slot, levelId, animation, failed }) {
  const colors = BLOCK_COLORS[slot.type] || BLOCK_COLORS.data
  const receivingData =
    animation?.type === 'write' && animation.step === 1 && slot.type === 'data'
  const writingParity =
    animation?.type === 'write' &&
    animation.step === 2 &&
    (slot.type === 'parity' || slot.type === 'parityQ')
  const rebuilding = animation?.type === 'rebuild' && slot.recovery?.needed

  const animationClass = receivingData
    ? 'block-arrive'
    : writingParity
      ? 'parity-calc'
      : rebuilding
        ? 'rebuild-sweep'
        : ''

  return (
    <div className="space-y-1">
      <div
        className={`relative flex items-center justify-between gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ring-1 ${colors.block} ${animationClass} ${
          failed && !slot.recovery?.recoverable ? 'opacity-45 grayscale' : ''
        }`}
      >
        <span className="truncate">{slot.label}</span>
        <span className="shrink-0 text-[9px] font-medium uppercase tracking-wide opacity-60">
          {slot.type === 'mirror'
            ? 'mirror'
            : slot.type === 'parity'
              ? 'parità'
              : slot.type === 'parityQ'
                ? 'parità Q'
                : 'dato'}
        </span>
      </div>
      {failed && slot.recovery?.needed && (
        <p
          className={`flex items-start gap-1 text-[9px] leading-tight ${
            slot.recovery.recoverable ? 'text-teal-300' : 'text-red-300'
          }`}
        >
          {slot.recovery.recoverable ? (
            <RotateCcw className="mt-px h-2.5 w-2.5 shrink-0" />
          ) : (
            <XCircle className="mt-px h-2.5 w-2.5 shrink-0" />
          )}
          <span>{slot.recovery.source}</span>
        </p>
      )}
      {['raid10', 'raid01', 'raid50'].includes(levelId) && (
        <p className="text-[9px] text-slate-600">{groupLabel(levelId, slot.group)}</p>
      )}
    </div>
  )
}

function DiskCard({ disk, capacity, levelId, animation, onToggle }) {
  const failed = disk.status === 'failed'
  const recoverySources = [
    ...new Set(
      disk.slots
        .filter((slot) => slot.recovery?.needed && slot.recovery.recoverable)
        .map((slot) => slot.recovery.source),
    ),
  ]

  return (
    <article
      className={`relative flex w-[178px] shrink-0 flex-col overflow-hidden rounded-xl border transition-all duration-300 ${
        failed
          ? 'critical-flash border-red-500/50 bg-red-950/25'
          : 'border-slate-700/70 bg-slate-900/70 hover:border-slate-500'
      }`}
    >
      {animation?.type === 'rebuild' && animation.diskIndex === disk.index && (
        <span className="scan-line pointer-events-none absolute inset-x-0 top-0 z-20 h-6 bg-gradient-to-b from-teal-400/25 to-transparent" />
      )}

      <div className="flex items-center justify-between border-b border-slate-700/60 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`${failed ? 'led-failed bg-red-500' : 'led-online bg-emerald-400'} h-2 w-2 shrink-0 rounded-full`}
          />
          <div>
            <p className={`text-xs font-bold ${failed ? 'text-red-200' : 'text-slate-100'}`}>
              Disco {disk.index}
            </p>
            <p className="text-[10px] text-slate-500">{capacity} TB</p>
          </div>
        </div>
        <HardDrive className={`h-4 w-4 ${failed ? 'text-red-400' : 'text-slate-500'}`} />
      </div>

      <div className="flex items-center justify-between px-3 py-1.5">
        <span className={`text-[10px] font-semibold ${failed ? 'text-red-300' : 'text-emerald-300'}`}>
          {failed ? '● GUASTO' : '● ONLINE'}
        </span>
        {failed && <AlertTriangle className="h-3.5 w-3.5 text-red-400" />}
      </div>

      <div className="min-h-48 flex-1 space-y-2 px-3 pb-3">
        {disk.slots.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-700 text-center text-[10px] text-slate-600">
            Nessun blocco assegnato
          </div>
        ) : (
          disk.slots.map((slot) => (
            <Slot key={slot.id} slot={slot} levelId={levelId} animation={animation} failed={failed} />
          ))
        )}
      </div>

      {failed && recoverySources.length > 0 && (
        <div className="mx-3 mb-2 rounded-lg bg-teal-500/10 px-2 py-1.5 text-[9px] leading-snug text-teal-200 ring-1 ring-teal-400/20">
          Il controller legge da: {recoverySources.join(' · ')}
        </div>
      )}

      <button
        type="button"
        onClick={() => onToggle(disk.index)}
        disabled={animation?.active}
        className={`w-full border-t px-3 py-2 text-[10px] font-bold uppercase tracking-wide transition-colors disabled:opacity-40 ${
          failed
            ? 'border-red-500/30 bg-red-500/10 text-red-200 hover:bg-red-500/20'
            : 'border-slate-700/60 bg-slate-800/50 text-slate-400 hover:bg-slate-700 hover:text-white'
        }`}
      >
        {failed ? 'Ripristina' : 'Simula guasto'}
      </button>
    </article>
  )
}

function VisualizerCanvas({
  level,
  layout,
  statuses,
  capacities,
  health,
  animation,
  onToggleDisk,
  onWrite,
  onRebuild,
}) {
  const annotated = useMemo(
    () => annotateRecovery(layout, level.id, statuses),
    [layout, level.id, statuses],
  )
  const style = STATUS_STYLES[health.status]
  const { Icon } = style
  const firstFailed = health.failed[0]
  const canRebuild = health.status === 'DEGRADED' && !animation?.active

  const bannerText =
    health.status === 'HEALTHY'
      ? 'Tutti i dischi rispondono. I blocchi sono distribuiti secondo il layout selezionato.'
      : health.status === 'DEGRADED'
        ? `${health.reason} Il controller ricostruisce al volo i blocchi mancanti senza interrompere le operazioni.`
        : `${health.reason} ${level.failureExplanation}`

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl shadow-black/20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-4 sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <DatabaseZap className="h-4 w-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white sm:text-base">Visualizzatore dell'array</h2>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {layout.meta.stripes} stripe · {layout.meta.dataPerStripe} blocchi dati per stripe ·{' '}
            {layout.disks.length} dischi fisici
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {animation?.active && (
            <span className="rounded-full bg-indigo-500/15 px-3 py-1.5 text-[11px] font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
              {animation.type === 'write'
                ? animation.step === 1
                  ? '1/2 · Arrivo dei dati…'
                  : '2/2 · Calcolo parità…'
                : `Rebuild in corso · Disco ${animation.diskIndex}…`}
            </span>
          )}
          <button
            type="button"
            onClick={onWrite}
            disabled={animation?.active}
            className="flex items-center gap-2 rounded-lg bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-950/50 transition-all hover:bg-indigo-400 disabled:opacity-40"
          >
            <DatabaseZap className="h-3.5 w-3.5" />
            Scrivi Nuovi Dati
          </button>
          {canRebuild && (
            <button
              type="button"
              onClick={() => onRebuild(firstFailed)}
              className="flex items-center gap-2 rounded-lg bg-teal-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-teal-950/50 transition-all hover:bg-teal-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Avvia Rebuild
            </button>
          )}
        </div>
      </div>

      <div className="px-4 pt-4 sm:px-5">
        <div
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${style.wrapper} ${
            health.status === 'CRITICAL_FAILURE' ? 'critical-flash' : ''
          }`}
        >
          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.icon}`} />
          <div>
            <p className={`text-xs font-black tracking-wide ${style.title}`}>
              {HEALTH_LABELS[health.status]}
            </p>
            <p className={`mt-1 text-[11px] leading-relaxed ${style.text}`}>{bannerText}</p>
          </div>
          <span className={`ml-auto hidden shrink-0 text-[10px] font-semibold sm:block ${style.title}`}>
            {health.failed.length}/{statuses.length} guasti
          </span>
        </div>
      </div>

      <div className="scrollbar-thin overflow-x-auto px-4 py-5 sm:px-5">
        <div className="flex min-w-max gap-3">
          {annotated.disks.map((disk, index) => (
            <DiskCard
              key={`${level.id}-${disk.index}`}
              disk={{ ...disk, status: statuses[index] }}
              capacity={capacities[index]}
              levelId={level.id}
              animation={animation}
              onToggle={onToggleDisk}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800 px-4 py-3 text-[10px] text-slate-500 sm:px-5">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> LED verde = disco operativo
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-500" /> LED rosso = disco guasto
        </span>
        <span className="flex items-center gap-1.5">
          <RotateCcw className="h-3 w-3 text-teal-400" /> badge = ricostruzione in corso
        </span>
      </div>
    </section>
  )
}

export default VisualizerCanvas
