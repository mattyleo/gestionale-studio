// src/lib/riclassifica-fiscale.ts
// Motore di Riclassificazione Automatica dal Conto Economico Civilistico ai Quadri Dichiarativi
// (Quadro RG Semplificati, Quadro LM Forfettari, Quadro RE Professionisti, Quadro RF Ordinari)
// e al Prospetto Contabile ISA (Quadro F Imprese / Quadro G Professionisti).
// Matematica deterministica al centesimo con tracciabilità di ogni conto sorgente.

import { trovaCausaleContabile } from './causali-contabili'

export interface VoceContoEconomico {
  codiceConto: string
  nomeConto: string
  sezione: 'RICAVI' | 'COSTI'
  importo: number
  numeroMovimenti: number
}

export interface RigoDichiarativo {
  rigo: string
  descrizione: string
  importo: number
  contiCollegati: string[]
  notaFiscale?: string
  evidenzia?: boolean
}

export interface RisultatoRiclassificaFiscale {
  azienda: {
    id: string
    ragioneSociale: string
    partitaIva?: string | null
    codiceFiscale?: string | null
    codiceAteco?: string | null
    descrizioneAteco?: string | null
    regimeContabile: string
    coefficienteRedditivita: number
  }
  anno: number
  quadroPrincipale: 'RG' | 'LM' | 'RE' | 'RF'
  titoloQuadroPrincipale: string
  quadroIsa: 'F' | 'G' | 'ESCLUSO_FORFETTARIO'
  titoloQuadroIsa: string
  contoEconomico: {
    ricavi: VoceContoEconomico[]
    costi: VoceContoEconomico[]
    totaleRicavi: number
    totaleCosti: number
    risultatoCivilistico: number
  }
  righiDichiarativi: RigoDichiarativo[]
  righiIsa: RigoDichiarativo[]
  avvisiFiscali: string[]
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/** Calcola il coefficiente di redditività forfettario (L. 190/2014 Allegato 4) dal codice ATECO */
export function stimaCoefficienteForfettario(codiceAteco?: string | null): number {
  if (!codiceAteco) return 78
  const clean = codiceAteco.trim()
  const parts = clean.split('.')
  const div = parseInt(parts[0] || '0', 10)
  const grp = parseInt(parts[1] || '0', 10)
  if (div === 10 || div === 11 || div === 45 || div === 55 || div === 56) return 40
  if (div === 46) return grp === 1 ? 62 : 40
  if (div === 47) {
    if (clean.startsWith('47.82') || clean.startsWith('47.89')) return 54
    return 40
  }
  if (div === 41 || div === 42 || div === 43 || div === 68) return 86
  if ([64, 65, 66, 69, 70, 71, 72, 73, 74, 75, 85, 86, 87, 88].includes(div)) return 78
  return 67
}

type BucketCosto =
  | 'MERCI_MATERIE'
  | 'PERSONALE_INPS_INAIL'
  | 'SERVIZI_CONSULENZE'
  | 'CARBURANTI_AUTO'
  | 'AMMORTAMENTI'
  | 'ALTRI_COSTI'

function classificaContoCosto(codice: string, nome: string): BucketCosto {
  const txt = `${codice} ${nome}`.toLowerCase()
  if (
    txt.includes('stipend') ||
    txt.includes('salari') ||
    txt.includes('buste paga') ||
    txt.includes('personale') ||
    txt.includes('inps') ||
    txt.includes('inail') ||
    txt.includes('tfr') ||
    txt.includes('contribut')
  ) {
    return 'PERSONALE_INPS_INAIL'
  }
  if (txt.includes('ammortament')) {
    return 'AMMORTAMENTI'
  }
  if (txt.includes('carburant') || txt.includes('automezz') || txt.includes('autovettur') || txt.includes('benzina')) {
    return 'CARBURANTI_AUTO'
  }
  if (
    txt.includes('consulenz') ||
    txt.includes('serviz') ||
    txt.includes('profession') ||
    txt.includes('compensi') ||
    txt.includes('provvigion') ||
    txt.includes('utenze') ||
    txt.includes('affitt') ||
    txt.includes('locazion') ||
    txt.includes('assicuraz') ||
    txt.includes('polizz') ||
    txt.includes('pulizi') ||
    txt.includes('subappalt') ||
    txt.includes('telef')
  ) {
    return 'SERVIZI_CONSULENZE'
  }
  if (
    txt.includes('merci') ||
    txt.includes('materie') ||
    txt.includes('acquisto') ||
    txt.includes('acquisti') ||
    txt.includes('prodott') ||
    txt.includes('dogan') ||
    txt.includes('intra')
  ) {
    return 'MERCI_MATERIE'
  }
  return 'ALTRI_COSTI'
}

export function calcolaRiclassificaFiscale(params: {
  azienda: {
    id: string
    ragioneSociale: string
    partitaIva?: string | null
    codiceFiscale?: string | null
    codiceAteco?: string | null
    descrizioneAteco?: string | null
    regimeContabile?: string | null
  }
  anno: number
  entries: Array<{
    descrizione: string
    contoDareCodice?: string | null
    contoDareNome?: string | null
    contoAvereCodice?: string | null
    contoAvereNome?: string | null
    importoDare: any
    importoAvere: any
    tipoRegistro?: string | null
    registroCodice?: string | null
    causaleCodice?: string | null
    segnoIva?: number | null
    isScritturaNoIva?: boolean | null
    scritturaGemellaId?: string | null
  }>
  invoices: Array<{
    numero?: string | number | null
    imponibile: any
    dataDocumento?: Date | null
  }>
  coefficienteOverride?: number | null
}): RisultatoRiclassificaFiscale {
  const { azienda, anno, entries, invoices } = params
  const regime = (azienda.regimeContabile || 'SEMPLIFICATO').toUpperCase()
  const coeff =
    params.coefficienteOverride != null && params.coefficienteOverride > 0
      ? params.coefficienteOverride
      : stimaCoefficienteForfettario(azienda.codiceAteco)

  const mappaRicavi = new Map<string, VoceContoEconomico>()
  const mappaCosti = new Map<string, VoceContoEconomico>()
  const avvisiFiscali: string[] = []

  const aggiungiVoce = (
    mappa: Map<string, VoceContoEconomico>,
    sezione: 'RICAVI' | 'COSTI',
    codice: string,
    nome: string,
    importo: number
  ) => {
    if (Math.abs(importo) < 0.005) return
    const key = `${codice}::${nome}`
    const prev = mappa.get(key)
    if (prev) {
      prev.importo = round2(prev.importo + importo)
      prev.numeroMovimenti += 1
    } else {
      mappa.set(key, {
        codiceConto: codice,
        nomeConto: nome,
        sezione,
        importo: round2(importo),
        numeroMovimenti: 1,
      })
    }
  }

  // 1. Fatture Emesse del Gestionale (anno selezionato)
  for (const inv of invoices) {
    const annoInv = inv.dataDocumento ? new Date(inv.dataDocumento).getFullYear() : anno
    if (annoInv !== anno) continue
    const imp = Number(inv.imponibile || 0)
    if (imp > 0) {
      aggiungiVoce(mappaRicavi, 'RICAVI', '3010', 'Ricavi / Compensi da Fatture Emesse', imp)
    }
  }

  // 2. Scritture di Prima Nota / Registri IVA dell'anno
  let contributiInpsVersatiF24 = 0
  let compensiTerziForfettario = 0
  let flagCarburantiRilevati = false
  let flagReverseChargeRilevato = false

  for (const e of entries) {
    const reg = (e.registroCodice || '').toUpperCase()
    const causale = trovaCausaleContabile(e.causaleCodice)

    // Escludi scritture gemelle di pura integrazione IVA (V2 / NCV1 generate automaticamente da RC/Intra/Split)
    // per non duplicare i ricavi nel Conto Economico!
    if (
      e.scritturaGemellaId &&
      (reg === 'V2' || reg === 'NCV1') &&
      (e.descrizione.startsWith('[Integrazione') || e.descrizione.startsWith('[Storno Gemello'))
    ) {
      flagReverseChargeRilevato = true
      continue
    }

    // Movimenti puramente finanziari (chiusura partite): non sono ricavi/costi ma traccia F24 INPS per Forfettari (LM35)
    if (causale?.categoria === 'FINANZIARIE') {
      if (causale.codice === 'FIN-F24') {
        const descL = (e.descrizione || '').toLowerCase()
        if (descL.includes('inps') || descL.includes('previdenz') || descL.includes('contribut')) {
          contributiInpsVersatiF24 = round2(contributiInpsVersatiF24 + Math.abs(Number(e.importoDare || e.importoAvere || 0)))
        }
      }
      continue
    }

    const segno =
      e.segnoIva === -1 || reg === 'NCA1' || reg === 'NCV1' || causale?.segnoIva === -1 ? -1 : 1
    const impDare = Math.abs(Number(e.importoDare || 0))
    const impAvere = Math.abs(Number(e.importoAvere || 0))

    const isAcquisto = reg === 'NCA1' || e.tipoRegistro === 'ACQUISTI' || reg.startsWith('A')
    const isVendita =
      reg === 'NCV1' ||
      e.tipoRegistro === 'VENDITE' ||
      e.tipoRegistro === 'CORRISPETTIVI' ||
      reg.startsWith('V') ||
      reg.startsWith('C')

    if (isAcquisto) {
      const importo = (impDare || impAvere) * segno
      const cod = e.contoDareCodice || (segno === -1 ? '4090' : '4010')
      const nome =
        e.contoDareNome ||
        (segno === -1 ? 'Resi, abbuoni e rettifiche su acquisti (NCA1)' : 'Acquisti merci, servizi e spese generali')
      aggiungiVoce(mappaCosti, 'COSTI', cod, nome, importo)

      if (causale?.codice === 'ACQ-FORF') {
        compensiTerziForfettario = round2(compensiTerziForfettario + importo)
      }
      if (causale?.codice === 'ACQ-CARB' || `${cod} ${nome} ${e.descrizione}`.toLowerCase().includes('carburant')) {
        flagCarburantiRilevati = true
      }
    } else if (isVendita) {
      // Evita doppione se è fattura su corrispettivi (VEN-CORR ha segnoIva 0)
      if (causale?.codice === 'VEN-CORR') continue
      const importo = (impAvere || impDare) * segno
      const cod = e.contoAvereCodice || (segno === -1 ? '3090' : '3010')
      const nome =
        e.contoAvereNome ||
        (segno === -1 ? 'Resi, abbuoni e rettifiche su vendite (NCV1)' : 'Ricavi vendite, prestazioni e corrispettivi')
      aggiungiVoce(mappaRicavi, 'RICAVI', cod, nome, importo)
    }
  }

  const ricavi = Array.from(mappaRicavi.values()).sort((a, b) => a.codiceConto.localeCompare(b.codiceConto))
  const costi = Array.from(mappaCosti.values()).sort((a, b) => a.codiceConto.localeCompare(b.codiceConto))

  const totaleRicavi = round2(ricavi.reduce((s, v) => s + v.importo, 0))
  const totaleCosti = round2(costi.reduce((s, v) => s + v.importo, 0))
  const risultatoCivilistico = round2(totaleRicavi - totaleCosti)

  // Raggruppamento analitico costi per bucket fiscale
  const buckets: Record<BucketCosto, { totale: number; conti: string[] }> = {
    MERCI_MATERIE: { totale: 0, conti: [] },
    PERSONALE_INPS_INAIL: { totale: 0, conti: [] },
    SERVIZI_CONSULENZE: { totale: 0, conti: [] },
    CARBURANTI_AUTO: { totale: 0, conti: [] },
    AMMORTAMENTI: { totale: 0, conti: [] },
    ALTRI_COSTI: { totale: 0, conti: [] },
  }

  for (const c of costi) {
    const b = classificaContoCosto(c.codiceConto, c.nomeConto)
    buckets[b].totale = round2(buckets[b].totale + c.importo)
    buckets[b].conti.push(`${c.codiceConto} ${c.nomeConto} (€ ${c.importo.toFixed(2)})`)
  }

  const contiRicaviList = ricavi.map((r) => `${r.codiceConto} ${r.nomeConto} (€ ${r.importo.toFixed(2)})`)

  // Avvisi fiscali mirati
  if (flagCarburantiRilevati && regime !== 'FORFETTARIO') {
    avvisiFiscali.push(
      'Rilevati costi carburanti/automezzi: verificare la percentuale di deducibilità fiscale ai sensi dell\'art. 164 TUIR (20% autovetture, 80% agenti, 100% autocarri/strumentali).'
    )
  }
  if (flagReverseChargeRilevato) {
    avvisiFiscali.push(
      'Scritture gemelle di integrazione IVA (Reverse Charge / Intra-UE / Split Payment) automaticamente neutralizzate dal Conto Economico per evitare duplicazioni di ricavi.'
    )
  }
  if (regime === 'FORFETTARIO') {
    avvisiFiscali.push(
      'Regime Forfettario (L. 190/2014): applicare il principio di CASSA PURO — verificare che tutti i ricavi in LM22 corrispondano a fatture effettivamente incassate nell\'anno ' + anno + '.'
    )
  } else if (regime === 'SEMPLIFICATO') {
    avvisiFiscali.push(
      'Impresa in Contabilità Semplificata (art. 66 TUIR): verificare l\'opzione cassa reale vs presunzione registri IVA (art. 18 c. 5 DPR 600/73) prima del riporto definitivo in Quadro RG.'
    )
  } else if (regime === 'PROFESSIONISTI') {
    avvisiFiscali.push(
      'Lavoro Autonomo (Quadro RE): verificare l\'effettivo incasso/pagamento per principio di cassa (art. 54 TUIR) e il raccordo delle ritenute subite con le CU ricevute.'
    )
  }

  // 3. Costruzione Quadro Dichiarativo + Prospetto ISA in base al Regime
  let quadroPrincipale: 'RG' | 'LM' | 'RE' | 'RF' = 'RG'
  let titoloQuadroPrincipale = 'Quadro RG — Redditi di Impresa in Regime di Contabilità Semplificata'
  let quadroIsa: 'F' | 'G' | 'ESCLUSO_FORFETTARIO' = 'F'
  let titoloQuadroIsa = 'Prospetto Contabile ISA — Quadro F (Elementi Contabili Imprese)'
  let righiDichiarativi: RigoDichiarativo[] = []
  let righiIsa: RigoDichiarativo[] = []

  if (regime === 'FORFETTARIO') {
    quadroPrincipale = 'LM'
    titoloQuadroPrincipale = 'Quadro LM (Sez. II) — Regime Forfettario L. 190/2014'
    quadroIsa = 'ESCLUSO_FORFETTARIO'
    titoloQuadroIsa = 'ISA — Soggetto Escluso (Codice causa esclusione ISA: 1 — Regime Forfettario)'

    const redditoLordo = round2((totaleRicavi * coeff) / 100)
    const redditoNetto = round2(Math.max(0, redditoLordo - contributiInpsVersatiF24))
    const imposta15 = round2(redditoNetto * 0.15)
    const imposta5 = round2(redditoNetto * 0.05)

    righiDichiarativi = [
      {
        rigo: 'LM21',
        descrizione: `Codice attività ATECO: ${azienda.codiceAteco || 'Da impostare'} — Coefficiente di redditività ${coeff}%`,
        importo: coeff,
        contiCollegati: [azienda.descrizioneAteco || 'Classificazione ATECO anagrafica'],
        notaFiscale: 'Allegato 4 L. 190/2014 (percentuale applicata ai ricavi/compensi incassati)',
      },
      {
        rigo: 'LM22',
        descrizione: 'Componenti positivi (Ricavi e compensi percepiti per cassa)',
        importo: totaleRicavi,
        contiCollegati: contiRicaviList,
      },
      {
        rigo: 'LM34',
        descrizione: `Reddito lordo forfettario (LM22 × ${coeff}%)`,
        importo: redditoLordo,
        contiCollegati: [`Calcolo forfettario: € ${totaleRicavi.toFixed(2)} × ${coeff}%`],
        evidenzia: true,
      },
      {
        rigo: 'LM35',
        descrizione: 'Contributi previdenziali e assistenziali versati (INPS / Cassa)',
        importo: contributiInpsVersatiF24,
        contiCollegati:
          contributiInpsVersatiF24 > 0
            ? ['Movimenti F24 INPS registrati in Prima Nota']
            : ['Nessun F24 INPS registrato — verificare eventuali versamenti da inserire'],
      },
      {
        rigo: 'LM36',
        descrizione: 'Reddito netto imponibile (LM34 − LM35)',
        importo: redditoNetto,
        contiCollegati: ['Base imponibile imposta sostitutiva'],
        evidenzia: true,
      },
      {
        rigo: 'LM39',
        descrizione: 'Imposta sostitutiva stimata (15% ordinario / 5% start-up primi 5 anni)',
        importo: imposta15,
        contiCollegati: [`Aliquota 15%: € ${imposta15.toFixed(2)} | Aliquota 5% start-up: € ${imposta5.toFixed(2)}`],
        evidenzia: true,
      },
      {
        rigo: 'RS371-373',
        descrizione: 'Prospetto informativo Quadro RS — Compensi a terzi (causale ACQ-FORF)',
        importo: compensiTerziForfettario,
        contiCollegati:
          compensiTerziForfettario > 0
            ? ['Fatture acquisto registrate con causale ACQ-FORF']
            : ['Nessun compenso a terzi registrato'],
      },
    ]

    righiIsa = [
      {
        rigo: 'ISA-ESCL',
        descrizione: 'Contribuente in Regime Forfettario: escluso dall\'applicazione degli ISA (Codice esclusione 1)',
        importo: 0,
        contiCollegati: ['Solo compilazione prospetto informativo Quadro RS (RS375–RS381)'],
      },
    ]
  } else if (regime === 'PROFESSIONISTI') {
    quadroPrincipale = 'RE'
    titoloQuadroPrincipale = 'Quadro RE — Reddito di Lavoro Autonomo (Professionisti)'
    quadroIsa = 'G'
    titoloQuadroIsa = 'Prospetto Contabile ISA — Quadro G (Elementi Contabili Esercenti Arti e Professioni)'

    const altreSpese = round2(
      buckets.MERCI_MATERIE.totale + buckets.CARBURANTI_AUTO.totale + buckets.ALTRI_COSTI.totale
    )

    righiDichiarativi = [
      { rigo: 'RE2', descrizione: 'Compensi derivanti dall\'attività professionale o artistica', importo: totaleRicavi, contiCollegati: contiRicaviList },
      { rigo: 'RE6', descrizione: 'Totale compensi (RE2 + altri proventi)', importo: totaleRicavi, contiCollegati: contiRicaviList, evidenzia: true },
      { rigo: 'RE7', descrizione: 'Quote di ammortamento beni strumentali', importo: buckets.AMMORTAMENTI.totale, contiCollegati: buckets.AMMORTAMENTI.conti },
      { rigo: 'RE11', descrizione: 'Spese per prestazioni di lavoro dipendente e collaboratori', importo: buckets.PERSONALE_INPS_INAIL.totale, contiCollegati: buckets.PERSONALE_INPS_INAIL.conti },
      { rigo: 'RE12 / RE15', descrizione: 'Compensi a terzi, consulenze, utenze e servizi', importo: buckets.SERVIZI_CONSULENZE.totale, contiCollegati: buckets.SERVIZI_CONSULENZE.conti },
      { rigo: 'RE19', descrizione: 'Altre spese documentate (materiali, carburanti, oneri diversi)', importo: altreSpese, contiCollegati: [...buckets.MERCI_MATERIE.conti, ...buckets.CARBURANTI_AUTO.conti, ...buckets.ALTRI_COSTI.conti] },
      { rigo: 'RE20', descrizione: 'Totale spese deducibili', importo: totaleCosti, contiCollegati: ['Somma dei componenti negativi del periodo'], evidenzia: true },
      { rigo: 'RE21', descrizione: 'Differenza (Reddito di lavoro autonomo = RE6 − RE20)', importo: risultatoCivilistico, contiCollegati: ['Verificare eventuali indeducibilità parziali (auto/telefonia/rappresentanza)'], evidenzia: true },
    ]

    righiIsa = [
      { rigo: 'G01', descrizione: 'Compensi dichiarati derivanti dall\'attività professionale', importo: totaleRicavi, contiCollegati: contiRicaviList },
      { rigo: 'G06', descrizione: 'Spese per prestazioni di lavoro dipendente e assimilati', importo: buckets.PERSONALE_INPS_INAIL.totale, contiCollegati: buckets.PERSONALE_INPS_INAIL.conti },
      { rigo: 'G07 / G10', descrizione: 'Compensi a terzi, consumi e spese per servizi', importo: buckets.SERVIZI_CONSULENZE.totale, contiCollegati: buckets.SERVIZI_CONSULENZE.conti },
      { rigo: 'G11', descrizione: 'Quote di ammortamento', importo: buckets.AMMORTAMENTI.totale, contiCollegati: buckets.AMMORTAMENTI.conti },
      { rigo: 'G13', descrizione: 'Altre spese documentate', importo: altreSpese, contiCollegati: [...buckets.MERCI_MATERIE.conti, ...buckets.CARBURANTI_AUTO.conti, ...buckets.ALTRI_COSTI.conti] },
      { rigo: 'G14', descrizione: 'Totale spese ISA', importo: totaleCosti, contiCollegati: ['Quadratura con RE20'], evidenzia: true },
      { rigo: 'G15', descrizione: 'Reddito (o perdita) delle attività professionali ISA', importo: risultatoCivilistico, contiCollegati: ['Quadratura con RE21'], evidenzia: true },
    ]
  } else {
    // SEMPLIFICATO (Quadro RG) oppure ORDINARIO (Quadro RF) + Prospetto ISA Quadro F
    const isOrdinario = regime === 'ORDINARIO'
    quadroPrincipale = isOrdinario ? 'RF' : 'RG'
    titoloQuadroPrincipale = isOrdinario
      ? 'Quadro RF — Reddito d\'Impresa in Contabilità Ordinaria (da Conto Economico)'
      : 'Quadro RG — Reddito d\'Impresa in Contabilità Semplificata (Art. 66 TUIR)'
    quadroIsa = 'F'
    titoloQuadroIsa = 'Prospetto Contabile ISA — Quadro F (Elementi Contabili Imprese)'

    const altriNegativi = round2(
      buckets.CARBURANTI_AUTO.totale + buckets.AMMORTAMENTI.totale + buckets.ALTRI_COSTI.totale
    )

    if (isOrdinario) {
      righiDichiarativi = [
        { rigo: 'RF4 / RF5', descrizione: 'Utile o Perdita risultante dal Conto Economico civilistico', importo: risultatoCivilistico, contiCollegati: [`Ricavi € ${totaleRicavi.toFixed(2)} − Costi € ${totaleCosti.toFixed(2)}`], evidenzia: true },
        { rigo: 'CE-A', descrizione: 'Valore della produzione (Ricavi delle vendite e prestazioni)', importo: totaleRicavi, contiCollegati: contiRicaviList },
        { rigo: 'CE-B6', descrizione: 'Costi per materie prime, sussidiarie, di consumo e merci', importo: buckets.MERCI_MATERIE.totale, contiCollegati: buckets.MERCI_MATERIE.conti },
        { rigo: 'CE-B7', descrizione: 'Costi per servizi, consulenze e lavorazioni esterne', importo: buckets.SERVIZI_CONSULENZE.totale, contiCollegati: buckets.SERVIZI_CONSULENZE.conti },
        { rigo: 'CE-B9', descrizione: 'Costi per il personale (stipendi, INPS, INAIL)', importo: buckets.PERSONALE_INPS_INAIL.totale, contiCollegati: buckets.PERSONALE_INPS_INAIL.conti },
        { rigo: 'CE-B10/B14', descrizione: 'Ammortamenti, carburanti e oneri diversi di gestione', importo: altriNegativi, contiCollegati: [...buckets.AMMORTAMENTI.conti, ...buckets.CARBURANTI_AUTO.conti, ...buckets.ALTRI_COSTI.conti] },
        { rigo: 'RF63', descrizione: 'Reddito d\'impresa ante variazioni fiscali in aumento/diminuzione', importo: risultatoCivilistico, contiCollegati: ['Applicare variazioni fiscali RF7–RF55 secondo istruzioni AdE'], evidenzia: true },
      ]
    } else {
      righiDichiarativi = [
        { rigo: 'RG2', descrizione: 'Ricavi di cui all\'art. 85 c. 1 lett. a) e b) TUIR (Vendite e prestazioni)', importo: totaleRicavi, contiCollegati: contiRicaviList },
        { rigo: 'RG10', descrizione: 'Totale componenti positivi', importo: totaleRicavi, contiCollegati: contiRicaviList, evidenzia: true },
        { rigo: 'RG13', descrizione: 'Costi per acquisto di materie prime, sussidiarie, semilavorati e merci', importo: buckets.MERCI_MATERIE.totale, contiCollegati: buckets.MERCI_MATERIE.conti },
        { rigo: 'RG15', descrizione: 'Spese per prestazioni di lavoro dipendente (stipendi, INPS, INAIL)', importo: buckets.PERSONALE_INPS_INAIL.totale, contiCollegati: buckets.PERSONALE_INPS_INAIL.conti },
        { rigo: 'RG16', descrizione: 'Costi per servizi, utenze, consulenze e godimento beni di terzi', importo: buckets.SERVIZI_CONSULENZE.totale, contiCollegati: buckets.SERVIZI_CONSULENZE.conti },
        { rigo: 'RG22', descrizione: 'Altri componenti negativi (ammortamenti, carburanti, spese generali)', importo: altriNegativi, contiCollegati: [...buckets.AMMORTAMENTI.conti, ...buckets.CARBURANTI_AUTO.conti, ...buckets.ALTRI_COSTI.conti] },
        { rigo: 'RG23', descrizione: 'Totale componenti negativi', importo: totaleCosti, contiCollegati: ['Somma RG13 + RG15 + RG16 + RG22'], evidenzia: true },
        { rigo: 'RG31', descrizione: 'Reddito d\'impresa (o perdita) — RG10 − RG23', importo: risultatoCivilistico, contiCollegati: ['Quadratura esatta col Conto Economico (verificare deducibilità parziali)'], evidenzia: true },
      ]
    }

    righiIsa = [
      { rigo: 'F01', descrizione: 'Ricavi di cui alle lettere a) e b) del comma 1 dell\'art. 85 TUIR', importo: totaleRicavi, contiCollegati: contiRicaviList },
      { rigo: 'F14', descrizione: 'Costi per l\'acquisto di materie prime, sussidiarie, semilavorati e merci', importo: buckets.MERCI_MATERIE.totale, contiCollegati: buckets.MERCI_MATERIE.conti },
      { rigo: 'F16', descrizione: 'Costi per servizi, consulenze, utenze e lavorazioni', importo: buckets.SERVIZI_CONSULENZE.totale, contiCollegati: buckets.SERVIZI_CONSULENZE.conti },
      { rigo: 'F17', descrizione: 'Spese per lavoro dipendente e prestazioni di lavoro assimilato', importo: buckets.PERSONALE_INPS_INAIL.totale, contiCollegati: buckets.PERSONALE_INPS_INAIL.conti },
      { rigo: 'F20', descrizione: 'Quote di ammortamento beni materiali e immateriali', importo: buckets.AMMORTAMENTI.totale, contiCollegati: buckets.AMMORTAMENTI.conti },
      { rigo: 'F19 / F22', descrizione: 'Oneri diversi di gestione, carburanti e altri costi', importo: round2(buckets.CARBURANTI_AUTO.totale + buckets.ALTRI_COSTI.totale), contiCollegati: [...buckets.CARBURANTI_AUTO.conti, ...buckets.ALTRI_COSTI.conti] },
      { rigo: 'F23', descrizione: 'Totale costi di competenza / cassa ISA', importo: totaleCosti, contiCollegati: ['Quadratura con totale costi Conto Economico'], evidenzia: true },
      { rigo: 'F24', descrizione: 'Reddito d\'impresa (o perdita) ai fini ISA', importo: risultatoCivilistico, contiCollegati: ['F01 − F23'], evidenzia: true },
    ]
  }

  return {
    azienda: {
      id: azienda.id,
      ragioneSociale: azienda.ragioneSociale,
      partitaIva: azienda.partitaIva,
      codiceFiscale: azienda.codiceFiscale,
      codiceAteco: azienda.codiceAteco,
      descrizioneAteco: azienda.descrizioneAteco,
      regimeContabile: regime,
      coefficienteRedditivita: coeff,
    },
    anno,
    quadroPrincipale,
    titoloQuadroPrincipale,
    quadroIsa,
    titoloQuadroIsa,
    contoEconomico: {
      ricavi,
      costi,
      totaleRicavi,
      totaleCosti,
      risultatoCivilistico,
    },
    righiDichiarativi,
    righiIsa,
    avvisiFiscali,
  }
}
