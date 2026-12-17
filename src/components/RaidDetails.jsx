import {
  Activity,
  AlertTriangle,
  Check,
  Gauge,
  HardDrive,
  Info,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react'

const LEVEL_COLORS = {
  alta: 'text-emerald-300',
  media: 'text-amber-300',
  bassa: 'text-red-300',
}

function Badge({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-3">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accent}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
        <p className="truncate text-xs font-bold text-slate-100">{value}</p>
      </div>
    </div>
  )
}

function RaidDetails({ level, diskCount, capacityInfo }) {
  const tolerance = level.faultTolerance(diskCount)
  const efficiency = level.efficiencyValue(diskCount)

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{level.name}</h2>
              <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-[11px] font-bold text-indigo-200 ring-1 ring-indigo-400/30">
                {level.subtitle}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{level.tag}</p>
          </div>
          <div className="rounded-lg bg-slate-950/70 px-3 py-2 text-right">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Efficienza reale</p>
            <p className="text-xl font-black text-emerald-300">{efficiency}%</p>
          </div>
        </div>

        <p className="mt-4 max-w-4xl text-sm leading-7 text-slate-300">{level.description}</p>

        <div className="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          <Badge
            icon={HardDrive}
            label="Dischi minimi"
            value={`${level.minDisks} dischi`}
            accent="bg-slate-700/60 text-slate-200"
          />
          <Badge
            icon={ShieldCheck}
            label="Tolleranza guasti"
            value={level.faultLabel}
            accent="bg-emerald-500/15 text-emerald-300"
          />
          <Badge
            icon={Activity}
            label="Efficienza spazio"
            value={`${level.metrics.efficiency.value} · ${efficiency}% con ${diskCount}`}
            accent="bg-indigo-500/15 text-indigo-300"
          />
          <Badge
            icon={TrendingUp}
            label={level.metrics.read.label}
            value={level.metrics.read.value}
            accent="bg-sky-500/15 text-sky-300"
          />
          <Badge
            icon={Gauge}
            label={level.metrics.write.label}
            value={level.metrics.write.value}
            accent="bg-violet-500/15 text-violet-300"
          />
          <Badge
            icon={Info}
            label={level.metrics.cost.label}
            value={level.metrics.cost.value}
            accent="bg-amber-500/15 text-amber-300"
          />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Object.values(level.metrics).map((metric) => (
            <div key={metric.label} className="rounded-xl border border-slate-800 bg-slate-950/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {metric.label}
                </p>
                <span className={`text-xs font-bold ${LEVEL_COLORS[metric.level] || 'text-slate-200'}`}>
                  {metric.value}
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                {metric.detail || metric.evaluation}
              </p>
              {metric.formula && (
                <p className="mt-2 rounded-md bg-slate-800/70 px-2 py-1 font-mono text-[10px] text-indigo-200">
                  {metric.formula}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl shadow-black/20">
        <div className="border-b border-slate-800 px-5 py-4">
          <h3 className="text-sm font-bold text-white">Quando usarlo vs quando evitarlo</h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            La tabella comparativa ti aiuta a scegliere il livello giusto per il tuo scenario.
          </p>
        </div>
        <div className="grid md:grid-cols-2">
          <div className="border-b border-slate-800 p-5 md:border-b-0 md:border-r">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20">
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              </span>
              <h4 className="text-xs font-bold uppercase tracking-wide text-emerald-200">Quando usarlo</h4>
            </div>
            <ul className="space-y-2.5">
              {level.pros.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12px] leading-relaxed text-slate-300">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500/20">
                <X className="h-3.5 w-3.5 text-red-300" />
              </span>
              <h4 className="text-xs font-bold uppercase tracking-wide text-red-200">Quando evitarlo</h4>
            </div>
            <ul className="space-y-2.5">
              {level.cons.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12px] leading-relaxed text-slate-300">
                  <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-300" />
            <h3 className="text-sm font-bold text-amber-100">Cosa succede in caso di guasto?</h3>
          </div>
          <p className="mt-3 text-[12px] leading-7 text-amber-50/75">{level.failureExplanation}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-[10px]">
            <span className="rounded-full bg-slate-950/60 px-2.5 py-1 text-slate-300 ring-1 ring-slate-700">
              Guasti tollerati: <strong className="text-white">{tolerance}</strong>
            </span>
            <span className="rounded-full bg-slate-950/60 px-2.5 py-1 text-slate-300 ring-1 ring-slate-700">
              Spazio utile: <strong className="text-white">{capacityInfo.usable} TB</strong>
            </span>
            <span className="rounded-full bg-slate-950/60 px-2.5 py-1 text-slate-300 ring-1 ring-slate-700">
              Ridondanza: <strong className="text-white">{capacityInfo.redundancy} TB</strong>
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-indigo-300" />
            <h3 className="text-sm font-bold text-white">Formula della capacità</h3>
          </div>
          <p className="mt-3 font-mono text-sm text-indigo-200">{level.metrics.efficiency.formula}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            {level.metrics.efficiency.evaluation} Con {diskCount} dischi da{' '}
            {capacityInfo.minCapacity} TB (disco più piccolo), ottieni{' '}
            <strong className="text-slate-200">{capacityInfo.usable} TB</strong> di spazio dati e{' '}
            <strong className="text-slate-200">{capacityInfo.redundancy} TB</strong> di ridondanza.
          </p>
          {capacityInfo.wasted > 0 && (
            <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
              {capacityInfo.wasted} TB non allocati a causa di dischi di dimensioni diverse.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default RaidDetails
