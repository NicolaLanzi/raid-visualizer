import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Layers3, Sparkles } from 'lucide-react'
import Navbar from './components/Navbar.jsx'
import ControlBar from './components/ControlBar.jsx'
import VisualizerCanvas from './components/VisualizerCanvas.jsx'
import RaidDetails from './components/RaidDetails.jsx'
import { MIXED_PATTERN, RAID_BY_ID } from './data/raidData.js'
import {
  buildLayout,
  calculateCapacity,
  evaluateHealth,
  getDataDiskCount,
} from './utils/raidEngine.js'

const DEFAULT_LEVEL = 'raid5'
const MAX_EXTRA_DISKS = 10

function makeCapacities(count, uniform, mixed) {
  return Array.from({ length: count }, (_, index) =>
    mixed ? MIXED_PATTERN[index % MIXED_PATTERN.length] : uniform,
  )
}

function App() {
  const [activeId, setActiveId] = useState(DEFAULT_LEVEL)
  const [diskCount, setDiskCount] = useState(RAID_BY_ID[DEFAULT_LEVEL].minDisks)
  const [uniformCapacity, setUniformCapacity] = useState(4)
  const [mixed, setMixed] = useState(false)
  const [capacities, setCapacities] = useState(() =>
    makeCapacities(RAID_BY_ID[DEFAULT_LEVEL].minDisks, 4, false),
  )
  const [statuses, setStatuses] = useState(() =>
    Array(RAID_BY_ID[DEFAULT_LEVEL].minDisks).fill('online'),
  )
  const [blockRound, setBlockRound] = useState(0)
  const [animation, setAnimation] = useState(null)
  const timersRef = useRef([])

  const level = RAID_BY_ID[activeId]
  const dataPerStripe = getDataDiskCount(level.id, diskCount)
  const blockCount = Math.max(4, dataPerStripe * 2)

  const blocks = useMemo(
    () =>
      Array.from(
        { length: blockCount },
        (_, index) => `D${((blockRound * blockCount + index) % 999) + 1}`,
      ),
    [blockCount, blockRound],
  )

  const layout = useMemo(
    () => buildLayout(level.id, diskCount, blocks),
    [level.id, diskCount, blocks],
  )
  const capacityInfo = useMemo(
    () => calculateCapacity(level.id, capacities),
    [level.id, capacities],
  )
  const health = useMemo(() => evaluateHealth(level.id, statuses), [level.id, statuses])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer))
    timersRef.current = []
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  // Mantiene coerenti gli array di stato quando cambia il numero di dischi.
  useEffect(() => {
    setStatuses((previous) =>
      previous.length === diskCount
        ? previous
        : Array.from({ length: diskCount }, (_, index) => previous[index] ?? 'online'),
    )
    setCapacities((previous) =>
      previous.length === diskCount
        ? previous
        : makeCapacities(diskCount, uniformCapacity, mixed),
    )
  }, [diskCount, uniformCapacity, mixed])

  const schedule = useCallback((callback, delay) => {
    timersRef.current.push(setTimeout(callback, delay))
  }, [])

  const handleRaidChange = useCallback(
    (id) => {
      clearTimers()
      const next = RAID_BY_ID[id]
      setAnimation(null)
      setActiveId(id)
      setDiskCount(next.minDisks)
      setStatuses(Array(next.minDisks).fill('online'))
      setCapacities(makeCapacities(next.minDisks, uniformCapacity, mixed))
      setBlockRound(0)
    },
    [clearTimers, mixed, uniformCapacity],
  )

  const handleDiskCountChange = useCallback(
    (delta) => {
      const max = level.minDisks + MAX_EXTRA_DISKS * level.stepDisks
      const next = Math.max(level.minDisks, Math.min(max, diskCount + delta))
      if (next === diskCount) return
      clearTimers()
      setAnimation(null)
      setDiskCount(next)
      setStatuses((previous) =>
        Array.from({ length: next }, (_, index) => previous[index] ?? 'online'),
      )
      setCapacities((previous) =>
        Array.from(
          { length: next },
          (_, index) => previous[index] ?? MIXED_PATTERN[index % MIXED_PATTERN.length],
        ),
      )
    },
    [clearTimers, diskCount, level],
  )

  const handleUniformChange = useCallback(
    (value) => {
      setUniformCapacity(value)
      setCapacities(Array(diskCount).fill(value))
    },
    [diskCount],
  )

  const handleMixedChange = useCallback(
    (checked) => {
      setMixed(checked)
      setCapacities(makeCapacities(diskCount, uniformCapacity, checked))
    },
    [diskCount, uniformCapacity],
  )

  const handleCapacityChange = useCallback((index, value) => {
    setCapacities((previous) => previous.map((item, i) => (i === index ? value : item)))
  }, [])

  const handleReset = useCallback(() => {
    clearTimers()
    setAnimation(null)
    setDiskCount(level.minDisks)
    setStatuses(Array(level.minDisks).fill('online'))
    setCapacities(makeCapacities(level.minDisks, uniformCapacity, mixed))
    setBlockRound(0)
  }, [clearTimers, level, mixed, uniformCapacity])

  const handleToggleDisk = useCallback(
    (index) => {
      if (animation?.active) return
      setStatuses((previous) =>
        previous.map((status, i) => (i === index ? (status === 'online' ? 'failed' : 'online') : status)),
      )
    },
    [animation],
  )

  const handleWrite = useCallback(() => {
    if (animation?.active) return
    clearTimers()
    setAnimation({ type: 'write', step: 1, active: true })
    schedule(() => setAnimation({ type: 'write', step: 2, active: true }), 750)
    schedule(() => {
      setBlockRound((round) => round + 1)
      setAnimation(null)
      timersRef.current = []
    }, 1650)
  }, [animation, clearTimers, schedule])

  const handleRebuild = useCallback(
    (diskIndex) => {
      if (diskIndex === undefined || animation?.active) return
      clearTimers()
      setAnimation({ type: 'rebuild', step: 1, active: true, diskIndex })
      schedule(
        () => setAnimation({ type: 'rebuild', step: 2, active: true, diskIndex }),
        900,
      )
      schedule(() => {
        setStatuses((previous) => previous.map((status, i) => (i === diskIndex ? 'online' : status)))
        setAnimation(null)
        timersRef.current = []
      }, 2000)
    },
    [animation, clearTimers, schedule],
  )

  return (
    <div className="min-h-screen text-slate-200">
      <Navbar activeId={activeId} onChangeRaid={handleRaidChange} />

      <main className="mx-auto max-w-[1500px] space-y-5 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <section className="fade-up flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Guida interattiva ai livelli RAID
            </div>
            <h1 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              Capisci i RAID <span className="text-indigo-400">guardandoli funzionare.</span>
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-400 sm:text-sm">
              Scegli un livello, cambia il numero di dischi, rompili e osserva come il controller
              distribuisce i dati, calcola la parità e ricostruisce l'array. Tutto in italiano,
              tutto sotto controllo.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-[11px] text-slate-400">
            <Layers3 className="h-4 w-4 text-teal-400" />
            <span>
              Livello attivo: <strong className="text-white">{level.name}</strong> · {level.subtitle}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-600" />
          </div>
        </section>

        <ControlBar
          level={level}
          diskCount={diskCount}
          capacities={capacities}
          mixed={mixed}
          uniformCapacity={uniformCapacity}
          capacityInfo={capacityInfo}
          onDiskCountChange={handleDiskCountChange}
          onUniformChange={handleUniformChange}
          onMixedChange={handleMixedChange}
          onCapacityChange={handleCapacityChange}
          onReset={handleReset}
        />

        <VisualizerCanvas
          level={level}
          layout={layout}
          statuses={statuses}
          capacities={capacities}
          health={health}
          animation={animation}
          onToggleDisk={handleToggleDisk}
          onWrite={handleWrite}
          onRebuild={handleRebuild}
        />

        <RaidDetails
          level={level}
          diskCount={diskCount}
          capacityInfo={capacityInfo}
        />
      </main>

      <footer className="border-t border-slate-800/70 py-6 text-center text-[11px] text-slate-600">
        RAID Lab · progetto didattico — dati, parità e tolleranza ai guasti spiegati in modo visuale.
      </footer>
    </div>
  )
}

export default App
