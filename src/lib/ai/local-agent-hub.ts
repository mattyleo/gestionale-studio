// src/lib/ai/local-agent-hub.ts
// Architettura Multi-Agente IA Locale dello Studio Dott. Antonio Tuzio
// Gestisce Agente Mastro, Sub-Agenti Specializzati, Ricerca RAG su tutta la Biblioteca Normativa,
// Apprendimento Continuo e Connettore Ollama Locale On-Premise.

import { prisma } from '@/lib/prisma'

export interface AgenteSpecializzato {
  id: string
  nome: string
  ruolo: string
  stato: 'ATTIVO' | 'IN_ADDESTRAMENTO' | 'PIANIFICATO'
  descrizione: string
  competenza: string
  versione: string
}

export const SQUADRA_AGENTI_STUDIO: AgenteSpecializzato[] = [
  {
    id: 'mastro',
    nome: 'Agente Mastro (Coordinatore Studio)',
    ruolo: 'Supervisore e Smistatore Compiti',
    stato: 'ATTIVO',
    descrizione: 'Coordina i flussi tra i sub-agenti specializzati, consulta la Biblioteca Normativa dello Studio e apprende le correzioni del Dottore.',
    competenza: 'Orchestrazione multi-agente, consultazione manuali PDF/Hard Disk, controllo errori e audit globale',
    versione: 'v2.0',
  },
  {
    id: 'contabilita',
    nome: 'Agente Contabilità & Registri IVA',
    ruolo: 'Specialista Prima Nota, CGN e Liquidazioni',
    stato: 'ATTIVO',
    descrizione: 'Classifica fatture attive/passive, applica i codici CGN/SDI, controlla protocolli progressivi, Reverse Charge (AR1/TD16) e Scritture NO IVA (Causale 899).',
    competenza: 'DPR 633/72, DPR 600/73 art. 18, Tabelle IVA CGN, Liquidazioni e Acconto IVA',
    versione: 'v2.0',
  },
  {
    id: 'paghe',
    nome: 'Agente Paghe, UNILAV & Formulari',
    ruolo: 'Specialista Lavoro, Contratti e Buste Paga',
    stato: 'ATTIVO',
    descrizione: 'Importa XML UNILAV, monitora scadenze tempo determinato, autocompila lettere dal Formulario dello studio e verifica buste paga/malattia incrociandole con i CCNL.',
    competenza: 'UNILAV/CO, D.Lgs. 104/2022 Trasparenza, Privacy Dipendenti GDPR, Verifica Cedolini',
    versione: 'v1.5',
  },
  {
    id: 'f24',
    nome: 'Agente F24 & Tributi',
    ruolo: 'Specialista Deleghe e Compensazioni',
    stato: 'ATTIVO',
    descrizione: 'Supporta il calcolo e il controllo dei codici tributo Erario (6001-6012, 6031-6033, 6013/6035, 6099, 1040), INPS, INAIL e compensazioni.',
    competenza: 'Codici Tributo AdE, Scadenzario Fiscale, Ravvedimento Operoso',
    versione: 'v1.2',
  },
  {
    id: 'dichiarativi',
    nome: 'Agente Dichiarativi (730 / 770 / Redditi)',
    ruolo: 'Specialista Modelli Fiscali & Quadri LM/RS/RG/RE',
    stato: 'ATTIVO',
    descrizione: 'Assiste il raccordo tra Piano dei Conti CGN e quadri dichiarativi (Quadro LM/RS forfettari, Quadro RG semplificate, Quadro RE professionisti, LIPE/VP).',
    competenza: 'TUIR, L. 190/2014, Quadri LM/RS/RG/RE/VP/VH, Modelli 730/770/Redditi',
    versione: 'v1.2',
  },
  {
    id: 'antiriciclaggio',
    nome: 'Agente Antiriciclaggio & Privacy (CNDCEC)',
    ruolo: 'Specialista Compliance Studio',
    stato: 'ATTIVO',
    descrizione: 'Monitora il profilo di rischio clienti D.Lgs. 231/2007, le scadenze dei documenti d\'identità e l\'autovalutazione annuale dello studio.',
    competenza: 'Regole Tecniche CNDCEC, D.Lgs. 231/2007, GDPR Reg. UE 2016/679',
    versione: 'v2.0',
  },
]

