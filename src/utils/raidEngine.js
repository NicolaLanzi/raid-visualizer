/**
 * Motore logico del visualizzatore RAID.
 *
 * Tutto è implementato con JavaScript puro e funzioni deterministiche:
 *  - buildLayout: distribuzione dei blocchi sui dischi fisici
 *  - calculateCapacity: calcolo capacità con dischi anche di dimensioni miste
 *  - evaluateHealth / annotateRecovery: motore di stato (health engine)
 */

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100

/** Restituisce i gruppi logici di dischi per i livelli nidificati. */
export function getDiskGroups(levelId, diskCount) {
  if (levelId === 'raid10') {
    const groups = []
    for (let i = 0; i + 1 < diskCount; i += 2) groups.push([i, i + 1])
    return groups
  }
  if (levelId === 'raid01') {
    const half = Math.floor(diskCount / 2)
    return [
      Array.from({ length: half }, (_, i) => i),
      Array.from({ length: half }, (_, i) => i + half),
    ]
  }
  if (levelId === 'raid50') {
    const groupCount = Math.max(2, Math.floor(diskCount / 3))
    const groups = Array.from({ length: groupCount }, () => [])
    for (let i = 0; i < diskCount; i += 1) {
      groups[i % groupCount].push(i)
    }
    return groups
  }
  return [Array.from({ length: diskCount }, (_, i) => i)]
}

/** Numero di dischi che ospitano dati (gli altri sono parità o mirror). */
export function getDataDiskCount(levelId, diskCount) {
  switch (levelId) {
    case 'raid0':
    case 'jbod':
      return diskCount
    case 'raid1':
      return 1
    case 'raid3':
    case 'raid4':
    case 'raid5':
      return Math.max(1, diskCount - 1)
    case 'raid6':
      return Math.max(2, diskCount - 2)
    case 'raid10':
    case 'raid01':
      return Math.floor(diskCount / 2)
    case 'raid50': {
      const groups = getDiskGroups('raid50', diskCount)
      return groups.reduce((total, group) => total + Math.max(1, group.length - 1), 0)
    }
    default:
      return diskCount
  }
}

/**
 * Costruisce la matrice esatta dei blocchi.
 * @param {string} levelId identificativo del livello
 * @param {number} diskCount numero di dischi fisici
 * @param {string[]} blockLabels etichette dei blocchi dati (D1, D2, ...)
 */
