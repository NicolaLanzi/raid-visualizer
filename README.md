# RAID Lab — Visualizzatore interattivo dei livelli RAID

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-ESM-f7df1e?logo=javascript&logoColor=black) ![Licenza](https://img.shields.io/badge/licenza-MIT-emerald)

Un'applicazione didattica **interamente in italiano** che rende visibile ciò che accade dentro un array RAID: come i blocchi vengono distribuiti, dove finisce la parità, quanto spazio resta davvero utilizzabile e cosa succede quando un disco si rompe.

Ispirata allo stile editoriale moderno e pulito di [Coddy.tech](https://coddy.tech/), ma pensata per essere **manipolata**, non solo letta.

![Interfaccia principale di RAID Lab con RAID 5 e 4 dischi](docs/screenshots/01-home-raid5.png)

---

## Indice

1. [Cos'è RAID Lab](#1-cosè-raid-lab)
2. [Funzionalità principali](#2-funzionalità-principali)
3. [Screenshot](#3-screenshot)
4. [Installazione e avvio](#4-installazione-e-avvio)
5. [Guida d'uso passo passo](#5-guida-duso-passo-passo)
6. [Livelli supportati](#6-livelli-supportati)
7. [Architettura del progetto](#7-architettura-del-progetto)
8. [Come funziona il motore logico](#8-come-funziona-il-motore-logico)
9. [Componenti React](#9-componenti-react)
10. [Tema, colori e accessibilità](#10-tema-colori-e-accessibilità)
11. [Personalizzazione](#11-personalizzazione)
12. [Risoluzione problemi](#12-risoluzione-problemi)
13. [Licenza](#13-licenza)

---

## 1. Cos'è RAID Lab

RAID Lab è un **visualizzatore RAID interattivo** costruito con React in JavaScript (nessun TypeScript). Il suo scopo è didattico: trasformare concetti astratti — striping, mirroring, parità XOR, doppia parità, array nidificati — in blocchi colorati che l'utente può vedere, rompere e ricostruire.

Non è un simulatore di filesystem a basso livello né un tool di configurazione per hardware reale: è un **modello didattico deterministico**, pensato per spiegare i meccanismi con un linguaggio visivo coerente.

Nessun dato viene inviato a un server: tutto il calcolo avviene nel browser.

---

## 2. Funzionalità principali

- **10 configurazioni** selezionabili dalla barra in alto: RAID 0, 1, 3, 4, 5, 6, 10, 01, 50 e JBOD (per confronto).
- **Layout dei blocchi in tempo reale**: per ogni disco fisico vedi esattamente quali blocchi dati (`D1`, `D2`…), copie speculari (`D1'`) e blocchi di parità (`P1`, `Q1`) sono scritti.
- **Rotazione della parità** in RAID 5/6 e raggruppamenti visibili in RAID 10/01/50.
- **RAID Calculator** con dischi anche di dimensioni miste: spazio utile, ridondanza e spazio non allocato.
- **Chaos testing**: clicca «Simula guasto» su un disco per vedere LED rosso, badge di ricostruzione e motivazione tecnica.
- **Health Engine** con tre stati: `HEALTHY`, `DEGRADED` e `CRITICAL_FAILURE`, con regole specifiche per gli array nidificati.
- **Animazioni** di scrittura dei nuovi dati e di rebuild con ricostruzione progressiva.
- **Sezione didattica** con schede riepilogative, tabella «Quando usarlo vs quando evitarlo» e box «Cosa succede in caso di guasto?».
- **Tema dark ad alto contrasto** (slate-950/slate-900) con responsive design.

---

## 3. Screenshot

Le immagini seguenti sono state catturate dall'interfaccia reale dell'applicazione in esecuzione.

### RAID 5 degradato: un disco guasto, dati ancora integri

Quando un solo disco cade, il banner diventa ambra: il controller ricostruisce i blocchi al volo leggendo la parità. Ogni slot del disco guasto mostra la provenienza dei dati ricostruiti.

![RAID 5 in stato DEGRADED](docs/screenshots/02-degraded-raid5.png)

### Superata la tolleranza: perdita critica

Con due dischi guasti in RAID 5 non esiste più abbastanza parità per risolvere i blocchi mancanti. L'alert rosso spiega perché la ricostruzione è impossibile.

![RAID 5 in stato CRITICAL_FAILURE](docs/screenshots/03-critical-raid5.png)

### RAID 6: parità doppia P e Q

In RAID 6 puoi vedere contemporaneamente la parità XOR (ambra) e la seconda parità Reed–Solomon (viola), entrambe ruotate tra i dischi.

![RAID 6 con doppia parità distribuita](docs/screenshots/04-raid6-doppia-parita.png)

### RAID 10: coppie speculari stripate

I blocchi dati e le loro copie vivono in coppie dedicate. Se cade un disco, il compagno di coppia basta a ricostruirlo; se cadono entrambi i dischi della stessa coppia, i dati sono persi.

![RAID 10 con specchi e striping](docs/screenshots/05-raid10-specchi.png)

### Sezione didattica

Sotto il visualizzatore trovi parametri, metriche, pro/conti e la spiegazione tecnica del comportamento in caso di guasto.

![Scheda didattica del RAID attivo](docs/screenshots/06-dettagli-didattici.png)

---

## 4. Installazione e avvio

### Prerequisiti

- **Node.js** `^20.19.0` oppure `>=22.12.0` (la versione usata in fase di sviluppo è la 22.16)
- **npm** 10 o successivo
- Un browser moderno (Chrome, Edge, Firefox, Safari)

### Procedura

```bash
git clone https://github.com/NicolaLanzi/raid-visualizer.git
cd raid-visualizer
npm install
npm run dev
```

Vite stamperà l'indirizzo locale (normalmente `http://localhost:5173/`). Aprilo nel browser.

### Comandi disponibili

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo con hot reload |
| `npm run build` | Crea la build di produzione in `dist/` |
| `npm run preview` | Serve localmente la build di produzione |

La build viene verificata senza errori:

```bash
npm run build
# ✓ built in ~3.5s
```

---

## 5. Guida d'uso passo passo

1. **Scegli il livello RAID** dalla barra orizzontale in alto. Cambiando livello, il numero di dischi torna automaticamente al minimo valido e tutti i guasti vengono azzerati.
2. **Regola il numero di dischi** con i pulsanti `−` / `+` nel pannello «Configura l'array». I limiti e l'incremento rispettano le regole del livello: RAID 10/01 crescono di 2 dischi alla volta, gli altri di 1.
3. **Imposta la capacità** (1, 2, 4, 8 o 16 TB). Attiva **Dischi misti** per assegnare una capacità diversa a ogni disco e osservare lo spazio non allocato nella barra delle capacità.
4. **Leggi il layout**: ogni colonna è un disco fisico. Il colore dello slot indica il tipo di blocco; per i livelli nidificati compare anche l'etichetta del gruppo o della coppia.
5. **Simula un guasto**: clicca «Simula guasto» sotto un disco. Il LED diventa rosso e il banner indica se l'array è ancora recuperabile. Nei dischi guasti compaiono i badge «Ricostruito da Parità» o «Ricostruito da Mirror».
6. **Scrivi nuovi dati**: il pulsante «Scrivi Nuovi Dati» anima in due fasi l'arrivo dei blocchi e il calcolo della parità.
7. **Avvia il rebuild**: compare solo quando l'array è `DEGRADED`. L'animazione di scansione mostra la ricostruzione progressiva e riporta il disco online.
8. **Ripristina** un disco in qualsiasi momento dal pulsante sotto la colonna, oppure usa «Ripristina configurazione» per tornare allo stato iniziale del livello.
9. **Approfondisci** nella sezione didattica in basso: parametri, formula di capacità, pro/conti e spiegazione del guasto specifico.

---

## 6. Livelli supportati

| Livello | Nome | Dischi min. | Passo | Guasti tollerati | Efficienza spazio |
| --- | --- | ---: | ---: | --- | --- |
| RAID 0 | Striping | 2 | 1 | 0 | `100%` |
| RAID 1 | Mirroring | 2 | 1 | fino a N−1 | `1/N` |
| RAID 3 | Striping a byte + parità dedicata | 3 | 1 | 1 | `(N−1)/N` |
| RAID 4 | Striping a blocchi + parità dedicata | 3 | 1 | 1 | `(N−1)/N` |
| RAID 5 | Striping + parità distribuita | 3 | 1 | 1 | `(N−1)/N` |
| RAID 6 | Striping + doppia parità | 4 | 1 | 2 | `(N−2)/N` |
| RAID 10 | 1+0 — Striped Mirrors | 4 | 2 | fino a N/2* | `50%` |
| RAID 01 | 0+1 — Mirrored Stripes | 4 | 2 | N/2−1 garantiti** | `50%` |
| RAID 50 | Striped RAID 5 | 6 | 1 | 1 per gruppo | `(N−G)/N` |
| JBOD | Just a Bunch of Disks | 2 | 1 | 0 | `100%` |

\* In RAID 10 la tolleranza massima si ottiene solo se i guasti cadono su coppie diverse: due guasti nella stessa coppia sono fatali.

\*\* In RAID 01 basta un guasto in ciascuna delle due metà per perdere tutto; il valore indicato è la garanzia nel caso peggiore. `G` è il numero di gruppi RAID 5 in RAID 50.

---

## 7. Architettura del progetto

```text
raid-type-react/
├── index.html                  # Mount point + metadati in italiano
├── package.json                # Dipendenze e script npm
├── vite.config.js              # Plugin React + plugin Tailwind Vite
├── public/
│   └── favicon.svg             # Icona personalizzata
├── docs/
│   └── screenshots/            # Screenshot reali usati in questo README
└── src/
    ├── main.jsx                # Entry point React (StrictMode)
    ├── index.css               # Import Tailwind + animazioni/keyframes custom
    ├── App.jsx                 # Stato globale, handler, animazioni, composizione
    ├── data/
    │   └── raidData.js         # Metadati didattici dei 10 livelli + colori
    ├── utils/
    │   └── raidEngine.js       # Motore logico puro (layout, capacità, health)
    └── components/
        ├── Navbar.jsx          # Header + selettore dei 10 livelli
        ├── ControlBar.jsx      # Dischi, capacità, barra segmenti, legenda
        ├── VisualizerCanvas.jsx # Dischi fisici, guasti, animazioni, banner
        └── RaidDetails.jsx     # Schede, tabelle e spiegazioni didattiche
```

La separazione è voluta: **i dati** descrivono *cosa* è un livello RAID, **il motore** calcola *come* si comporta, **i componenti** si limitano a *mostrarlo*.

---

## 8. Come funziona il motore logico

Tutto è in `src/utils/raidEngine.js`, con funzioni pure e deterministiche (nessun effetto collaterale).

### 8.1 Layout dei blocchi — `buildLayout(levelId, diskCount, blockLabels)`

Restituisce un array di dischi, ognuno con i propri slot. Ogni slot contiene tipo, etichetta, numero di stripe, gruppo e — per i mirror — il disco sorgente.

| Livello | Regola di distribuzione |
| --- | --- |
| RAID 0 | Blocchi assegnati in round-robin: `blocco k → disco k % N`. |
| RAID 1 | Ogni blocco viene scritto su tutti i dischi; gli slot aggiuntivi sono copie `D'`. |
| RAID 3 / 4 | `N−1` dischi dati, parità `P` sempre sull'ultimo disco. |
| RAID 5 | `N−1` dischi dati; la parità ruota: `disco P = (N−1−stripe) % N`. |
| RAID 6 | `N−2` dischi dati; `P` e `Q` ruotano su due dischi diversi per stripe. |
| RAID 10 | Coppie `(0,1)`, `(2,3)`…; il disco primario della coppia alterna a ogni stripe. |
| RAID 01 | Due metà identiche stripate; la seconda metà contiene le copie speculari. |
| RAID 50 | Gruppi RAID 5 da 3+ dischi; parità che ruota **dentro ogni gruppo**. |
| JBOD | Concatenazione: i blocchi riempiono un disco e poi passano al successivo. |

Esempio di rotazione RAID 5 con 4 dischi:

```text
            Disco 0   Disco 1   Disco 2   Disco 3
Stripe 1      D1        D2        D3        P1
Stripe 2      D4        D5        P2        D6
Stripe 3      D7        P3        D8        D9
Stripe 4      P4        D10       D11       D12
```

### 8.2 Calcolo capacità — `calculateCapacity(levelId, capacities)`

Il riferimento è la **capacità del disco più piccolo** per tutti i livelli con ridondanza; RAID 0 e JBOD sommano invece tutte le capacità.

```text
RAID 0 / JBOD :  utilizzabile = Σ capacità
RAID 1        :  utilizzabile = C_min          ; ridondanza = (N−1)·C_min
RAID 3/4/5    :  utilizzabile = (N−1)·C_min    ; ridondanza = C_min
RAID 6        :  utilizzabile = (N−2)·C_min    ; ridondanza = 2·C_min
RAID 10/01    :  utilizzabile = (N/2)·C_min    ; ridondanza = (N/2)·C_min
RAID 50       :  utilizzabile = (N−G)·C_min    ; ridondanza = G·C_min
```

Lo **spazio non allocato** è `Σ capacità − N·C_min` (zero per RAID 0/JBOD).

Esempio con `[4, 4, 2, 4]` TB in RAID 5: `C_min = 2 TB` → 6 TB utilizzabili, 2 TB di parità, 6 TB non allocati.

### 8.3 Health Engine — `evaluateHealth(...)` + `annotateRecovery(...)`

| Stato | Significato |
| --- | --- |
| `HEALTHY` | Tutti i dischi operativi. |
| `DEGRADED` | Uno o più guasti, ma i dati sono ancora ricostruibili. |
| `CRITICAL_FAILURE` | Superata la tolleranza: perdita irreversibile. |

Regole specifiche:

- **RAID 0 / JBOD**: qualunque guasto è critico.
- **RAID 1**: critico solo se non resta alcuna copia speculare operativa.
- **RAID 3/4/5**: critico dal secondo disco guasto.
- **RAID 6**: critico dal terzo disco guasto.
- **RAID 10**: critico se cadono entrambi i dischi di una stessa coppia.
- **RAID 01**: critico se una stessa posizione manca in entrambe le metà.
- **RAID 50**: critico se due dischi guasti appartengono allo stesso gruppo.

`annotateRecovery` arricchisce ogni slot del disco guasto con `recoverable` e `source`, distinguendo ricostruzione da mirror, da parità o perdita definitiva.

### 8.4 Animazioni

- **Scrittura**: fase 1 evidenzia i blocchi dati in arrivo (`block-arrive`), fase 2 illumina i blocchi di parità calcolati (`parity-calc`). Durata circa 1,65 s.
- **Rebuild**: una barra di scansione percorre il disco guasto (`scan-line`, `rebuild-sweep`); al termine lo stato torna `online`. Durata circa 2 s.

I timer sono gestiti in `App.jsx` e vengono annullati quando cambi livello, numero di dischi o configurazione, evitando aggiornamenti su componenti smontati.

---

## 9. Componenti React

| Componente | Responsabilità |
| --- | --- |
| `Navbar` | Branding, icona server, selettore a 10 tab dei livelli RAID. |
| `ControlBar` | Stepper dischi, selettore capacità, toggle dischi misti, barra dei segmenti, legenda colori. |
| `VisualizerCanvas` | Colonne dei dischi, LED, slot colorati, badge di ricostruzione, banner di salute, pulsanti guasto/scrittura/rebuild. |
| `RaidDetails` | Badge riepilogativi, metriche, tabella pro/conti, box guasto e formula capacità. |
| `App` | Stato condiviso (livello, dischi, capacità, guasti, animazioni) e cancellazione dei timer. |

---

## 10. Tema, colori e accessibilità

Tema dark ad alto contrasto: sfondo `slate-950`, pannelli `slate-900/60`, accenti indigo. La legenda usa sempre gli stessi colori:

| Colore | Significato |
| --- | --- |
| 🔵 Indigo | Blocco dati (`D1`, `D2`…) |
| 🟢 Teal | Copia mirror (`D1'`) |
| 🟠 Ambra | Parità singola XOR (`P1`) |
| 🟣 Viola | Seconda parità (`Q1`) |
| 🟢 Verde | LED/disco operativo |
| 🔴 Rosso | LED/disco guasto e alert critico |

Gli elementi interattivi usano `role="tab"`, `aria-selected`, `aria-label` e stati `disabled`; la navigazione da tastiera funziona sui pulsanti nativi.

---

## 11. Personalizzazione

- **Aggiungere un livello**: aggiungi un oggetto a `RAID_LEVELS` in `src/data/raidData.js` e un caso corrispondente nelle funzioni di `src/utils/raidEngine.js`.
- **Cambiare i colori**: modifica `BLOCK_COLORS` in `raidData.js`; le classi Tailwind vengono rilevate automaticamente da Tailwind 4.
- **Modificare le capacità disponibili**: cambia `CAPACITY_OPTIONS` in `raidData.js`.
- **Cambiare la durata delle animazioni**: regola i `setTimeout` in `handleWrite` e `handleRebuild` in `App.jsx`.
- **Aggiungere keyframe**: definiscili in `src/index.css` sotto i blocchi `@keyframes` esistenti.

---

## 12. Risoluzione problemi

| Problema | Soluzione |
| --- | --- |
| `npm run dev` dice che Node è troppo vecchio | Aggiorna a Node `20.19+` o `22.12+`. |
| La pagina è vuota | Controlla la console del browser e che il comando sia stato eseguito nella cartella del progetto. |
| Stili Tailwind non applicati | Verifica che `vite.config.js` includa `tailwindcss()` e che `index.css` contenga `@import 'tailwindcss';`. |
| Badge di ricostruzione non compaiono | Il guasto deve essere impostato su un disco che abbia ancora una fonte valida: se l'array è `CRITICAL_FAILURE` i blocchi sono mostrati come persi. |
| Build con errori di import | Esegui `npm install` e poi `npm run build`; tutti gli import usano estensioni `.jsx`/`.js` esplicite. |

---

## 13. Licenza

Progetto didattico rilasciato con licenza **MIT**. Realizzato con React, Vite, Tailwind CSS e Lucide. Nessun dato personale o telemetry: funziona completamente offline dopo l'installazione.