// ── 1. Apprendimento Continuo: Salva una correzione o regola impartita dal Dottore ──
export async function registraApprendimentoDottore(params: {
  tipo: string
  chiavePattern: string
  valoreRegola: Record<string, any>
  istruzioniCustom?: string
  creatoDa?: string
}) {
  const existing = await prisma.studioAiMemory.findFirst({
    where: {
      tipo: params.tipo,
      chiavePattern: { equals: params.chiavePattern.trim(), mode: 'insensitive' },
    },
  })

  if (existing) {
    return await prisma.studioAiMemory.update({
      where: { id: existing.id },
      data: {
        valoreRegola: params.valoreRegola,
        confermeConteggio: existing.confermeConteggio + 1,
        istruzioniCustom: params.istruzioniCustom || existing.istruzioniCustom,
        updatedAt: new Date(),
      },
    })
  }

  return await prisma.studioAiMemory.create({
    data: {
      tipo: params.tipo,
      chiavePattern: params.chiavePattern.trim(),
      valoreRegola: params.valoreRegola,
      confermeConteggio: 1,
      istruzioniCustom: params.istruzioniCustom || null,
      creatoDa: params.creatoDa || 'Dott. Antonio Tuzio',
    },
  })
}

export async function cercaMemoriaStudio(tipo: string, testoCercato: string) {
  const memorie = await prisma.studioAiMemory.findMany({
    where: { tipo },
    orderBy: { confermeConteggio: 'desc' },
    take: 50,
  })

  const testoLower = testoCercato.toLowerCase()
  for (const m of memorie) {
    if (testoLower.includes(m.chiavePattern.toLowerCase())) {
      return m
    }
  }
  return null
}

export async function elencoMemorieStudio(filtroTipo?: string) {
  const where: any = {}
  if (filtroTipo && filtroTipo !== 'TUTTI') {
    where.tipo = filtroTipo
  }
  return await prisma.studioAiMemory.findMany({
    where,
    orderBy: [
      { confermeConteggio: 'desc' },
      { updatedAt: 'desc' },
    ],
    take: 100,
  })
}

// Parole italiane comuni da ignorare nella ricerca RAG per centrare subito i termini fiscali reali
const STOPWORDS_IT = new Set([
  'come', 'cosa', 'dove', 'quando', 'quale', 'quali', 'perche', 'perché', 'quanto', 'quanti',
  'della', 'delle', 'degli', 'dello', 'nella', 'nelle', 'negli', 'nello', 'sulla', 'sulle',
  'questo', 'questa', 'questi', 'queste', 'quello', 'quella', 'quelli', 'quelle', 'sono',
  'essere', 'avere', 'faccio', 'fare', 'devo', 'posso', 'vuole', 'voglio', 'viene', 'vengono',
  'anche', 'solo', 'tutto', 'tutti', 'tutte', 'molto', 'poco', 'ogni', 'altro', 'altra',
  'altri', 'altre', 'dopo', 'prima', 'senza', 'sopra', 'sotto', 'verso', 'circa', 'tramite',
  'caso', 'modo', 'tipo', 'esempio', 'spiega', 'spiegami', 'dimmi', 'dottore', 'studio',
  'bisogna', 'occorre', 'serve', 'relativo', 'relativa', 'riguardo', 'secondo', 'norma',
])

