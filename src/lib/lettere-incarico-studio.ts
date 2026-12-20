// src/lib/lettere-incarico-studio.ts
// Generatore delle 4 Lettere di Incarico Ufficiali Studio Dott. Antonio Tuzio (Format a 6 Schede — Preventivo Automatizzato)
// - Legge automaticamente le Tariffe Personalizzate del cliente (company.priceRules) per popolare la SCHEDA 3 (Art. 2 — Compensi e Preventivo Automatizzato)
// - Modelli esatti dai PDF Studio:
//   1) PAGHE_LAVORO (v3 — Sez. A Esente L. 12/1979 + Sez. B Consulenza Lavoro AVC + Art. 28 GDPR — ZERO contabilità!)
//   2) FORFETARIO (v5 — RF19 + Preventivo Automatizzato FORF-BASE/INAIL/CASSA/Aperture)
//   3) SEMPLIFICATA (Contabilità Semplificata + Preventivo Automatizzato SEMPL-CONT/DICH/INAIL/CASSA/Aperture)
//   4) ORDINARIA (Contabilità Ordinaria, Bilancio d'Esercizio e Consulenza Fiscale)
// - Completi di Art. 4-bis (Delimitazione responsabilità pagamenti F24), Art. 7 AML (D.Lgs. 231/2007), Art. 8 Privacy GDPR (NO caselle consenso),
//   Scheda 6 Autorizzazione F24 Entratel (IBAN cliente) e Doppia Firma ex Artt. 1341–1342 c.c.

export type TipoLetteraIncarico = 'ORDINARIA' | 'SEMPLIFICATA' | 'FORFETARIO' | 'PAGHE_LAVORO'

export interface TariffaPersonalizzataCliente {
  codice?: string | null
  descrizione: string
  unita?: string | null
  prezzoUnitario: number
  cadenza?: string | null
  note?: string | null
}

export interface DatiLetteraIncarico {
  tipo: TipoLetteraIncarico
  azienda: {
    ragioneSociale: string
    tipoSoggetto?: string | null
    indirizzo?: string | null
    cap?: string | null
    comune?: string | null
    provincia?: string | null
    codiceFiscale?: string | null
    partitaIva?: string | null
    codiceAteco?: string | null
    descrizioneAteco?: string | null
    pec?: string | null
    emailAmministrativa?: string | null
    telefono?: string | null
    legaleRappresentante?: string | null
    referente?: string | null
    cfRappresentante?: string | null
    luogoNascitaRappr?: string | null
    dataNascitaRappr?: string | null
    documentoTipo?: string | null
    documentoNumero?: string | null
    documentoScadenza?: string | null
    ibanRiferimento?: string | null
    frequenzaFatturazione?: string | null
    antiriciclaggioFascicolo?: string | null
    antiriciclaggioDataVerifica?: string | null
    regimeContabile?: string | null
    settoreAttivita?: string | null
    numeroDipendenti?: number | null
  }
  tariffePersonalizzate?: TariffaPersonalizzataCliente[]
  compensoPersonalizzato?: string
  dataLettera?: string // YYYY-MM-DD
  emittente?: {
    denominazione?: string
    codiceFiscale?: string
    partitaIva?: string
    indirizzo?: string
    cap?: string
    comune?: string
    provincia?: string
    telefono?: string
    pec?: string
    email?: string
    iban?: string
  }
}

export const METADATA_LETTERE: Record<
  TipoLetteraIncarico,
  { titoloBreve: string; sottotitolo: string; compensoDefault: string }
> = {
  PAGHE_LAVORO: {
    titoloBreve: 'Paghe, Amministrazione Personale & Consulenza Lavoro',
    sottotitolo: 'LETTERA DI INCARICO PROFESSIONALE: PAGHE, AMMINISTRAZIONE DEL PERSONALE E CONSULENZA DEL LAVORO',
    compensoDefault: 'Tariffario Studio / Tariffe Personalizzate Cliente (es. € 60,00 assunzione/UNILAV; € 25,00 variazioni/DURC)',
  },
  FORFETARIO: {
    titoloBreve: 'Regime Forfetario (RF19 — Persone Fisiche)',
    sottotitolo: 'LETTERA DI INCARICO PROFESSIONALE — CONTRIBUENTI IN REGIME FORFETARIO (PERSONE FISICHE)',
    compensoDefault: '€ 420,00 / anno (€ 35,00/mese) + eventuali opzioni INAIL (€ 50), Cassa (€ 60), Aperture',
  },
  SEMPLIFICATA: {
    titoloBreve: 'Contabilità Semplificata e Consulenza Fiscale',
    sottotitolo: 'LETTERA DI INCARICO PROFESSIONALE — TENUTA CONTABILITÀ SEMPLIFICATA E CONSULENZA FISCALE',
    compensoDefault: '€ 1.050,00/anno contabilità + € 1.050,00/anno dichiarazioni = € 2.100,00/anno',
  },
  ORDINARIA: {
    titoloBreve: 'Contabilità Ordinaria, Bilancio e Consulenza Fiscale',
    sottotitolo: "LETTERA DI INCARICO PROFESSIONALE — TENUTA CONTABILITÀ ORDINARIA, BILANCIO D'ESERCIZIO E CONSULENZA FISCALE",
    compensoDefault: '€ 2.620,80 / anno (modulabile in ragione della complessità aziendale)',
  },
}

export function suggerisciTipoLettera(azienda: {
  regimeContabile?: string | null
  settoreAttivita?: string | null
}): TipoLetteraIncarico {
  const sett = String(azienda.settoreAttivita || '').toUpperCase()
  const reg = String(azienda.regimeContabile || '').toUpperCase()
  if (sett === 'PAGHE') return 'PAGHE_LAVORO'
  if (reg === 'FORFETTARIO') return 'FORFETARIO'
  if (reg === 'ORDINARIO') return 'ORDINARIA'
  return 'SEMPLIFICATA'
}

