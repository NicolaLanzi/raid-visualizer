/**
 * Metadati didattici dei livelli RAID supportati dal visualizzatore.
 *
 * `faultTolerance` è una funzione perché il numero di dischi che possono
 * guastarsi dipende dalla topologia (soprattutto nei livelli nidificati).
 * `efficiencyValue` restituisce l'efficienza spaziale ideale in percentuale.
 */

const HIGH = 'alta'
const MEDIUM = 'media'
const LOW = 'bassa'

export const RAID_LEVELS = [
  {
    id: 'raid0',
    name: 'RAID 0',
    subtitle: 'Striping',
    tag: 'Prestazioni pure',
    minDisks: 2,
    stepDisks: 1,
    faultTolerance: () => 0,
    faultLabel: '0 dischi',
    efficiencyValue: () => 100,
    description:
      'I dati vengono divisi in blocchi (striping) e scritti alternativamente su tutti i dischi, come pagine di un libro distribuite fra più scaffali. Ogni disco lavora in parallelo, quindi letture e scritture sono velocissime. Non esiste però alcuna ridondanza: è il livello più rapido e il più fragile.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Molto alta',
        level: HIGH,
        detail: 'Tutti i dischi leggono blocchi diversi in parallelo.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Molto alta',
        level: HIGH,
        detail: 'Nessun calcolo di parità: scrittura pura e lineare.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '100%',
        level: HIGH,
        formula: 'N × capacità disco',
        evaluation: 'Nessuno spazio sprecato in ridondanza.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Bassa',
        level: LOW,
        detail: 'Servono almeno 2 dischi e nessun controller dedicato.',
      },
    },
    pros: [
      'Massima velocità di lettura e scrittura sequenziale.',
      'Tutto lo spazio dei dischi è utilizzabile.',
      'Implementazione semplicissima, anche via software.',
    ],
    cons: [
      'Un solo guasto distrugge l’intero array.',
      'Nessuna possibilità di ricostruzione dei dati.',
      'Non adatto a dati importanti o sistemi critici.',
    ],
    failureExplanation:
      'Non esiste parità né mirroring: se un disco si guasta, i blocchi che conteneva sono persi per sempre. L’array non può essere ricostruito e tutti i dati diventano inaccessibili.',
  },
  {
    id: 'raid1',
    name: 'RAID 1',
    subtitle: 'Mirroring',
    tag: 'Massima affidabilità',
    minDisks: 2,
    stepDisks: 1,
    faultTolerance: (n) => Math.max(1, n - 1),
    faultLabel: 'Fino a N−1 dischi',
    efficiencyValue: (n) => Math.round((1 / n) * 100),
    description:
      'Ogni blocco viene scritto identicamente su due o più dischi: una copia perfetta, speculare dell’altra. Se un disco cede, il controller legge semplicemente la copia rimasta. È il sistema di ridondanza più semplice e sicuro, ma si paga metà (o più) della capacità.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Alta',
        level: HIGH,
        detail: 'Le letture possono essere distribuite fra le copie.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Media',
        level: MEDIUM,
        detail: 'Ogni scrittura viene duplicata su tutti i dischi.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '50% con 2 dischi',
        level: LOW,
        formula: '1 × capacità minima',
        evaluation: 'La capacità utile è quella del disco più piccolo.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Media',
        level: MEDIUM,
        detail: 'Raddoppia il numero di dischi necessari.',
      },
    },
    pros: [
      'Sopravvive alla perdita di tutti i dischi tranne uno.',
      'Ricostruzione immediata: basta copiare la copia buona.',
      'Letture veloci grazie al bilanciamento fra copie.',
    ],
    cons: [
      'Efficienza spazio bassissima (50% con due dischi).',
      'Scritture più lente perché ogni dato va su più dischi.',
      'Costo per TB utile tra i più alti.',
    ],
    failureExplanation:
      'Il controller legge la copia speculare ancora operativa e ricostruisce il disco guasto copiando i blocchi uno a uno. Non servono calcoli di parità: finché resta almeno una copia integra i dati sono al sicuro.',
  },
  {
    id: 'raid3',
    name: 'RAID 3',
    subtitle: 'Striping a byte + parità dedicata',
    tag: 'Parità dedicata',
    minDisks: 3,
    stepDisks: 1,
    faultTolerance: () => 1,
    faultLabel: '1 disco',
    efficiencyValue: (n) => Math.round(((n - 1) / n) * 100),
    description:
      'I dati vengono frammentati a livello di byte su tutti i dischi tranne uno, che ospita esclusivamente la parità. La parità è calcolata con XOR: conoscendo tutti gli altri byte si può ricavare quello mancante. La parità fissa però crea un collo di bottiglia nelle scritture.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Alta',
        level: HIGH,
        detail: 'Ottima per file grandi e letture sequenziali.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Bassa',
        level: LOW,
        detail: 'Ogni scrittura aggiorna sempre lo stesso disco di parità.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '(N−1)/N',
        level: MEDIUM,
        formula: '(N − 1) × capacità minima',
        evaluation: 'Un disco intero è riservato alla parità.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Media',
        level: MEDIUM,
        detail: 'Controller con calcolatore XOR dedicato.',
      },
    },
    pros: [
      'Buona velocità sequenziale per file di grandi dimensioni.',
      'Recupera un disco guasto tramite XOR.',
      'Efficienza spazio migliore del mirroring.',
    ],
    cons: [
      'Il disco di parità diventa un collo di bottiglia.',
      'Pessimo per accessi casuali e piccole scritture.',
      'Oggi sostituito da RAID 4/5/6.',
    ],
    failureExplanation:
      'Se manca un disco dati, il controller somma con XOR tutti i byte superstiti e ricava il valore mancante. Se invece si guasta il disco di parità, la parità viene semplicemente ricalcolata dai dati ancora presenti.',
  },
  {
    id: 'raid4',
    name: 'RAID 4',
    subtitle: 'Striping a blocchi + parità dedicata',
    tag: 'Parità dedicata',
    minDisks: 3,
    stepDisks: 1,
    faultTolerance: () => 1,
    faultLabel: '1 disco',
    efficiencyValue: (n) => Math.round(((n - 1) / n) * 100),
    description:
      'Come RAID 3, ma la suddivisione avviene per blocchi interi invece che per byte. Ogni stripe scrive blocchi di dati sui primi N−1 dischi e un blocco di parità sempre sull’ultimo disco. Migliora le letture casuali, ma la parità dedicata resta il punto critico.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Alta',
        level: HIGH,
        detail: 'Letture parallele sui dischi dati; parità non letta.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Bassa',
        level: LOW,
        detail: 'Il disco di parità viene aggiornato a ogni scrittura.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '(N−1)/N',
        level: MEDIUM,
        formula: '(N − 1) × capacità minima',
        evaluation: 'Un disco è interamente dedicato alla parità.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Media',
        level: MEDIUM,
        detail: 'Simile a RAID 3, con gestione a blocchi.',
      },
    },
    pros: [
      'Letture casuali più efficienti rispetto a RAID 3.',
      'Tollera la perdita di un disco.',
      'Struttura semplice da capire e diagnosticare.',
    ],
    cons: [
      'Scritture limitate dal singolo disco di parità.',
      'Rischio di squilibrio fra dischi dati e disco P.',
      'RAID 5 offre prestazioni migliori a parità di costi.',
    ],
    failureExplanation:
      'Il blocco mancante si ricava con XOR fra i blocchi dati superstiti della stessa stripe. Se guasta il disco di parità, il contenuto viene ricalcolato senza interrompere le letture; se guasta un disco dati, la parità viene usata al volo.',
  },
  {
    id: 'raid5',
    name: 'RAID 5',
    subtitle: 'Striping a blocchi + parità distribuita',
    tag: 'Il più usato',
    minDisks: 3,
    stepDisks: 1,
    faultTolerance: () => 1,
    faultLabel: '1 disco',
    efficiencyValue: (n) => Math.round(((n - 1) / n) * 100),
    description:
      'La parità non è più confinata su un disco: ruota su ogni stripe, così il carico di scrittura viene distribuito uniformemente. È il compromesso più diffuso fra sicurezza, capacità e prestazioni. Basta un disco in più rispetto al numero di dischi dati.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Alta',
        level: HIGH,
        detail: 'Buon parallelismo, anche con un disco degradato.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Media',
        level: MEDIUM,
        detail: 'Write penalty: lettura, XOR e scrittura della parità.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '(N−1)/N',
        level: MEDIUM,
        formula: '(N − 1) × capacità minima',
        evaluation: 'Equivale a un disco intero di parità, ma distribuito.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Media',
        level: MEDIUM,
        detail: 'Ottimo rapporto costo/sicurezza.',
      },
    },
    pros: [
      'Tollera un guasto senza perdita di dati.',
      'Parità distribuita: nessun disco di parità dedicato.',
      'Efficienza spazio elevata, specialmente con molti dischi.',
    ],
    cons: [
      'Scritture più lenti per il calcolo XOR (write penalty).',
      'Durante un rebuild le prestazioni calano sensibilmente.',
      'Un secondo guasto prima del rebuild è fatale.',
    ],
    failureExplanation:
      'Il controller individua la stripe interessata e usa la parità più i blocchi superstiti per ricostruire il blocco mancante con un’operazione XOR. Le letture proseguono “al volo”; il disco va però sostituito e ricostruito appena possibile, perché un secondo guasto renderebbe i dati irrecuperabili.',
  },
  {
    id: 'raid6',
    name: 'RAID 6',
    subtitle: 'Striping a blocchi + doppia parità',
    tag: 'Tolleranza doppia',
    minDisks: 4,
    stepDisks: 1,
    faultTolerance: () => 2,
    faultLabel: '2 dischi',
    efficiencyValue: (n) => Math.round(((n - 2) / n) * 100),
    description:
      'Aggiunge una seconda parità indipendente (Q), spesso basata su codici di Reed–Solomon, accanto alla classica XOR (P). L’array sopravvive anche a due guasti simultanei: è la scelta naturale per archivi e dischi di grande capacità, il cui rebuild è lungo e rischioso.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Alta',
        level: HIGH,
        detail: 'Letture parallele, buone anche in degradazione.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Bassa / Media',
        level: MEDIUM,
        detail: 'Due parità da aggiornare: costo di scrittura maggiore.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '(N−2)/N',
        level: MEDIUM,
        formula: '(N − 2) × capacità minima',
        evaluation: 'Due dischi equivalenti riservati alla ridondanza.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Media / Alta',
        level: MEDIUM,
        detail: 'Controller più complesso, ma protezione elevata.',
      },
    },
    pros: [
      'Sopravvive a due dischi guasti contemporaneamente.',
      'Ideale per dischi grandi e rebuild lunghi.',
      'Parità P e Q ruotano: carico ben distribuito.',
    ],
    cons: [
      'Efficienza spazio inferiore a RAID 5.',
      'Scritture più lente per il doppio calcolo di parità.',
      'Rebuild di due dischi molto oneroso.',
    ],
    failureExplanation:
      'Con un disco mancante la parità P basta, come in RAID 5. Con due dischi mancanti il controller usa contemporaneamente P e Q: due equazioni indipendenti permettono di risolvere due incognite e ricostruire entrambi i blocchi. Oltre due guasti i dati sono persi.',
  },
  {
    id: 'raid10',
    name: 'RAID 10',
    subtitle: '1+0 — Striped Mirrors',
    tag: 'Veloce e sicuro',
    minDisks: 4,
    stepDisks: 2,
    faultTolerance: (n) => Math.floor(n / 2),
    faultLabel: 'Fino a N/2 dischi',
    efficiencyValue: () => 50,
    description:
      'Prima si creano coppie speculari (RAID 1), poi le coppie vengono trattate come dischi logici e stripate (RAID 0). Unisce la velocità dello striping alla sicurezza del mirroring. Attenzione: due guasti nella stessa coppia sono fatali, anche se l’array sopravvive a molti guasti sparsi.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Molto alta',
        level: HIGH,
        detail: 'Striping fra coppie e letture dalle copie speculari.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Alta',
        level: HIGH,
        detail: 'Nessuna parità: solo duplicazione delle scritture.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '50%',
        level: LOW,
        formula: '(N / 2) × capacità minima',
        evaluation: 'Metà spazio è mirror. Prezzo elevato.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Alta',
        level: HIGH,
        detail: 'Servono almeno 4 dischi, metà dei quali ridondanti.',
      },
    },
    pros: [
      'Ottime prestazioni in lettura e scrittura.',
      'Rebuild rapido: si copia solo la coppia speculare.',
      'Tollera più guasti se cadono su coppie diverse.',
    ],
    cons: [
      'Solo il 50% della capacità è utilizzabile.',
      'Due guasti nella stessa coppia causano perdita dati.',
      'Costo per TB utile elevato.',
    ],
    failureExplanation:
      'Se cade un disco, il suo compagno di coppia fornisce i dati mancanti e il rebuild è una semplice copia. Se invece guastano entrambi i dischi della stessa coppia, non esiste più alcuna copia di quei blocchi: la perdita è irreversibile anche se le altre coppie sono perfette.',
  },
  {
    id: 'raid01',
    name: 'RAID 01',
    subtitle: '0+1 — Mirrored Stripes',
    tag: 'Nidificato inverso',
    minDisks: 4,
    stepDisks: 2,
    faultTolerance: (n) => Math.max(1, Math.floor(n / 2) - 1),
    faultLabel: 'Fino a N/2−1 garantiti',
    efficiencyValue: () => 50,
    description:
      'L’ordine è invertito rispetto a RAID 10: prima si crea un gruppo stripato (RAID 0) e poi se ne fa una copia identica (RAID 1). Le prestazioni sono simili, ma la tolleranza ai guasti è peggiore: basta un guasto in ciascuna delle due metà per perdere tutti i dati.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Molto alta',
        level: HIGH,
        detail: 'Striping completo su entrambi i lati dello specchio.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Alta',
        level: HIGH,
        detail: 'Scritture duplicate senza calcolo di parità.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '50%',
        level: LOW,
        formula: '(N / 2) × capacità minima',
        evaluation: 'Una copia intera dell’array è ridondante.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Alta',
        level: HIGH,
        detail: 'Almeno 4 dischi e gestione a due livelli.',
      },
    },
    pros: [
      'Prestazioni di lettura molto alte.',
      'Sopravvive a più guasti se concentrati in una sola metà.',
      'Rebuild possibile finché resta un lato integro.',
    ],
    cons: [
      'Un guasto per lato è sufficiente a distruggere tutto.',
      'Meno robusto di RAID 10 a parità di dischi.',
      'Rebuild coinvolge l’intero gruppo, non una sola coppia.',
    ],
    failureExplanation:
      'L’array resta accessibile solo se esiste almeno un lato dello specchio completamente integro. Se si guasta un disco in ciascuna delle due metà, ogni blocco ha perso la propria copia: il controller non può più ricostruire nulla e si verifica una perdita totale.',
  },
  {
    id: 'raid50',
    name: 'RAID 50',
    subtitle: 'Striped RAID 5',
    tag: 'Array nidificato',
    minDisks: 6,
    stepDisks: 1,
    faultTolerance: (n) => Math.max(2, Math.floor(n / 3)),
    faultLabel: '1 disco per gruppo',
    efficiencyValue: (n) =>
      Math.round(((n - Math.max(2, Math.floor(n / 3))) / n) * 100),
    description:
      'Più gruppi RAID 5 vengono stripati insieme come fossero dischi logici (RAID 0). Unisce la buona efficienza di RAID 5 a prestazioni migliori, grazie alla distribuzione fra gruppi. Ogni gruppo può perdere un disco: la perdita di due dischi nello stesso gruppo è fatale.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Molto alta',
        level: HIGH,
        detail: 'Striping fra gruppi più parallelismo interno.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Media',
        level: MEDIUM,
        detail: 'Write penalty RAID 5 distribuito su più gruppi.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '(N−G)/N',
        level: MEDIUM,
        formula: '(N − G) × capacità minima',
        evaluation: 'G = numero di gruppi RAID 5.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Alta',
        level: HIGH,
        detail: 'Serve un controller capace di gestire livelli annidati.',
      },
    },
    pros: [
      'Prestazioni superiori a un singolo RAID 5.',
      'Tollera un guasto in ogni gruppo.',
      'Scala bene con molti dischi.',
    ],
    cons: [
      'Richiede almeno 6 dischi.',
      'Due guasti nello stesso gruppo distruggono i dati.',
      'Gestione e diagnostica più complesse.',
    ],
    failureExplanation:
      'Ogni gruppo RAID 5 usa la propria parità distribuita: un disco guasto per gruppo viene ricostruito con XOR. Se in uno stesso gruppo cadono due dischi, la parità rimasta non basta più e quel gruppo — e quindi l’intero array stripato — perde i dati.',
  },
  {
    id: 'jbod',
    name: 'JBOD',
    subtitle: 'Just a Bunch of Disks',
    tag: 'Solo confronto',
    minDisks: 2,
    stepDisks: 1,
    faultTolerance: () => 0,
    faultLabel: '0 dischi',
    efficiencyValue: () => 100,
    description:
      'Non è tecnicamente un livello RAID: i dischi vengono semplicemente concatenati in un unico volume logico, sommando la capacità. Non c’è striping né ridondanza. Lo includiamo come termine di confronto per capire cosa si perde (e cosa si guadagna) scegliendo un livello RAID.',
    metrics: {
      read: {
        label: 'Velocità lettura',
        value: 'Bassa / Media',
        level: LOW,
        detail: 'Un disco alla volta: nessun parallelismo.',
      },
      write: {
        label: 'Velocità scrittura',
        value: 'Bassa / Media',
        level: LOW,
        detail: 'Scrittura sequenziale su un solo disco.',
      },
      efficiency: {
        label: 'Efficienza spazio',
        value: '100%',
        level: HIGH,
        formula: 'Somma di tutte le capacità',
        evaluation: 'Nessuna capacità riservata alla sicurezza.',
      },
      cost: {
        label: 'Costo / Complessità',
        value: 'Bassa',
        level: LOW,
        detail: 'Nessun controller e nessun requisito sui dischi.',
      },
    },
    pros: [
      'Usa tutta la capacità disponibile, anche con dischi misti.',
      'Nessun vincolo sul numero o sulla dimensione dei dischi.',
      'Semplice da espandere.',
    ],
    cons: [
      'Zero tolleranza ai guasti.',
      'Un solo disco guasto può compromettere l’intero volume.',
      'Nessun miglioramento di prestazioni.',
    ],
    failureExplanation:
      'Non essendoci ridondanza, la perdita di un disco rende inaccessibili i dati in esso contenuti e, nella maggior parte delle implementazioni, l’intero volume concatenato. Non esiste alcun meccanismo di ricostruzione.',
  },
]