// ── 2. Ricerca RAG Intelligente su TUTTA la Biblioteca Normativa & Manuali Studio ──
export async function cercaNellaNormativaStudio(
  quesito: string,
  limit = 3
): Promise<{ fonte: string; titolo: string; estratto: string; score: number }[]> {
  try {
    const rawWords = quesito
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù.\s-]/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOPWORDS_IT.has(w))

    // Mantieni codici brevi importanti (es. 899, 100, 300, a1, v1, n1..n7, f24, 730, tfr, iva, cgn, sdi, rs, lm, rg, re)
    const qWords = Array.from(
      new Set(
        rawWords.filter(
          (w) =>
            w.length >= 4 ||
            /^(iva|cgn|sdi|f24|tfr|p\.?iva|ccnl|inps|inail|td\d+|n\d(\.\d)?|[avcr]\d|ar1|ai1|as1|ad1|vs1|cv1|899|100|300|140|340|730|770|lm|rs|rg|re|vh|vp)$/.test(w)
        )
      )
    )

    if (qWords.length === 0) return []

    // Carica TUTTI i documenti attivi nella biblioteca (nessun limite artificiale a 20!)
    const docs = await prisma.studioKnowledgeDocument.findMany({
      where: { attivo: true },
      orderBy: { updatedAt: 'desc' },
    })

    const risultati: { fonte: string; titolo: string; estratto: string; score: number }[] = []

    for (const d of docs) {
      const testo = d.testoEstratto || ''
      if (!testo) continue
      // Salta eventuali documenti con testo binario PDF corrotto (verranno riparati automaticamente)
      if (testo.trimStart().startsWith('%PDF-')) continue
      const testoLower = testo.toLowerCase()
      const titoloLower = (d.titolo || '').toLowerCase()

      // Calcola quante parole chiave distinte compaiono nel documento
      const paroleTrovate = qWords.filter((w) => testoLower.includes(w) || titoloLower.includes(w))
      if (paroleTrovate.length === 0) continue

      // Cerca la finestra di testo (circa 650 caratteri) con la MASSIMA densità di parole chiave del quesito!
      const windowSize = 650
      const step = 250
      let bestWinScore = -1
      let bestStart = 0

      // Per documenti molto lunghi (> 80.000 caratteri), salta direttamente intorno alle occorrenze delle parole più specifiche
      const paroleOrdinate = [...paroleTrovate].sort((a, b) => b.length - a.length)
      if (testo.length > 80000) {
        const candidati: number[] = []
        for (const pw of paroleOrdinate.slice(0, 3)) {
          let pos = testoLower.indexOf(pw)
          let count = 0
          while (pos !== -1 && count < 15) {
            candidati.push(Math.max(0, pos - 200))
            pos = testoLower.indexOf(pw, pos + 500)
            count++
          }
        }
        for (const start of candidati) {
          const chunk = testoLower.slice(start, start + windowSize)
          let s = 0
          for (const w of qWords) {
            if (chunk.includes(w)) s += w.length >= 5 ? 4 : 2
          }
          if (s > bestWinScore) {
            bestWinScore = s
            bestStart = start
          }
        }
      } else {
        for (let start = 0; start < testo.length; start += step) {
          const chunk = testoLower.slice(start, start + windowSize)
          let s = 0
          for (const w of qWords) {
            if (chunk.includes(w)) s += w.length >= 5 ? 4 : 2
          }
          if (s > bestWinScore) {
            bestWinScore = s
            bestStart = start
          }
        }
      }

      // Bonus per match nel titolo
      let titleBonus = 0
      for (const w of qWords) {
        if (titoloLower.includes(w)) titleBonus += 4
      }

      const totalScore = bestWinScore + titleBonus + paroleTrovate.length * 2
      if (totalScore > 0) {
        const snippet = testo
          .slice(bestStart, Math.min(testo.length, bestStart + windowSize))
          .replace(/\s+/g, ' ')
          .trim()

        risultati.push({
          fonte: d.fonte || 'Studio Tuzio',
          titolo: d.titolo,
          estratto: snippet,
          score: totalScore,
        })
      }
    }

    risultati.sort((a, b) => b.score - a.score)
    return risultati.slice(0, limit)
  } catch (err) {
    console.warn('Errore ricerca RAG normativa:', err)
    return []
  }
}