export function buildLayout(levelId, diskCount, blockLabels = []) {
  const disks = Array.from({ length: diskCount }, (_, index) => ({
    index,
    slots: [],
  }))
  const groups = getDiskGroups(levelId, diskCount)
  const dataPerStripe = getDataDiskCount(levelId, diskCount)
  const stripes = Math.max(1, Math.ceil(blockLabels.length / Math.max(1, dataPerStripe)))

  const add = (diskIndex, slot) => {
    if (!disks[diskIndex]) return
    disks[diskIndex].slots.push({
      ...slot,
      diskIndex,
      id: `${levelId}-${diskIndex}-${slot.stripe}-${slot.label}-${slot.blockId}`,
    })
  }

  const dataSlot = (label, stripe, group, blockId, sourceDisk = null) => ({
    type: 'data',
    label,
    blockId,
    stripe,
    group,
    sourceDisk,
  })

  if (levelId === 'jbod') {
    const perDisk = Math.max(1, Math.ceil(blockLabels.length / diskCount))
    blockLabels.forEach((label, index) => {
      const diskIndex = Math.floor(index / perDisk)
      add(diskIndex, dataSlot(label, index % perDisk, diskIndex, label))
    })
  } else if (levelId === 'raid1') {
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      const label = blockLabels[stripe]
      if (!label) continue
      add(0, dataSlot(label, stripe, 0, label))
      for (let disk = 1; disk < diskCount; disk += 1) {
        add(disk, {
          id: `${levelId}-${stripe}-mirror-${disk}`,
          type: 'mirror',
          label: `${label}'`,
          blockId: label,
          stripe,
          group: 0,
          sourceDisk: 0,
        })
      }
    }
  } else if (levelId === 'raid3' || levelId === 'raid4') {
    const parityDisk = diskCount - 1
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      for (let disk = 0; disk < parityDisk; disk += 1) {
        const label = blockLabels[stripe * (diskCount - 1) + disk]
        if (label) add(disk, dataSlot(label, stripe, 0, label))
      }
      add(parityDisk, {
        id: `${levelId}-${stripe}-parity`,
        type: 'parity',
        label: `P${stripe + 1}`,
        blockId: `P${stripe + 1}`,
        stripe,
        group: 0,
        sourceDisk: null,
      })
    }
  } else if (levelId === 'raid5') {
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      const parityDisk = (diskCount - 1 - stripe) % diskCount
      let blockIndex = stripe * (diskCount - 1)
      for (let disk = 0; disk < diskCount; disk += 1) {
        if (disk === parityDisk) {
          add(disk, {
            id: `raid5-${stripe}-parity`,
            type: 'parity',
            label: `P${stripe + 1}`,
            blockId: `P${stripe + 1}`,
            stripe,
            group: 0,
            sourceDisk: null,
          })
        } else {
          const label = blockLabels[blockIndex]
          blockIndex += 1
          if (label) add(disk, dataSlot(label, stripe, 0, label))
        }
      }
    }
  } else if (levelId === 'raid6') {
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      const pDisk = (diskCount - 1 - stripe) % diskCount
      const qDisk = (diskCount - 2 - stripe) % diskCount
      let blockIndex = stripe * (diskCount - 2)
      for (let disk = 0; disk < diskCount; disk += 1) {
        if (disk === pDisk) {
          add(disk, {
            id: `raid6-${stripe}-p`,
            type: 'parity',
            label: `P${stripe + 1}`,
            blockId: `P${stripe + 1}`,
            stripe,
            group: 0,
            sourceDisk: null,
          })
        } else if (disk === qDisk) {
          add(disk, {
            id: `raid6-${stripe}-q`,
            type: 'parityQ',
            label: `Q${stripe + 1}`,
            blockId: `Q${stripe + 1}`,
            stripe,
            group: 0,
            sourceDisk: null,
          })
        } else {
          const label = blockLabels[blockIndex]
          blockIndex += 1
          if (label) add(disk, dataSlot(label, stripe, 0, label))
        }
      }
    }
  } else if (levelId === 'raid10') {
    const pairCount = Math.floor(diskCount / 2)
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      for (let pair = 0; pair < pairCount; pair += 1) {
        const label = blockLabels[stripe * pairCount + pair]
        if (!label) continue
        const primary = pair * 2 + (stripe % 2)
        const mirror = pair * 2 + (1 - (stripe % 2))
        add(primary, dataSlot(label, stripe, pair, label))
        add(mirror, {
          id: `raid10-${stripe}-mirror-${pair}`,
          type: 'mirror',
          label: `${label}'`,
          blockId: label,
          stripe,
          group: pair,
          sourceDisk: primary,
        })
      }
    }
  } else if (levelId === 'raid01') {
    const copies = Math.floor(diskCount / 2)
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      for (let index = 0; index < copies; index += 1) {
        const label = blockLabels[stripe * copies + index]
        if (!label) continue
        add(index, dataSlot(label, stripe, 0, label))
        add(index + copies, {
          id: `raid01-${stripe}-mirror-${index}`,
          type: 'mirror',
          label: `${label}'`,
          blockId: label,
          stripe,
          group: 1,
          sourceDisk: index,
        })
      }
    }
  } else if (levelId === 'raid50') {
    let blockIndex = 0
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      groups.forEach((groupDisks, group) => {
        const parityDisk = groupDisks[
          groupDisks.length - 1 - (stripe % groupDisks.length)
        ]
        groupDisks.forEach((disk) => {
          if (disk === parityDisk) {
            add(disk, {
              id: `raid50-${stripe}-parity-${group}`,
              type: 'parity',
              label: `P${stripe + 1}`,
              blockId: `P${stripe + 1}-${group}`,
              stripe,
              group,
              sourceDisk: null,
            })
          } else {
            const label = blockLabels[blockIndex]
            blockIndex += 1
            if (label) add(disk, dataSlot(label, stripe, group, label))
          }
        })
      })
    }
  } else {
    // Fallback: striping semplice (RAID 0)
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      for (let disk = 0; disk < diskCount; disk += 1) {
        const label = blockLabels[stripe * diskCount + disk]
        if (label) add(disk, dataSlot(label, stripe, 0, label))
      }
    }
  }

  return {
    disks,
    meta: {
      dataPerStripe,
      stripes,
      groups,
      groupCount: groups.length,
      parityPerStripe:
        levelId === 'raid6' ? 2 : ['raid3', 'raid4', 'raid5', 'raid50'].includes(levelId)
          ? groups.length
          : 0,
    },
  }
}