export const RAID_BY_ID = Object.fromEntries(
  RAID_LEVELS.map((level) => [level.id, level]),
)

export const BLOCK_COLORS = {
  data: {
    label: 'Blocco dati',
    chip: 'bg-indigo-500/15 text-indigo-200 ring-indigo-400/40',
    block: 'bg-indigo-500/20 text-indigo-100 ring-indigo-400/40',
    dot: 'bg-indigo-400',
  },
  mirror: {
    label: 'Copia mirror',
    chip: 'bg-teal-500/15 text-teal-200 ring-teal-400/40',
    block: 'bg-teal-500/20 text-teal-100 ring-teal-400/40',
    dot: 'bg-teal-400',
  },
  parity: {
    label: 'Parità P (XOR)',
    chip: 'bg-amber-500/15 text-amber-200 ring-amber-400/40',
    block: 'bg-amber-500/20 text-amber-100 ring-amber-400/40',
    dot: 'bg-amber-400',
  },
  parityQ: {
    label: 'Parità Q',
    chip: 'bg-violet-500/15 text-violet-200 ring-violet-400/40',
    block: 'bg-violet-500/20 text-violet-100 ring-violet-400/40',
    dot: 'bg-violet-400',
  },
}

export const CAPACITY_OPTIONS = [1, 2, 4, 8, 16]

export const MIXED_PATTERN = [4, 2, 8, 4, 1, 8, 2, 4, 16, 2, 4, 8]