// Helper: verifica velocemente (400ms) se Ollama è attivo e quale modello ha installato
async function rilevaModelloOllama(baseUrl: string, preferredModel: string): Promise<string | null> {
  try {
    const controller = new AbortController()
    const t = setTimeout(() => controller.abort(), 500)
    const tagsUrl = baseUrl.replace(/\/api\/generate\/?$/, '/api/tags')
    const res = await fetch(tagsUrl, { signal: controller.signal })
    clearTimeout(t)
    if (!res.ok) return null
    const data = await res.json()
    const models: string[] = (data?.models || []).map((m: any) => m.name).filter(Boolean)
    if (models.length === 0) return null
    if (models.some((m) => m === preferredModel || m.startsWith(preferredModel.split(':')[0]))) {
      return models.find((m) => m === preferredModel || m.startsWith(preferredModel.split(':')[0])) || models[0]
    }
    return models[0]
  } catch {
    return null
  }
}

// ── 3. Connettore IA Locale (Ollama On-Premise) con Motore Contabile/Fiscale & RAG Completo ──
export async function interrogaIaLocale(
  prompt: string,
  contesto?: string
): Promise<{ risposta: string; motore: 'OLLAMA_LOCALE' | 'MOTORE_DETERMINISTICO_STUDIO'; fonti?: string[] }> {
  const endpointLocale = process.env.LOCAL_AI_URL || process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/api/generate'
  const modelloPreferito = process.env.LOCAL_AI_MODEL || process.env.OLLAMA_MODEL || 'llama3'

  // 1. Ricerca RAG su TUTTA la Biblioteca Normativa & Manuali caricati dal Dottore
  const normativiPertinenti = await cercaNellaNormativaStudio(prompt, 3)

  // 2. Controlla anche le Regole/Memorie insegnate dal Dottore
  const tutteMemorie = await prisma.studioAiMemory.findMany({ orderBy: { confermeConteggio: 'desc' }, take: 50 }).catch(() => [])
  const qLower = prompt.toLowerCase()
  const memorieMatch = tutteMemorie.filter((m) => qLower.includes(m.chiavePattern.toLowerCase()))

  let contestoNormativo = contesto || 'Studio Commercialista e Consulenza del Lavoro Dott. Antonio Tuzio'
  const fontiTrovate: string[] = []

  if (memorieMatch.length > 0) {
    const memStr = memorieMatch
      .map((m) => `[REGOLA APPRESA DALLO STUDIO per "${m.chiavePattern}"]: ${m.istruzioniCustom || JSON.stringify(m.valoreRegola)}`)
      .join('\n')
    contestoNormativo += `\n\nREGOLE PERSONALIZZATE INSEGNATE DAL DOTTORE:\n${memStr}`
  }

  if (normativiPertinenti.length > 0) {
    const estrattiStr = normativiPertinenti
      .map((n) => {
        fontiTrovate.push(`${n.titolo} (${n.fonte})`)
        return `[DOCUMENTO STUDIO: "${n.titolo}" — Fonte: ${n.fonte}]\n"${n.estratto}"`
      })
      .join('\n\n')
    contestoNormativo += `\n\nDOCUMENTI E MANUALI CARICATI DAL DOTTORE:\n${estrattiStr}`
  }

  // 3. Se Ollama è attivo in locale, invia la richiesta con timeout ampio (45s) così non si interrompe mai!
  const modelloAttivo = await rilevaModelloOllama(endpointLocale, modelloPreferito)
  if (modelloAttivo) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 45000)

      const res = await fetch(endpointLocale, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelloAttivo,
          prompt: `Sei l'Agente Mastro Fiscale e Contabile dello Studio del Dott. Antonio Tuzio (software CGN, normativa italiana DPR 633/72, TUIR, L. 190/2014, DPR 600/73, CCNL/Paghe).
Rispondi in modo chiaro, concreto e operativo in italiano, indicando causali CGN, conti Dare/Avere, registri IVA e articoli di legge, basandoti prioritariamente sui documenti caricati dal Dottore qui sotto.

CONTESTO E DOCUMENTI DELLO STUDIO:
${contestoNormativo}

DOMANDA DEL DOTTORE:
${prompt}`,
          stream: false,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (res.ok) {
        const data = await res.json()
        if (data?.response?.trim()) {
          return {
            risposta: data.response.trim(),
            motore: 'OLLAMA_LOCALE',
            fonti: fontiTrovate.length > 0 ? fontiTrovate : undefined,
          }
        }
      }
    } catch (_e) {
      // Fallback al motore deterministico + RAG
    }
  }

  // 4. Motore Esperto Deterministico + Sintesi diretta dai Manuali caricati dal Dottore
  const parti: string[] = []

  if (memorieMatch.length > 0) {
    parti.push(
      `📌 Regola personalizzata dello Studio trovata per "${memorieMatch[0].chiavePattern}":\n${memorieMatch[0].istruzioniCustom || JSON.stringify(memorieMatch[0].valoreRegola)}`
    )
  }

  const rispostaEsperta = elaboraRispostaEsperta(prompt)
  if (rispostaEsperta) {
    parti.push(rispostaEsperta)
  }

  if (normativiPertinenti.length > 0) {
    const blocchiRag = normativiPertinenti
      .map((n, idx) => `${idx + 1}. "${n.titolo}" (${n.fonte}):\n«...${n.estratto}...»`)
      .join('\n\n')
    parti.push(`📚 Estratti pertinenti trovati nella documentazione caricata dallo Studio:\n\n${blocchiRag}`)
  }

  if (parti.length === 0) {
    parti.push(
      `Non ho trovato un riferimento esatto nei manuali attualmente caricati per "${prompt}".\n\nPuoi:\n• Riformulare la domanda includendo parole chiave più specifiche (es. codice CGN, causale, articolo DPR 633/72, CCNL o tipologia di operazione);\n• Caricare il manuale/circolare di riferimento nella scheda "Biblioteca Normativa & Manuali PDF" (o indicizzare la cartella dell'hard disk esterno).`
    )
  }

  return {
    risposta: parti.join('\n\n'),
    motore: 'MOTORE_DETERMINISTICO_STUDIO',
    fonti: fontiTrovate.length > 0 ? fontiTrovate : undefined,
  }
}