/** Calcolo capacità con supporto a dischi di dimensioni diverse. */
export function calculateCapacity(levelId, capacities = []) {
  const caps = capacities
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value > 0)
  if (caps.length === 0) {
    return { usable: 0, redundancy: 0, wasted: 0, total: 0, minCapacity: 0, usedPerDisk: 0 }
  }

  const n = caps.length
  const total = round2(caps.reduce((sum, value) => sum + value, 0))
  const min = Math.min(...caps)
  const pairs = Math.floor(n / 2)
  let usable = 0
  let redundancy = 0

  switch (levelId) {
    case 'raid0':
    case 'jbod':
      usable = total
      redundancy = 0
      break
    case 'raid1':
      usable = min
      redundancy = (n - 1) * min
      break
    case 'raid3':
    case 'raid4':
    case 'raid5':
      usable = (n - 1) * min
      redundancy = min
      break
    case 'raid6':
      usable = (n - 2) * min
      redundancy = 2 * min
      break
    case 'raid10':
    case 'raid01':
      usable = pairs * min
      redundancy = pairs * min
      break
    case 'raid50': {
      const groupCount = Math.max(2, Math.floor(n / 3))
      usable = (n - groupCount) * min
      redundancy = groupCount * min
      break
    }
    default:
      usable = total
      redundancy = 0
  }

  const allocatedPerDisk = levelId === 'raid0' || levelId === 'jbod' ? 0 : n * min
  const wasted = Math.max(0, round2(total - allocatedPerDisk))

  return {
    usable: round2(usable),
    redundancy: round2(redundancy),
    wasted,
    total,
    minCapacity: min,
    usedPerDisk: min,
  }
}

/** Valuta lo stato dell'array: HEALTHY, DEGRADED o CRITICAL_FAILURE. */
export function evaluateHealth(levelId, statuses = []) {
  const failed = statuses
    .map((status, index) => (status === 'failed' ? index : null))
    .filter((index) => index !== null)
  const n = statuses.length

  if (failed.length === 0) {
    return {
      status: 'HEALTHY',
      failed,
      recoverable: true,
      reason: 'Tutti i dischi sono operativi. Nessuna azione richiesta.',
    }
  }

  const failedSet = new Set(failed)
  let critical = false
  let reason = ''

  switch (levelId) {
    case 'raid0':
    case 'jbod':
      critical = true
      reason = 'Non esiste ridondanza: il blocco contenuto nel disco guasto è perso.'
      break
    case 'raid1':
      critical = failed.length >= n
      reason = critical
        ? 'Non resta alcuna copia speculare operativa.'
        : 'Le copie speculari superstiti consentono la ricostruzione.'
      break
    case 'raid3':
    case 'raid4':
    case 'raid5':
      critical = failed.length > 1
      reason = critical
        ? 'Due o più dischi guasti superano la tolleranza di un singolo disco di parità.'
        : 'La parità XOR permette di ricostruire il disco mancante al volo.'
      break
    case 'raid6':
      critical = failed.length > 2
      reason = critical
        ? 'Tre guasti superano la doppia parità P+Q: due incognite sono ormai insufficienti.'
        : 'Le parità P e Q permettono di ricostruire fino a due dischi mancanti.'
      break
    case 'raid10': {
      const brokenPair = failed.some((index) => failedSet.has(index % 2 === 0 ? index + 1 : index - 1))
      critical = brokenPair
      reason = critical
        ? 'Due dischi della stessa coppia speculare sono guasti: quei blocchi non hanno più copia.'
        : 'Ogni disco guasto ha ancora un compagno di coppia operativo.'
      break
    }
    case 'raid01': {
      const half = Math.floor(n / 2)
      const lostBlock = Array.from({ length: half }, (_, i) => i).some(
        (i) => failedSet.has(i) && failedSet.has(i + half),
      )
      critical = lostBlock
      reason = critical
        ? 'Entrambe le metà dello specchio hanno perso lo stesso blocco: nessuna copia è integra.'
        : 'Resta almeno una metà integra da cui ricostruire l’intero array.'
      break
    }
    case 'raid50': {
      const groups = getDiskGroups('raid50', n)
      critical = groups.some((group) => group.filter((disk) => failedSet.has(disk)).length > 1)
      reason = critical
        ? 'Due dischi guasti nello stesso gruppo RAID 5 rendono irrecuperabile quel gruppo.'
        : 'Ogni gruppo ha al massimo un disco guasto: la parità locale lo ricostruisce.'
      break
    }
    default:
      critical = true
      reason = 'Topologia non gestita.'
  }

  return {
    status: critical ? 'CRITICAL_FAILURE' : 'DEGRADED',
    failed,
    recoverable: !critical,
    reason,
  }
}