function esc(s?: string | null): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function fmtDate(d?: string | null): string {
  if (!d) return '____/____/________'
  try {
    return new Intl.DateTimeFormat('it-IT').format(new Date(d))
  } catch {
    return d
  }
}

function fmtEuro(n: number): string {
  return `€ ${n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function labelTipoDoc(t?: string | null): string {
  const low = String(t || '').toLowerCase()
  if (low.includes('passaport')) return 'Passaporto'
  if (low.includes('patent')) return 'Patente'
  return "Carta d'Identità"
}

export function generaHtmlLetteraIncarico(params: DatiLetteraIncarico): string {
  const { tipo, azienda, emittente, tariffePersonalizzate = [] } = params
  const dataOggi = fmtDate(params.dataLettera || new Date().toISOString().split('T')[0])

  const studioNome = emittente?.denominazione?.replace(/^STUDIO\s+COMMERCIALE\s+/i, '').trim() || 'Dott. Antonio Tuzio'
  const studioInd = emittente?.indirizzo || 'Via Umberto Poli 9/a'
  const studioCap = emittente?.cap || '42123'
  const studioComune = emittente?.comune || "Reggio nell'Emilia"
  const studioProv = emittente?.provincia || 'RE'
  const studioTel = emittente?.telefono || '0522/331628 – 328/6781837'
  const studioCf = emittente?.codiceFiscale || 'TZUNTN69A16D612E'
  const studioPiva = emittente?.partitaIva || '05389400481'
  const studioPec = emittente?.pec || 'studiotuzio@legalmail.it'
  const studioEmail =
    emittente?.email && !emittente.email.includes('postmaster') ? emittente.email : 'antoniotuzio@cafcgnrostanuova.it'
  const studioIban = emittente?.iban || 'IT89E0303212804010000063104'

  const sedeCliente = [azienda.indirizzo, azienda.cap, azienda.comune, azienda.provincia ? `(${azienda.provincia})` : '']
    .filter(Boolean)
    .join(' ')
  const cfPiva = [
    azienda.codiceFiscale ? `C.F. ${azienda.codiceFiscale}` : '',
    azienda.partitaIva ? `P.IVA ${azienda.partitaIva}` : '',
  ]
    .filter(Boolean)
    .join(' / ')
  const atecoText = azienda.codiceAteco
    ? `${azienda.codiceAteco}${azienda.descrizioneAteco ? ` — ${azienda.descrizioneAteco}` : ''}`
    : azienda.descrizioneAteco || 'Da Visura Camerale'
  const rappr = azienda.legaleRappresentante || azienda.referente || azienda.ragioneSociale
  const luogoDataNasc = `${azienda.luogoNascitaRappr || '________________'} il ${fmtDate(azienda.dataNascitaRappr)}`
  const docIdentitaText = azienda.documentoNumero
    ? `${labelTipoDoc(azienda.documentoTipo)} n. ${azienda.documentoNumero} (scad. ${fmtDate(azienda.documentoScadenza)})`
    : 'In acquisizione / allegato al fascicolo'
  const fascicoloAml = azienda.antiriciclaggioFascicolo || `ARC-${new Date().getFullYear()}-___`
  const dataAcqDoc = fmtDate(azienda.antiriciclaggioDataVerifica || params.dataLettera)
  const periodicitaFatt = azienda.frequenzaFatturazione || 'TRIMESTRALE'
  const numDip = azienda.numeroDipendenti != null ? String(azienda.numeroDipendenti) : '___'

  // ── SCHEDA 2: ART. 1 — OGGETTO DEL MANDATO & INQUADRAMENTO ANTIRICICLAGGIO ──
  let scheda2Html = ''
  if (tipo === 'PAGHE_LAVORO') {
    scheda2Html = `
      <div class="scheda-title">SCHEDA 2 — ART. 1 — OGGETTO DEL MANDATO (PAGHE L. 12/1979 E CONSULENZA DEL LAVORO)</div>
      <p>Il presente incarico ha ad oggetto esclusivamente le prestazioni di amministrazione del personale, elaborazione cedolini, adempimenti contributivi/dichiarativi e consulenza del lavoro di seguito indicate. Ai sensi delle Regole Tecniche Antiriciclaggio (16/01/2025), le attività sono suddivise in due sezioni:</p>
      <table>
        <thead><tr><th style="width:7%">Sel.</th><th>Sezione A — Amministrazione del Personale (L. 12/1979) e Dichiarativi (ESENTE AVC ex art. 17, co. 7)</th><th style="width:16%">Cod. Software</th></tr></thead>
        <tbody>
          <tr><td class="c">[ X ]</td><td>Elaborazione mensile buste paga / cedolini e tenuta Libro Unico del Lavoro (LUL), inclusi prospetti contabili e note contabili paghe.</td><td class="mono">PAGHE_LUL</td></tr>
          <tr><td class="c">[ X ]</td><td>Denunce contributive mensili UniEmens, predisposizione modelli F24 contributivi e fiscali periodici (senza o con invio telematico su delega).</td><td class="mono">UNIEMENS_F24</td></tr>
          <tr><td class="c">[ X ]</td><td>Comunicazioni obbligatorie esecutive su istruzione del Cliente (UNILAV assunzione/variazione/cessazione, denunce infortunio, dimissioni online, DURC).</td><td class="mono">UNILAV_ESEC</td></tr>
          <tr><td class="c">[ X ]</td><td>Adempimenti dichiarativi annuali paghe: autoliquidazione annuale INAIL, conguaglio fiscale, elaborazione e invio Certificazioni Uniche (CU) e Modello 770.</td><td class="mono">CU_770_INAIL</td></tr>
          <tr><td class="c">[ X ]</td><td>Pratiche telematiche di costituzione/variazione/cessazione posizioni Enti (apertura, variazione e chiusura posizioni INPS, INAIL e Cassa Edile).</td><td class="mono">POSIZIONI_ENTI</td></tr>
        </tbody>
      </table>
      <table>
        <thead><tr><th style="width:7%">Sel.</th><th>Sezione B — Consulenza del Lavoro, Contrattualistica e Welfare (SOGGETTA AD AVC ex D.Lgs. 231/07)</th><th style="width:16%">Cod. Software</th></tr></thead>
        <tbody>
          <tr><td class="c">[ &nbsp; ]</td><td>Consulenza contrattuale e predisposizione modulistica giuslavorista: scelta tipologie contrattuali, assunzioni agevolate/sgravi, lettere di assunzione personalizzate, patti accessori e regolamenti aziendali.</td><td class="mono">CONS_CONTR</td></tr>
          <tr><td class="c">[ &nbsp; ]</td><td>Assistenza in procedure di crisi, ammortizzatori sociali e cessazioni: gestione Cassa Integrazione (CIGO/CIGS/FIS), licenziamenti individuali/collettivi e accordi sindacali.</td><td class="mono">CONS_CIG_LIC</td></tr>
          <tr><td class="c">[ &nbsp; ]</td><td>Procedimenti disciplinari e sanzionatori: redazione lettere di contestazione disciplinare, gestione controdeduzioni e irrogazione provvedimenti.</td><td class="mono">CONS_DISCIPL</td></tr>
          <tr><td class="c">[ &nbsp; ]</td><td>Welfare aziendale e premialità: progettazione piani di welfare, fringe/flexible benefit e accordi aziendali di secondo livello.</td><td class="mono">CONS_WELFARE</td></tr>
        </tbody>
      </table>
      <div class="note-box"><strong>Nota AML (RT 16/01/2025):</strong> Se il Cliente attiva esclusivamente voci della Sezione A, il fascicolo è <em>Esente da Adeguata Verifica ex art. 17, co. 7, D.Lgs. 231/2007</em> (salvo sospetto/dubbi ex art. 17, co. 2). Se viene attivata anche una sola voce della Sezione B, scatta l'obbligo di AVC completa (Tabella A + Tabella B : 10, Mod. AV.1 + AV.4 firmato).</div>`
  } else if (tipo === 'FORFETARIO') {
    scheda2Html = `
      <div class="scheda-title">SCHEDA 2 — ART. 1 — OGGETTO DELL'INCARICO E INQUADRAMENTO ANTIRICICLAGGIO (RT 16/01/2025)</div>
      <table>
        <thead><tr><th style="width:24%">Area Prestazione</th><th>Attività Ricomprese nel Mandato</th><th style="width:27%">Regime AML (RT 16/01/2025)</th></tr></thead>
        <tbody>
          <tr><td><strong>1.1 Assistenza ordinaria continuativa Regime Forfetario (RF19)</strong><br/>[ X ] SEMPRE INCLUSA</td><td>• Consulenza fiscale e contabile continuativa generica RF19 (verifica requisiti e soglie ricavi/compensi);<br/>• Predisposizione e invio Dichiarazione Redditi PF (Quadro LM e quadri previdenziali);<br/>• Liquidazione imposta sostitutiva e contributi INPS (Art./Comm. o Gest. Separata);<br/>• Gestione cassetto fiscale/previdenziale e predisposizione F24.</td><td>Soggetta ad AVC se consulenza continuativa (RI = 3; Esonero Tab. B → RS = Tot. A : 4). Mera trasmissione dichiarazioni/F24 esente art. 17 c. 7.</td></tr>
          <tr><td><strong>1.2 Autoliquidazione annuale INAIL</strong></td><td>Verifica posizione assicurativa INAIL, calcolo e invio autoliquidazione annuale e relativo F24 (se dovuta).</td><td>Adempimento connesso (fascicolo ${esc(fascicoloAml)}).</td></tr>
          <tr><td><strong>1.3 Denuncia annuale Cassa di appartenenza</strong></td><td>Per i liberi professionisti iscritti ad Albo/Ordine con Cassa previdenziale autonoma: denuncia reddituale annuale e calcolo contributi.</td><td>Integrata nel fascicolo continuativo.</td></tr>
          <tr><td><strong>1.4.a / 1.4.b Pratiche di Apertura Attività</strong></td><td>Autonomi (Mod. AA9/12, ev. INAIL, Gestione Separata/Cassa Albo) oppure Imprenditori (ComUnica: P.IVA + RI/Albo Artigiani + INPS + INAIL).</td><td>Operazione iniziale di instaurazione rapporto (Fascicolo ${esc(fascicoloAml)}).</td></tr>
        </tbody>
      </table>`
  } else if (tipo === 'SEMPLIFICATA') {
    scheda2Html = `
      <div class="scheda-title">SCHEDA 2 — ART. 1 — OGGETTO DELL'INCARICO E INQUADRAMENTO ANTIRICICLAGGIO (RT 16/01/2025)</div>
      <table>
        <thead><tr><th style="width:24%">Area Prestazione</th><th>Attività Ricomprese nel Mandato</th><th style="width:27%">Regime AML (RT 16/01/2025)</th></tr></thead>
        <tbody>
          <tr><td><strong>1.1 Impianto e tenuta scritture contabili semplificate</strong><br/>[ X ] ATTIVA</td><td>• Registrazione contabile fatture acquisto, vendita e corrispettivi nei registri semplificati;<br/>• Liquidazioni IVA periodiche e comunicazioni LIPE;<br/>• Assestamento e chiusura esercizio; gestione previdenziale titolare/soci; CU terzi; modelli F24.</td><td>Soggetta ad AVC (RI = 3 — Abbastanza significativo). <strong>Esonero Tabella B</strong> (RT 16/01/2025) → RS = Tot. A : 4.</td></tr>
          <tr><td><strong>1.2 Consulenza e dichiarazioni fiscali</strong><br/>[ X ] ATTIVA</td><td>• Dichiarazione annuale IVA, Modello Redditi e IRAP (ove dovuta);<br/>• Modelli ISA / Concordato Preventivo Biennale; gestione cassetto fiscale e F24.</td><td>Ricompresa nel fascicolo continuativo (Esonero Tabella B).</td></tr>
          <tr><td><strong>1.3 INAIL / Cassa Albo</strong></td><td>Eventuale autoliquidazione annuale INAIL e/o denuncia annuale Cassa previdenziale autonoma.</td><td>Adempimenti integrati nel fascicolo ${esc(fascicoloAml)}.</td></tr>
          <tr><td><strong>1.4.a / 1.4.b Pratiche di Apertura Attività</strong></td><td>Lavoratori Autonomi (P.IVA / INAIL / GS INPS o Cassa) oppure Imprenditori (ComUnica: P.IVA + RI/Artigiani + INAIL).</td><td>Operazione iniziale (Fascicolo ${esc(fascicoloAml)}).</td></tr>
        </tbody>
      </table>`
  } else {
    scheda2Html = `
      <div class="scheda-title">SCHEDA 2 — ART. 1 — OGGETTO DELL'INCARICO E INQUADRAMENTO ANTIRICICLAGGIO (RT 16/01/2025)</div>
      <table>
        <thead><tr><th style="width:24%">Area Prestazione</th><th>Attività Ricomprese nel Mandato</th><th style="width:27%">Regime AML (RT 16/01/2025)</th></tr></thead>
        <tbody>
          <tr><td><strong>1.1 Tenuta Contabilità Ordinaria &amp; Bilancio</strong><br/>[ X ] ATTIVA</td><td>• Impianto e tenuta scritture contabili in partita doppia (Libro Giornale, Inventari, Registri IVA);<br/>• Assistenza nella redazione del Bilancio d'Esercizio, Nota Integrativa e allegati;<br/>• Liquidazioni IVA periodiche, comunicazioni LIPE e predisposizione/invio modelli F24.</td><td>Soggetta ad AVC (RI = 3 — Abbastanza significativo). <strong>Esonero Tabella B</strong> (RT 16/01/2025) → RS = Tot. A : 4. Obbligo verifica Titolare Effettivo (art. 20).</td></tr>
          <tr><td><strong>1.2 Dichiarazioni Fiscali Societarie</strong><br/>[ X ] ATTIVA</td><td>• Predisposizione e invio Modello Redditi Società/Enti, IRAP, Dichiarazione Annuale IVA, Modelli ISA e Certificazioni Uniche (CU).</td><td>Ricompresa nel fascicolo continuativo ${esc(fascicoloAml)}.</td></tr>
        </tbody>
      </table>`
  }

  // ── SCHEDA 3: ART. 2 — COMPENSI E PREVENTIVO AUTOMATIZZATO (AGGANCIATO A TARIFFE PERSONALIZZATE CLIENTE!) ──
  const haTariffeCustom = tariffePersonalizzate.length > 0
  let righeTariffarioHtml = ''
  let totaleAnnuoStimato = 0

  if (haTariffeCustom) {
    righeTariffarioHtml = tariffePersonalizzate
      .map((t, idx) => {
        const unita = (t.unita || 'pratica').toLowerCase()
        const isMensile = unita.includes('mes')
        const isAnnuale = unita.includes('ann')
        if (isMensile) totaleAnnuoStimato += t.prezzoUnitario * 12
        else if (isAnnuale) totaleAnnuoStimato += t.prezzoUnitario
        return `<tr>
          <td class="mono">${esc(t.codice || `TAR-${idx + 1}`)}</td>
          <td><strong>${esc(t.descrizione)}</strong>${t.note ? `<br/><span style="font-size:8pt;color:#475569">${esc(t.note)}</span>` : ''}</td>
          <td>${esc(t.cadenza || t.unita || 'A prestazione')}</td>
          <td class="num"><strong>${fmtEuro(t.prezzoUnitario)}</strong> / ${esc(t.unita || 'cad.')}</td>
          <td class="c">[ X ] Attiva</td>
        </tr>`
      })
      .join('')
  } else if (tipo === 'PAGHE_LAVORO') {
    righeTariffarioHtml = `
      <tr><td class="mono">PAGHE-BASE</td><td>Elaborazione cedolini mensili, UniEmens periodica ed elaborazione F24 (organico stimato: ${esc(numDip)} dip.)</td><td>Mensile / Forfait</td><td class="num">${esc(params.compensoPersonalizzato || 'Da tariffario / cedolino')}</td><td class="c">[ X ] Attiva</td></tr>
      <tr><td class="mono">PAGHE-770-CU</td><td>Elaborazione e invio annuale Modello 770, Certificazioni Uniche (CU) e Autoliquidazione INAIL</td><td>Annuale / Forfait</td><td class="num">Da tariffario / anno</td><td class="c">[ X ] Attiva</td></tr>
      <tr><td class="mono">PAGHE-ENTI</td><td>Pratiche telematiche costituzione rapporto lavorativo e inquadramento INPS / INAIL</td><td>Una tantum</td><td class="num">€ 60,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">PAGHE-ASSUNZ</td><td>Pratica di assunzione (UNILAV, lettera assunzione standard, inquadramento lavoratore)</td><td>Una tantum</td><td class="num">€ 60,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">PAGHE-INFORT</td><td>Denuncia di infortunio sul lavoro (INAIL)</td><td>Una tantum</td><td class="num">€ 60,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">PAGHE-VAR</td><td>Comunicazioni UNILAV variazioni dati, dimissioni online dipendenti, richiesta telematica DURC</td><td>Una tantum / cad.</td><td class="num">€ 25,00 cad.</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">PAGHE-CONS</td><td>Consulenza del lavoro specifica (CIG, licenziamenti, disciplinari, welfare, contratti su misura)</td><td>Su preventivo</td><td class="num">Previo accordo</td><td class="c">Su richiesta</td></tr>`
  } else if (tipo === 'FORFETARIO') {
    totaleAnnuoStimato = 420
    righeTariffarioHtml = `
      <tr><td class="mono">FORF-BASE</td><td>Assistenza continuativa Regime Forfetario (punto 1.1) — Consulenza, Redditi PF, cassetto, imposte e F24</td><td>€ 35,00 / mese</td><td class="num"><strong>€ 420,00 / anno</strong></td><td class="c">[ X ] Attiva</td></tr>
      <tr><td class="mono">FORF-INAIL</td><td>Eventuale autoliquidazione annuale INAIL (punto 1.2 — se dovuta)</td><td>Una tantum / anno</td><td class="num">€ 50,00 / anno</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">FORF-CASSA</td><td>Eventuale denuncia annuale contributiva Cassa di appartenenza (punto 1.3)</td><td>Una tantum / anno</td><td class="num">€ 60,00 / anno</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">FORF-AUT-PIVA</td><td>Lavoratore Autonomo: Apertura Partita IVA (senza Registro Imprese)</td><td>Una tantum iniziale</td><td class="num">€ 90,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">FORF-AUT-INAIL</td><td>Lavoratore Autonomo: Eventuale apertura posizione INAIL</td><td>Una tantum iniziale</td><td class="num">€ 60,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">FORF-AUT-PREV</td><td>Lavoratore Autonomo: Apertura Gestione Separata INPS o Cassa autonoma</td><td>Una tantum iniziale</td><td class="num">€ 60,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">FORF-IMP-START</td><td>Soggetto Imprenditore: Pratica unica P.IVA + Registro Imprese/Artigiani + INAIL (ComUnica)</td><td>Una tantum forfait</td><td class="num">€ 200,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">FORF-SPESE</td><td>Spese vive segreteria, diritti camerali, Albo Artigiani e bolli (pratiche avvio/variazione)</td><td>A piè di lista</td><td class="num">Rimborso analitico</td><td class="c">Su doc. spesa</td></tr>`
  } else if (tipo === 'SEMPLIFICATA') {
    totaleAnnuoStimato = 2100
    righeTariffarioHtml = `
      <tr><td class="mono">SEMPL-CONT</td><td>Tenuta contabilità semplificata, liquidazioni IVA e adempimenti periodici (punto 1.1)</td><td>Annuale / ${esc(periodicitaFatt)}</td><td class="num"><strong>€ 1.050,00 / anno</strong></td><td class="c">[ X ] Attiva</td></tr>
      <tr><td class="mono">SEMPL-DICH</td><td>Consulenza fiscale e dichiarazioni annuali IVA, Redditi, IRAP, ISA (punto 1.2)</td><td>Annuale / ${esc(periodicitaFatt)}</td><td class="num"><strong>€ 1.050,00 / anno</strong></td><td class="c">[ X ] Attiva</td></tr>
      <tr><td class="mono">SEMPL-INAIL</td><td>Eventuale autoliquidazione annuale INAIL (punto 1.3 — se dovuta)</td><td>Una tantum / anno</td><td class="num">€ 50,00 / anno</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">SEMPL-CASSA</td><td>Eventuale denuncia annuale contributiva Cassa di appartenenza (punto 1.3)</td><td>Una tantum / anno</td><td class="num">€ 60,00 / anno</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">SEMPL-IMP-START</td><td>Soggetto Imprenditore: Pratica apertura P.IVA + RI/Albo Artigiani + INAIL (ComUnica)</td><td>Una tantum forfait</td><td class="num">€ 200,00</td><td class="c">[ &nbsp; ] Opz.</td></tr>
      <tr><td class="mono">SEMPL-SPESE</td><td>Spese vive segreteria, diritti camerali, Albo Artigiani, bolli e trasferte documentate</td><td>A piè di lista</td><td class="num">Rimborso analitico</td><td class="c">Su doc. spesa</td></tr>`
  } else {
    totaleAnnuoStimato = 2620.8
    righeTariffarioHtml = `
      <tr><td class="mono">ORD-BASE</td><td>Tenuta contabilità ordinaria, bilancio d'esercizio, nota integrativa e dichiarativi annuali (Redditi, IRAP, IVA, LIPE, F24)</td><td>Annuale / ${esc(periodicitaFatt)}</td><td class="num"><strong>€ 2.620,80 / anno</strong></td><td class="c">[ X ] Attiva</td></tr>
      <tr><td class="mono">ORD-SPESE</td><td>Spese vive di segreteria, diritti camerali deposito bilancio, bolli e visure</td><td>A piè di lista</td><td class="num">Rimborso analitico</td><td class="c">Su doc. spesa</td></tr>
      <tr><td class="mono">ORD-EXTRA</td><td>Operazioni straordinarie, contenzioso, perizie e consulenze extra-forfait</td><td>A consuntivo</td><td class="num">Previo accordo</td><td class="c">Su richiesta</td></tr>`
  }

  const totalePreventivoLabel = params.compensoPersonalizzato?.trim()
    ? esc(params.compensoPersonalizzato.trim())
    : totaleAnnuoStimato > 0
    ? `${fmtEuro(totaleAnnuoStimato)} / anno`
    : 'Come da tariffario concordato sopra'

  const clausolaRecesso =
    tipo === 'FORFETARIO'
      ? `entro e non oltre il <strong>31 ottobre</strong> di ciascun anno solare mediante PEC (${esc(studioPec)}) ovvero raccomandata A/R.`
      : `con un preavviso scritto di almeno <strong>90 giorni</strong> rispetto alla scadenza, mediante PEC (${esc(studioPec)}) ovvero raccomandata A/R.`

  const art8PrivacyExtra =
    tipo === 'PAGHE_LAVORO'
      ? ` Limitatamente al trattamento dei dati personali (anche particolari ex art. 9 GDPR) dei lavoratori dipendenti e collaboratori del Cliente necessari per l'elaborazione delle buste paga e la consulenza del lavoro, il Cliente agisce quale Titolare del trattamento e designa il Professionista quale <strong>Responsabile del Trattamento ai sensi dell'art. 28 GDPR</strong>, autorizzandolo all'impiego di sub-responsabili tecnologici/software gestionali di Studio e impegnando il Professionista al rispetto delle misure tecniche e organizzative di sicurezza ex art. 32 GDPR.`
      : ''

  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<title>${esc(METADATA_LETTERE[tipo].titoloBreve)} — ${esc(azienda.ragioneSociale)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; font-size: 9.2pt; color: #0f172a; margin: 18px 24px; line-height: 1.38; }
  .top-bar { display: flex; justify-content: space-between; font-size: 7.5pt; font-weight: bold; color: #1e3a8a; border-bottom: 1px solid #94a3b8; padding-bottom: 3px; margin-bottom: 8px; }
  .doc-title { font-size: 12.5pt; font-weight: bold; color: #1e3a8a; margin: 4px 0 2px 0; text-transform: uppercase; }
  .doc-sub { font-size: 8.2pt; color: #475569; margin-bottom: 10px; }
  .scheda-title { background: #1e3a8a; color: #fff; font-weight: bold; font-size: 8.8pt; padding: 4px 8px; margin: 10px 0 5px 0; text-transform: uppercase; letter-spacing: 0.2px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 7px; font-size: 8.5pt; }
  th, td { border: 1px solid #94a3b8; padding: 4px 6px; vertical-align: top; }
  th { background: #eff6ff; color: #1e3a8a; text-align: left; font-size: 8pt; }
  .c { text-align: center; }
  .num { text-align: right; font-family: Consolas, monospace; white-space: nowrap; }
  .mono { font-family: Consolas, monospace; font-weight: bold; }
  p { margin: 0 0 5px 0; text-align: justify; }
  .note-box { border-left: 3px solid #1e3a8a; background: #f8fafc; padding: 5px 8px; font-size: 8.2pt; margin-bottom: 7px; }
  .f24-box { border: 1.5px solid #1e3a8a; background: #eff6ff; padding: 8px 10px; margin: 8px 0; }
  .double-sign { border: 1px solid #334155; background: #f8fafc; padding: 8px 10px; margin-top: 10px; font-size: 8.3pt; }
  .sig-grid { display: flex; justify-content: space-between; margin-top: 14px; gap: 24px; }
  .sig-col { width: 47%; font-size: 8.5pt; }
  .sig-line { border-top: 1px solid #334155; margin-top: 28px; padding-top: 3px; }
  @media print { body { margin: 10mm 13mm; } .scheda-title { break-after: avoid; } }
</style>
</head>
<body>
  <div class="top-bar">
    <span>FORMAT LETTERA D'INCARICO — ${esc(METADATA_LETTERE[tipo].titoloBreve.toUpperCase())}</span>
    <span>PREVENTIVO AUTOMATIZZATO &amp; AUTOCOMPILAZIONE · FASCICOLO ${esc(fascicoloAml)}</span>
  </div>

  <div class="doc-title">${esc(METADATA_LETTERE[tipo].sottotitolo)}</div>
  <div class="doc-sub">
    Studio ${esc(studioNome)} — ${esc(studioInd)}, ${esc(studioCap)} ${esc(studioComune)} (${esc(studioProv)}) · Tel. ${esc(studioTel)} · PEC: ${esc(studioPec)} · Email: ${esc(studioEmail)}
  </div>

  <!-- SCHEDA 1 -->
  <div class="scheda-title">SCHEDA 1 — IDENTIFICAZIONE DELLE PARTI CONTRAENTI</div>
  <table>
    <tbody>
      <tr>
        <th style="width:22%">IL CLIENTE</th>
        <td>
          <strong>Denominazione / Ragione Sociale:</strong> ${esc(azienda.ragioneSociale)} &nbsp;|&nbsp; <strong>C.F. / P.IVA:</strong> <span class="mono">${esc(cfPiva) || '—'}</span><br/>
          <strong>Sede Legale / Domicilio Fiscale:</strong> ${esc(sedeCliente) || '—'} &nbsp;|&nbsp; <strong>Codice ATECO / Attività:</strong> ${esc(atecoText)}<br/>
          <strong>Firmatario / Esecutore (Titolare / Legale Rappr.):</strong> ${esc(rappr)} &nbsp;|&nbsp; <strong>C.F.:</strong> <span class="mono">${esc(azienda.cfRappresentante || azienda.codiceFiscale) || '—'}</span><br/>
          <strong>Nato/a a:</strong> ${esc(luogoDataNasc)} &nbsp;|&nbsp; <strong>Doc. Identità:</strong> ${esc(docIdentitaText)} (acq. il ${dataAcqDoc})<br/>
          <strong>PEC:</strong> ${esc(azienda.pec) || '—'} &nbsp;|&nbsp; <strong>Email:</strong> ${esc(azienda.emailAmministrativa) || '—'} &nbsp;|&nbsp; <strong>Tel.:</strong> ${esc(azienda.telefono) || '—'}
        </td>
      </tr>
      <tr>
        <th>IL PROFESSIONISTA<br/>(Soggetto Incaricato)</th>
        <td>
          <strong>${esc(studioNome)}</strong> — Dottore Commercialista e Revisore Legale<br/>
          Iscrizione Albo: ODCEC Reggio nell'Emilia n. 742/A | Registro Revisori Legali n. 132197 | Polizza R.C.: LLOYD'S Insurance Company<br/>
          C.F. <span class="mono">${esc(studioCf)}</span> — P.IVA <span class="mono">${esc(studioPiva)}</span> (Regime Forfetario RF19) — Studio: ${esc(studioInd)}, ${esc(studioCap)} ${esc(studioComune)} (${esc(studioProv)})<br/>
          PEC: ${esc(studioPec)} — Email: ${esc(studioEmail)} — IBAN Studio: <span class="mono">${esc(studioIban)}</span>
        </td>
      </tr>
    </tbody>
  </table>

  <!-- SCHEDA 2 -->
  ${scheda2Html}

  <!-- SCHEDA 3: PREVENTIVO AUTOMATIZZATO -->
  <div class="scheda-title">SCHEDA 3 — ART. 2 — COMPENSI E PREVENTIVO AUTOMATIZZATO ${haTariffeCustom ? '(DA TARIFFE PERSONALIZZATE CLIENTE)' : '(DA TARIFFARIO STUDIO)'}</div>
  <table>
    <thead>
      <tr>
        <th style="width:15%">Cod. Voce</th>
        <th>Operazione da Fatturare (Riferimento Art. 1)</th>
        <th style="width:16%">Cadenza / Unità</th>
        <th style="width:18%;text-align:right">Compenso</th>
        <th style="width:13%;text-align:center">Stato</th>
      </tr>
    </thead>
    <tbody>
      ${righeTariffarioHtml}
      <tr style="background:#eff6ff;font-weight:bold;">
        <td colspan="3">TOTALE PREVENTIVO CONCORDATO (escluse pratiche una tantum e spese vive analitiche):</td>
        <td class="num">${totalePreventivoLabel}</td>
        <td class="c">Fatt.: ${esc(periodicitaFatt)}</td>
      </tr>
    </tbody>
  </table>
  <p style="font-size:8.2pt;">
    <strong>Regime fiscale del Professionista, cassa, bollo e pagamento:</strong> Operando il Professionista in <strong>Regime Forfetario (RF19)</strong> ex art. 1, commi 54–89, L. 190/2014, le fatture sono emesse in esonero da IVA e senza ritenuta d'acconto. Sui compensi si applica il contributo integrativo previdenziale del <strong>4%</strong> (Cassa Dottori Commercialisti) e l'imposta di bollo di € 2,00 per importi superiori a € 77,47. Eventuali spese vive (diritti camerali, bolli, segreteria) sono rimborsate analiticamente a parte. Pagamento tracciabile entro 10 giorni dal ricevimento su IBAN <span class="mono">${esc(studioIban)}</span>.
  </p>

  <!-- SCHEDA 4 -->
  <div class="scheda-title">SCHEDA 4 — ARTT. 3–6 — DURATA, OBBLIGHI, DELIMITAZIONE RESPONSABILITÀ PAGAMENTI E MEDIAZIONE</div>
  <table>
    <tbody>
      <tr><th style="width:24%">Art. 3 — Durata, decorrenza e recesso</th><td>L'incarico decorre dalla data di sottoscrizione (${dataOggi}) fino al 31 dicembre dell'anno corrente, con rinnovo tacito annuale salvo disdetta da comunicarsi ${clausolaRecesso}</td></tr>
      <tr><th>Art. 4 — Obblighi del Professionista ed esonero custodia</th><td>Il Professionista esegue l'incarico con diligenza professionale (art. 1176 c.c.), segreto professionale e copertura assicurativa R.C. LLOYD'S Insurance Company. <strong>Precisazione:</strong> lo Studio non svolge servizio di domiciliazione né di custodia fisica delle scritture e dei documenti originali, che restano ab origine sotto la diretta responsabilità del Cliente.</td></tr>
      <tr><th>Art. 4-bis — Delimitazione di responsabilità sui pagamenti di imposte, ritenute e contributi</th><td>Con specifico riferimento alla liquidazione e disposizione dei pagamenti di imposte, tasse, ritenute e contributi, la responsabilità dello Studio è rigorosamente limitata alla corretta elaborazione e invio telematico dei modelli dichiarativi/contributivi e dei prospetti F24 sulla base dei dati forniti dal Cliente. <strong>Nessuna responsabilità potrà essere attribuita allo Studio nel caso di omessi, parziali o tardivi pagamenti addebitabili al Cliente</strong> (inclusi mancati addebiti per insufficienza di fondi, revoche, sospensioni o inesattezze). Il Cliente si impegna a mantenere aggiornati PEC, email e telefono per ricevere le comunicazioni periodiche; resta ad esclusivo carico e responsabilità del Cliente l'assolvimento tempestivo di tutte le somme debitorie.</td></tr>
      <tr><th>Art. 5 — Collaborazione del Cliente</th><td>Il Cliente garantisce veridicità, completezza e tempestiva consegna di documenti, presenze e dati, impegnandosi a comunicare ogni variazione anagrafica, societaria, ATECO o di titolarità effettiva. In caso di consegna tardiva/incompleta il Professionista è esonerato da responsabilità per ritardi, sanzioni o decadenze.</td></tr>
      <tr><th>Art. 6 — Controversie e Mediazione</th><td>Ogni controversia sarà preliminarmente sottoposta a mediazione presso l'Organismo di Mediazione della C.C.I.A.A. di Reggio Emilia; in caso di mancato accordo sarà competente in via esclusiva il Foro di Reggio nell'Emilia.</td></tr>
    </tbody>
  </table>

  <!-- SCHEDA 5 -->
  <div class="scheda-title">SCHEDA 5 — ARTT. 7–8 — PRESIDI ANTIRICICLAGGIO (D.LGS. 231/2007) E INFORMATIVA PRIVACY GDPR</div>
  <table>
    <tbody>
      <tr><th style="width:24%">Art. 7 — Obblighi Antiriciclaggio (D.Lgs. 231/2007 e RT 16/01/2025)</th><td>Fascicolo AML: <span class="mono">${esc(fascicoloAml)}</span>. Ai sensi dell'art. 22 D.Lgs. 231/2007, ove soggetto ad adeguata verifica, il Cliente si obbliga a fornire per iscritto sotto la propria responsabilità (anche penale ex art. 55, co. 3) tutti i dati veritieri e aggiornati su esecutore, Titolare Effettivo (art. 20), qualifica PPE, scopo/natura del rapporto e provenienza dei fondi (Modello AV.4 firmato e copia documento d'identità valido). La mancata sottoscrizione dell'AV.4 o consegna dati entro 30 giorni costituisce causa di risoluzione di diritto ex art. 1456 c.c. e comporta l'<strong>obbligo di astensione ex art. 42 D.Lgs. 231/2007 (Mod. AV.6)</strong>. Il Cliente è informato sui limiti al contante (art. 49), comunicazioni MEF (art. 51) e obbligo SOS alla UIF (art. 35).</td></tr>
      <tr><th>Art. 8 — Trattamento Dati Personali (Art. 13 Reg. UE 2016/679 — GDPR)</th><td>${esc(studioNome)}, Titolare autonomo del trattamento, informa il Cliente ai sensi dell'art. 13 GDPR che i dati personali (comuni e particolari ex art. 9 GDPR) sono trattati <strong>senza necessità di consenso</strong> per: esecuzione del mandato (art. 6.1.b), obblighi legali fiscali/previdenziali/antiriciclaggio (art. 6.1.c), gestione dati particolari in ambito fiscale/lavoristico (art. 9.2.b e g) e legittimo interesse (art. 6.1.f). Conservazione: <strong>10 anni</strong> dalla cessazione (art. 2220 c.c. e art. 31 D.Lgs. 231/2007). Diritti ex artt. 15–22 GDPR via PEC (${esc(studioPec)}) o email (${esc(studioEmail)}); reclamo al Garante (www.garanteprivacy.it — art. 77 GDPR).${art8PrivacyExtra}</td></tr>
    </tbody>
  </table>

  <!-- SCHEDA 6 -->
  <div class="scheda-title">SCHEDA 6 — AUTORIZZAZIONE INVIO TELEMATICO MODELLI F24 (ENTRATEL) E SOTTOSCRIZIONE DEL MANDATO</div>
  <div class="f24-box">
    <p>Il/La sottoscritto/a <strong>${esc(rappr)}</strong>, in qualità di Titolare / Legale Rappresentante di <strong>${esc(azienda.ragioneSociale)}</strong> (${esc(cfPiva) || '—'}), <strong>AUTORIZZA</strong> ${esc(studioNome)} (C.F. <span class="mono">${esc(studioCf)}</span>), intermediario abilitato Entratel, a disporre gli ordini di pagamento di imposte, contributi e tasse tramite modello F24 telematico a valere sul conto corrente intestato al Cliente — <strong>IBAN Cliente:</strong> <span class="mono">${esc(azienda.ibanRiferimento) || '_______________________________________'}</span> — esclusivamente per deleghe preventivamente confermate. Qualora il Cliente richieda (anche verbalmente o via email/messaggio) di sospendere l'invio di una o più deleghe F24, il Professionista si asterrà dall'invio e sarà esonerato da qualsiasi responsabilità per omesso, parziale o tardivo versamento, fermo quanto pattuito all'Art. 4-bis.</p>
  </div>

  <p style="margin-top:8px;"><strong>Luogo e Data:</strong> ${esc(studioComune)}, lì ${dataOggi} &nbsp;&nbsp;|&nbsp;&nbsp; Modalità sottoscrizione: [ &nbsp; ] Presenza in Studio &nbsp; [ &nbsp; ] Firma Digitale / PEC</p>
  <div class="sig-grid">
    <div class="sig-col">
      <div><strong>IL CLIENTE (Conferimento incarico, delega F24 e presa visione GDPR)</strong></div>
      <div class="sig-line">${esc(rappr)} — ${esc(azienda.ragioneSociale)}</div>
    </div>
    <div class="sig-col">
      <div><strong>IL PROFESSIONISTA (Per accettazione del mandato)</strong></div>
      <div class="sig-line">${esc(studioNome)} — ODCEC RE n. 742/A</div>
    </div>
  </div>

  <div class="double-sign">
    <strong>APPROVAZIONE SPECIFICA DI CLAUSOLE AI SENSI DEGLI ARTT. 1341 E 1342 COD. CIV.:</strong>
    Il Cliente dichiara di aver preso attenta visione e di approvare specificamente per iscritto le seguenti clausole: <strong>Art. 2</strong> (Compensi, preventivo automatizzato e spese vive); <strong>Art. 3</strong> (Durata, rinnovo tacito e termini di recesso); <strong>Art. 4</strong> (Esonero custodia/domiciliazione scritture); <strong>Art. 4-bis</strong> (Delimitazione responsabilità pagamenti imposte/contributi ed esclusiva responsabilità debitoria del Cliente); <strong>Art. 5</strong> (Esonero per tardiva consegna dati); <strong>Art. 6</strong> (Mediazione CCIAA Reggio Emilia e Foro esclusivo); <strong>Art. 7</strong> (Clausola risolutiva espressa ex art. 1456 c.c. e obbligo di astensione ex art. 42 D.Lgs. 231/2007); <strong>Scheda 6</strong> (Esonero responsabilità per sospensione invio deleghe F24).
    <div style="margin-top:16px;">${esc(studioComune)}, lì ${dataOggi} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>IL CLIENTE (Doppia firma ex artt. 1341–1342 c.c.):</strong> ___________________________________________</div>
  </div>
</body>
</html>`
}