function elaboraRispostaEsperta(quesito: string): string | null {
  const q = quesito.toLowerCase()

  // 1. Registrazione Fattura di Acquisto Merci / Materie Prime / Fornitori
  if (
    (q.includes('fattur') || q.includes('registr') || q.includes('acquist')) &&
    (q.includes('merc') || q.includes('materie') || q.includes('beni') || q.includes('fornitor')) &&
    !q.includes('vendit') &&
    !q.includes('emess') &&
    !q.includes('reverse')
  ) {
    return `Agente Contabilità — Registrazione Fattura di Acquisto Merci (Art. 25 DPR 633/72 & Prassi CGN):
• Registro IVA: A1 (Acquisti Ordinari Nazionali) con Protocollo progressivo automatico obbligatorio.
• Causale CGN: 100 (Fattura di acquisto).
• Data Registrazione: deve essere uguale o posteriore alla Data ricezione SdI e alla Data documento (controllo bloccante). Le fatture ricevute entro il 15 del mese successivo possono confluire nella liquidazione del mese precedente (salvo operazioni a cavallo d'anno dicembre/gennaio).
• Scrittura in Partita Doppia:
  - DARE: 30.01.01 / 30010.1 "Acquisti merci e materie prime" (Imponibile)
  - DARE: 10.04.01 / 16310.1 "Erario c/IVA a credito (IVA c/acquisti)" (Imposta IVA es. 22%, 10% o 4%)
  - AVERE: 20.01.01 "Debiti v/Fornitori" (Totale fattura)
• Regime Forfettario: si registra comunque con Causale 100 e codice IVA FORF (IVA indetraibile al 100% sommata al costo) sul conto 30010.1 / 30060.1 per alimentare il rigo RS376 del Quadro RS (rileva solo se pagata con causale 810PAF).`
  }

  // 2. Registrazione Fattura di Vendita / Emessa
  if ((q.includes('fattur') || q.includes('registr')) && (q.includes('vendit') || q.includes('emess') || q.includes('attiv') || q.includes('client'))) {
    return `Agente Contabilità — Registrazione Fattura di Vendita (Art. 23 DPR 633/72 & Prassi CGN):
• Registro IVA: V1 (Registro Vendite Ordinario) — oppure V2 per vendite intracomunitarie (art. 41 D.L. 331/93, Natura N3.2).
• Causale CGN: 300 (Fattura di vendita) oppure 300RIT per agenti/ritenute.
• Termini: fatture immediate emesse entro 12 giorni e annotate entro il 15 del mese successivo; fatture differite (con DDT) entro il 15 del mese successivo.
• Scrittura in Partita Doppia:
  - DARE: 10.03.01 "Crediti v/Clienti" (Totale fattura)
  - AVERE: 40.01.01 / 40010.1 "Merci c/vendite" o 40110.1 "Prestazioni di servizi" (Imponibile)
  - AVERE: 20.02.01 / 27310.1 "Erario c/IVA a debito (IVA c/vendite)" (Imposta IVA)
• Per Forfettari: Causale 300 con codice FORF (Natura N2.2), zero IVA; rileva ai fini del Quadro LM (rigo LM22) solo dopo chiusura partita con causale 820INC.`
  }

  // 3. Nota di Credito / Variazione
  if (q.includes('nota di credito') || q.includes('note di credito') || q.includes('variazione') || q.includes('storno') || q.includes('art. 26') || q.includes('art 26')) {
    return `Agente Contabilità — Registrazione Nota di Credito / Variazione (Art. 26 DPR 633/72):
• Nota di credito ricevuta (Acquisti): Registro A1, Causale CGN 140 (o 150REV se Reverse Charge), stesso codice IVA della fattura originaria per rettificare costo e IVA a credito.
• Nota di credito emessa (Vendite): Registro V1, Causale CGN 340 (o 340RIT), stesso codice IVA originario per stornare ricavo e IVA a debito nel periodo.`
  }

  // 4. Reverse Charge / TD16 / TD17 / TD18 / N6
  if (q.includes('reverse') || q.includes('inversione') || q.includes('td16') || q.includes('td17') || q.includes('td18') || q.includes('n6') || q.includes('pulizi') || q.includes('subappalt')) {
    return `Agente Contabilità — Reverse Charge & Autofatture Elettroniche (Art. 17 c. 6 / Art. 74 DPR 633/72):
• Nature SDI: N6.1 (rottami), N6.3 (subappalto edile), N6.7 (pulizie, demolizione, installazione impianti su edifici).
• Integrazione SdI: TD16 per reverse interno (N6), TD17 per servizi esteri (N2.1), TD18 per acquisti intracomunitari (N3.2).
• Registrazione in CGN:
  - Metodo Semplificato: Causale 120REV su sezionale dedicato AR1 (Acquisti Reverse Charge) — calcola debito e credito IVA in automatico in liquidazione.
  - Metodo Ordinario (doppia annotazione): Causale 130IFR che annota sia su Acquisti (IVA credito) sia su Vendite/VS1 (IVA debito tramite conto transitorio 80065.1), azzerando l'effetto finanziario.`
  }

  // 5. Regime Forfettario / Bollo 2€ / Quadro LM / RS
  if (q.includes('forfet') || q.includes('bollo') || q.includes('lm22') || q.includes('rs37') || q.includes('n2.2')) {
    return `Agente Fiscale — Gestione Regime Forfetario (L. 190/2014 & Prassi CGN):
• Parametri: Periodicità IVA "Annuale senza Dichiarazione", Regime "Forfetario", esente IRAP.
• Fatture attive: Causale 300 (o 300RIT per Enasarco), Codice IVA FORF (Natura N2.2).
• Bollo 2€ riaddebitato: Interpello AdE 428/2022 e 911-894/2022 → concorre al reddito e alla soglia 85.000€, va codificato con Natura N2.2 (FORF) e MAI con N1 ex art. 15.
• Principio di Cassa: i ricavi confluiscono nel Quadro LM (LM22) solo se la partita cliente è chiusa con 820INC; gli acquisti alimentano il Quadro RS (RS371–RS382) solo se pagati (810PAF). Per parcelle con cassa 4%, usare conto 31797.1 per lo scorporo automatico.`
  }

  // 6. Scritture NO IVA / Causale 899 / Paghe / INPS / INAIL / Assicurazioni
  if (q.includes('no iva') || q.includes('899') || q.includes('stipend') || q.includes('buste paga') || q.includes('inail') || q.includes('assicuraz')) {
    return `Agente Contabilità — Scritture "NO IVA" in Contabilità Semplificata (Art. 18 DPR 600/73 & Art. 66 TUIR):
• I costi non rilevanti ai fini IVA (paghe dipendenti, contributi INPS, premi INAIL, assicurazioni, spese bancarie, scritture di fine anno) vanno annotati e protocollati nel Registro Acquisti A1 per essere fiscalmente deducibili nel Quadro RG.
• Configurazione: Causale 899 (Costo generico) oppure 850SSC per salari/contributi mensili; Codice IVA "NO_IVA" (o ESCL_IVA / Fuori campo, aliquota 0%); Anagrafica fittizia "Fornitori Non IVA" (o "Annotazione NO IVA", conto mastro 25999.1).`
  }

  // 7. Liquidazione IVA / Acconto IVA / LIPE / Tributi F24
  if (q.includes('liquidazion') || q.includes('acconto iva') || q.includes('6013') || q.includes('6035') || q.includes('6099') || q.includes('lipe') || q.includes('f24') || q.includes('tribut')) {
    return `Agente F24 & Liquidazioni IVA (DPR 633/72 & L. 405/1990):
• Liquidazioni periodiche: Mensili entro il 16 del mese successivo (tributi 6001–6012, senza interessi); Trimestrali entro il 16 del 2° mese successivo (tributi 6031, 6032, 6033 con maggiorazione 1%; IV trim. a saldo annuale).
• Acconto IVA (scadenza 27 Dicembre): 3 metodi — Storico (88% anno prec.), Previsionale (88% stimato), Effettivo/Analitico (100% operazioni al 20/12). Non dovuto se inferiore a € 103,29. Codici tributo: 6013 (Mensili), 6035 (Trimestrali).
• Saldo/Credito Annuale: codice tributo 6099 (visto di conformità o esonero ISA per compensazione orizzontale > € 5.000).`
  }

  // 8. Principio di Cassa vs Presunzione (Art. 18 c. 5)
  if (q.includes('cassa') || q.includes('presunzion') || q.includes('820inc') || q.includes('810paf') || q.includes('art. 18') || q.includes('art 18')) {
    return `Agente Contabilità — Principio di Cassa Reale vs Regime di Presunzione (Art. 18 c. 5 DPR 600/73):
• Cassa Reale (Forfettari, Professionisti art. 54 TUIR, Semplificate ordinarie): ricavi e costi rilevano solo all'effettivo incasso/pagamento tramite Incassi/Pagamenti veloci (820INC, 810PAF, 840POS).
• Cassa Virtuale / Presunzione (Art. 18 c. 5 — solo Imprese Semplificate, vincolo triennale): i ricavi e i costi si presumono incassati e pagati alla Data di Registrazione sul registro IVA, esonerando dalla tenuta dei registri incassi/pagamenti (rimangono dovute le scritture NO IVA causale 899 per i costi senza IVA).`
  }

  // 9. Split Payment
  if (q.includes('split payment') || q.includes('scissione') || q.includes('17-ter') || q.includes('130ifs')) {
    return `Agente Contabilità — Split Payment (Art. 17-ter DPR 633/72):
• Fatture emesse verso P.A.: Causale 300, Codici CGN A17T04 / A17T10 / A17T22. L'IVA è esposta ma scorporata dal debito di liquidazione (conto 27317.1 - IVA split payment) perché versata direttamente dall'ente pubblico.
• Acquisti in Split Payment: Causale 130IFS / 130ISR, Codici A17T04A–A17T22A, con versamento IVA all'Erario tramite F24.`
  }

  // 10. Protocolli / Registri IVA / Stampa
  if (q.includes('protocoll') || q.includes('registr') && q.includes('iva') || q.includes('buchi') || q.includes('rinumer')) {
    return `Agente Contabilità — Registri IVA e Regole Protocolli (Artt. 23, 25, 39 DPR 633/72):
• Registri predisposti automaticamente: Acquisti (A1, AS1, AI1, AR1, AD1), Vendite (V1, V2, VS1), Corrispettivi (C1, CV1), Riepilogativo (R1).
• Il Protocollo è obbligatorio per l'ordinamento progressivo nella stampa fiscale (numerazione Anno/Pagina). Eventuali salti o buchi di protocollo si correggono con il comando "Modifica Protocolli" nel tab Contabilità.`
  }

  // 11. Malattia / Paghe / UNILAV / Contratti / Ferie / TFR
  if (q.includes('malatt') || q.includes('carenz') || q.includes('unilav') || q.includes('assunzion') || q.includes('trasparenz') || q.includes('busta paga') || q.includes('cedolin')) {
    return `Agente Paghe & Lavoro — Gestione Dipendenti, UNILAV e Malattia:
• Malattia: i primi 3 giorni sono di carenza (retribuiti dal datore secondo il CCNL applicato); dal 4° al 20° giorno indennità INPS al 50%, dal 21° giorno al 66,66% (con eventuale integrazione ditta e lordizzazione prevista dal CCNL).
• Nel tab "Paghe & Dipendenti" dell'azienda puoi importare l'XML UNILAV, verificare le buste paga PDF con "Verifica Busta Paga IA" e generare la Lettera di Assunzione con allegati automatici Decreto Trasparenza (D.Lgs. 104/2022) e Privacy GDPR.`
  }

  // 12. Dichiarativi 730 / 770 / Redditi
  if (q.includes('730') || q.includes('740') || q.includes('750') || q.includes('770') || q.includes('redditi') || q.includes('dichiaraz')) {
    return `Agente Dichiarativi — Modelli 730, Redditi PF/SP/SC e 770:
• Modello 730: dipendenti e pensionati con conguaglio diretto in busta paga/pensione.
• Modello Redditi: Quadro LM/RS per forfettari, Quadro RG per imprese semplificate, Quadro RF per ordinarie, Quadro RE per professionisti.
• Modello 770: riepilogo delle ritenute operate dai sostituti d'imposta (codici 1040/1001) in raccordo con le Certificazioni Uniche (CU) e le deleghe F24.`
  }

  // 13. Codici Natura SDI (N1..N7) / Esenti / Esclusi
  if (q.includes('natura') || /\bn[1-7](\.\d)?\b/.test(q) || q.includes('esclus') || q.includes('esent') || q.includes('non imponibil')) {
    return `Agente Contabilità — Codici Natura SDI & Raccordo CGN (Tracciato XML 1.6+):
• N1: Escluse ex art. 15 (A1501 mora, A1503 rimborsi spese anticipate documentate).
• N2.1: Non soggette per carenza territorialità artt. 7–7-septies (A07T, A07T1).
• N2.2: Non soggette altri casi / Forfettari (FORF, MIN, FCI, bollo 2€ forfettari).
• N3.1–N3.6: Non imponibili (N3.1 esportazioni A0801A, N3.2 cessioni intra D41, N3.5 dichiarazione d'intento A0801C).
• N4: Esenti art. 10 (A1001 finanziari, A1002 assicurazioni, A1018 prestazioni sanitarie).
• N5: Regime del margine / Agenzie viaggio (DL41A, A74TER).
• N6.1–N6.9: Inversione contabile Reverse Charge (N6.3 subappalti A1706A, N6.7 pulizie/impianti A1706AT).
Nota: inviare una macro-natura generica (es. N2, N3 o N6 senza sottocodice) provoca lo scarto SdI con errore 00445.`
  }

  return null
}