/**
 * Aggiunge a ogni slot l'informazione sulla ricostruibilità in caso di guasto.
 * Ritorna una copia dei dischi con `slot.recovery`.
 */
export function annotateRecovery(layout, levelId, statuses = []) {
  const buckets = new Map()
  layout.disks.forEach((disk) => {
    disk.slots.forEach((slot) => {
      const key = `${slot.group}:${slot.stripe}`
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key).push({ ...slot, diskIndex: disk.index })
    })
  })

  const disks = layout.disks.map((disk) => ({
    ...disk,
    slots: disk.slots.map((slot) => ({ ...slot })),
  }))

  // Le copie speculari possono appartenere a un gruppo diverso (RAID 01),
  // quindi la ricerca della copia viva è globale, non limitata allo stripe.
  const mirrorsByBlock = new Map()
  layout.disks.forEach((disk) => {
    disk.slots.forEach((slot) => {
      if (slot.type !== 'mirror') return
      if (!mirrorsByBlock.has(slot.blockId)) mirrorsByBlock.set(slot.blockId, [])
      mirrorsByBlock.get(slot.blockId).push({ slot, diskIndex: disk.index })
    })
  })

  disks.forEach((disk) => {
    disk.slots.forEach((slot) => {
      if (statuses[disk.index] !== 'failed') {
        slot.recovery = { recoverable: true, needed: false, source: '' }
        return
      }

      const bucket = buckets.get(`${slot.group}:${slot.stripe}`) || []
      const failedData = bucket.filter(
        (item) => item.type === 'data' && statuses[item.diskIndex] === 'failed',
      ).length
      const onlineParity = bucket.filter(
        (item) =>
          (item.type === 'parity' || item.type === 'parityQ') &&
          statuses[item.diskIndex] === 'online',
      ).length
      const onlineMirror = (mirrorsByBlock.get(slot.blockId) || []).find(
        (item) => item.diskIndex !== disk.index && statuses[item.diskIndex] === 'online',
      )
      const mirrorSourceOnline =
        slot.sourceDisk !== null && statuses[slot.sourceDisk] === 'online'

      let recoverable = false
      let source = ''

      if (slot.type === 'mirror') {
        recoverable = Boolean(onlineMirror || mirrorSourceOnline)
        source = recoverable
          ? `Copia speculare · Disco ${slot.sourceDisk ?? onlineMirror?.diskIndex}`
          : 'Nessuna copia disponibile'
      } else if (slot.type === 'data') {
        recoverable = Boolean(onlineMirror || mirrorSourceOnline) || failedData <= onlineParity
        source = onlineMirror || mirrorSourceOnline
          ? 'Ricostruito da Mirror'
          : recoverable
            ? 'Ricostruito da Parità'
            : 'Dati irreversibilmente persi'
      } else {
        recoverable = failedData <= onlineParity
        source = recoverable ? 'Parità ricalcolabile dai dati' : 'Dati irreversibilmente persi'
      }

      slot.recovery = { recoverable, needed: true, source }
    })
  })

  return { ...layout, disks }
}

export const HEALTH_LABELS = {
  HEALTHY: 'ARRAY HEALTHY',
  DEGRADED: 'ARRAY DEGRADED',
  CRITICAL_FAILURE: 'PERDITA DATI CRITICA',
}
