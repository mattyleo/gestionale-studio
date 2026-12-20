// src/lib/lettere-incarico-studio.ts
// Generatore delle 4 Lettere di Incarico Ufficiali Studio Dott. Antonio Tuzio (2025/2026)
// pre-compilate automaticamente con i dati dell'azienda cliente (Anagrafica, Rappresentante, IBAN F24 Entratel)
// e complete di Art. X Antiriciclaggio D.Lgs. 231/2007, Art. Y Privacy GDPR (senza caselle consenso) e Delega F24.

export type TipoLetteraIncarico = 'ORDINARIA' | 'SEMPLIFICATA' | 'FORFETARIO' | 'PAGHE_LAVORO'

export interface DatiLetteraIncarico {
  tipo: TipoLetteraIncarico
  azienda: {
    ragioneSociale: string
    indirizzo?: string | null
    cap?: string | null
    comune?: string | null
    provincia?: string | null
    codiceFiscale?: string | null
    partitaIva?: string | null
    pec?: string | null
    emailAmministrativa?: string | null
    legaleRappresentante?: string | null
    referente?: string | null
    cfRappresentante?: string | null
    luogoNascitaRappr?: string | null
    dataNascitaRappr?: string | null
    ibanRiferimento?: string | null
  }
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
  ORDINARIA: {
    titoloBreve: 'Contabilità Ordinaria & Bilancio',
    sottotitolo: "Tenuta della Contabilità Ordinaria, Bilancio d'Esercizio e Consulenza Fiscale",
    compensoDefault: '€ 2.620,80 annui (modulabile in ragione della complessità aziendale)',
  },
  SEMPLIFICATA: {
    titoloBreve: 'Contabilità Semplificata',
    sottotitolo: 'Tenuta della Contabilità Semplificata e Consulenza Fiscale',
    compensoDefault: '€ 1.050,00 annui contabilità + € 1.050,00 dichiarazioni = Totale € 2.100,00 annui',
  },
  FORFETARIO: {
    titoloBreve: 'Regime Forfetario (RF19)',
    sottotitolo: 'Assistenza e Consulenza Fiscale in Regime Forfetario (RF19)',
    compensoDefault: '€ 90,00 apertura P.IVA + € 420,00 gestione/dichiarativi annui + € 90,00 eventuale INAIL',
  },
  PAGHE_LAVORO: {
    titoloBreve: 'Paghe & Consulenza del Lavoro',
    sottotitolo: 'Amministrazione del Personale Dipendente, Elaborazione Paghe e Consulenza del Lavoro',
    compensoDefault: 'Tariffario allegato (es. € 60,00 assunzione/UNILAV; quota cedolino mensile; € 25,00 dimissioni/DURC)',
  },
}

export function suggerisciTipoLettera(azienda: { regimeContabile?: string | null; settoreAttivita?: string | null }): TipoLetteraIncarico {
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

export function generaHtmlLetteraIncarico(params: DatiLetteraIncarico): string {
  const { tipo, azienda, emittente } = params
  const anno = new Date(params.dataLettera || new Date()).getFullYear()
  const dataOggi = fmtDate(params.dataLettera || new Date().toISOString().split('T')[0])

  const studioNome = emittente?.denominazione?.replace(/^STUDIO\s+COMMERCIALE\s+/i, '').trim() || 'Dott. Antonio Tuzio'
  const studioInd = emittente?.indirizzo || 'Via Umberto Poli 9/B'
  const studioCap = emittente?.cap || '42123'
  const studioComune = emittente?.comune || 'Reggio Emilia'
  const studioProv = emittente?.provincia || 'RE'
  const studioTel = emittente?.telefono || '0522 331628 - Cell. 328 6781837'
  const studioCf = emittente?.codiceFiscale || 'TZUNTN69A16D612E'
  const studioPec = emittente?.pec || 'studiotuzio@legalmail.it'
  const studioEmail =
    emittente?.email && !emittente.email.includes('postmaster') ? emittente.email : 'antoniotuzio@cafcgnrostanuova.it'
  const studioIban = emittente?.iban || 'IT 89E 03032 12804 0100 00063104'

  const sedeCliente = [azienda.indirizzo, azienda.cap, azienda.comune, azienda.provincia ? `(${azienda.provincia})` : '']
    .filter(Boolean)
    .join(' ')
  const cfPiva = [azienda.codiceFiscale ? `C.F. ${azienda.codiceFiscale}` : '', azienda.partitaIva ? `P.IVA ${azienda.partitaIva}` : '']
    .filter(Boolean)
    .join(' / ')
  const rappr = azienda.legaleRappresentante || azienda.referente || '____________________________________'
  const compensoTesto = params.compensoPersonalizzato?.trim() || METADATA_LETTERE[tipo].compensoDefault

  let labelCliente = 'Ragione Sociale / Denominazione Impresa'
  let art1 = ''
  let art2 = ''
  let art3 = ''
  let art4 = ''
  let extraArtX = ''

  if (tipo === 'ORDINARIA') {
    labelCliente = 'Ragione Sociale / Denominazione Impresa'
    art1 = `
      <h3>1. OGGETTO E COMPLESSITÀ DELL'INCARICO</h3>
      <p>1.1 Impianto e tenuta delle scritture contabili in regime di contabilità ordinaria.<br/>
      1.2 Assistenza e consulenza nella redazione del bilancio d'esercizio, nota integrativa e allegati.<br/>
      1.3 Predisposizione e trasmissione telematica delle dichiarazioni fiscali (Modello Redditi Società/Enti, IRAP, Dichiarazione Annuale IVA, Comunicazioni periodiche LIPE).<br/>
      1.4 Elaborazione e liquidazione delle imposte periodiche con predisposizione e trasmissione F24.<br/>
      1.5 Presa d'atto sulla tenuta documenti: Si fa presente che lo Studio non effettua servizio di domiciliazione o custodia fisica delle scritture contabili; esse rimangono sotto la diretta responsabilità dell'Amministratore e conservate presso la sede legale del Cliente.</p>`
    art2 = `
      <h3>2. COMPENSI, SPESE E CONTRIBUTI</h3>
      <p>2.1 Per le prestazioni ordinarie concordate, si stabilisce un compenso annuale complessivo pari a <strong>${esc(compensoTesto)}</strong>.<br/>
      2.2 I compensi sono esenti IVA ed esonerati da ritenuta d'acconto, adottando il Professionista il regime forfetario ex art. 1 co. 54-89 L. 190/2014. Ai compensi si applica il contributo integrativo previdenziale del 4%.<br/>
      2.3 Sui compensi eccedenti € 77,47 viene applicata la marca da bollo di € 2,00. I compensi saranno adeguati annualmente in base all'indice ISTAT. Modalità di pagamento tramite Bonifico Bancario su IBAN di Studio: <span class="mono">${esc(studioIban)}</span>.</p>`
    art3 = `
      <h3>3. DURATA, DECORRENZA E RECESSO</h3>
      <p>3.1 L'incarico ha decorrenza dalla data di sottoscrizione ed è valido in forma continuativa con rinnovo tacito annuale.<br/>
      3.2 Ciascuna parte può recedere dal contratto mediante comunicazione scritta via PEC con un preavviso di almeno 90 giorni prima della scadenza dell'esercizio.</p>`
    art4 = `
      <h3>4. OBBLIGHI DELLE PARTI E POLIZZA PROFESSIONALE</h3>
      <p>4.1 Il Professionista esegue l'incarico con la diligenza professionale e garantisce la copertura assicurativa per la responsabilità civile professionale mediante polizza stipulata con LLOYD'S Insurance Company in corso di validità.<br/>
      4.2 Il Cliente si obbliga a consegnare tempestivamente tutta la documentazione contabile e ad informare lo Studio su ogni variazione societaria o gestionale.</p>`
  } else if (tipo === 'SEMPLIFICATA') {
    labelCliente = 'Ragione Sociale / Ditta Individuale'
    art1 = `
      <h3>1. OGGETTO E COMPLESSITÀ DELL'INCARICO</h3>
      <p>1.1 Impianto e tenuta dei registri contabili in regime di contabilità semplificata.<br/>
      1.2 Assistenza nella predisposizione e invio telematico della dichiarazione dei redditi, dichiarazione IVA e IRAP.<br/>
      1.3 Gestione del cassetto fiscale, calcolo delle imposte e predisposizione/trasmissione Modelli F24.<br/>
      1.4 Esclusione domiciliazione: Le scritture e i documenti fiscali rimangono custoditi direttamente dal Cliente presso la propria sede.</p>`
    art2 = `
      <h3>2. COMPENSI PROFESSIONALI</h3>
      <p>2.1 Il compenso per l'attività di contabilità semplificata e dichiarativi è pattuito in: <strong>${esc(compensoTesto)}</strong>.<br/>
      2.2 Regime Forfetario (senza IVA e senza Ritenuta d'Acconto ex L. 190/2014) + 4% cassa previdenziale. Bollo di € 2,00 su parcelle superiori a € 77,47. Adeguamento ISTAT annuale. Pagamento su IBAN: <span class="mono">${esc(studioIban)}</span>.</p>`
    art3 = `
      <h3>3. DURATA E RECESSO</h3>
      <p>3.1 L'incarico ha decorrenza immediata con rinnovo tacito automatico di anno in anno.<br/>
      3.2 Il recesso può essere esercitato da ciascuna parte con preavviso di 90 giorni via PEC o raccomandata A/R.</p>`
    art4 = `
      <h3>4. DILIGENZA E ASSICURAZIONE CIVILE</h3>
      <p>4.1 Il Professionista dichiara di essere coperto da polizza R.C. professionale LLOYD'S Insurance Company.<br/>
      4.2 Il Cliente garantisce la veridicità e la tempestività dell'invio dei documenti giustificativi di spesa ed incasso.</p>`
  } else if (tipo === 'FORFETARIO') {
    labelCliente = 'Ditta Individuale / Professionista Forfetario'
    art1 = `
      <h3>1. OGGETTO DELL'INCARICO</h3>
      <p>1.1 Assistenza fiscale per contribuenti in Regime Forfetario (art. 1 co. 54-89 L. 190/2014).<br/>
      1.2 Predisposizione e invio telematico della dichiarazione di apertura P.IVA e iscrizione Registro Imprese / INPS / INAIL.<br/>
      1.3 Elaborazione e trasmissione della Dichiarazione dei Redditi (Quadri LM/RS).<br/>
      1.4 Calcolo contributi e imposte sostitutive, gestione cassetto fiscale e invio deleghe F24.</p>`
    art2 = `
      <h3>2. COMPENSI E TARIFFARIO</h3>
      <p>2.1 Compensi concordati: <strong>${esc(compensoTesto)}</strong>.<br/>
      2.2 Regime Forfetario senza IVA e senza Ritenuta d'Acconto + 4% rivalsa Cassa. Bollo € 2,00 per fatture &gt; € 77,47. Pagamento all'emissione dell'avviso di parcella mediante Bonifico Bancario (IBAN: <span class="mono">${esc(studioIban)}</span>).</p>`
    art3 = `
      <h3>3. DURATA E RECESSO</h3>
      <p>3.1 Il mandato decorre dalla sottoscrizione fino al 31 dicembre dell'anno in corso con rinnovo tacito annuale.<br/>
      3.2 Eventuale disdetta dovrà pervenire entro il 31 ottobre di ciascun anno via PEC (${esc(studioPec)}).</p>`
    art4 = `
      <h3>4. POLIZZA R.C. E TRASPARENZA</h3>
      <p>4.1 Copertura assicurativa R.C. Professionale LLOYD'S Insurance Company.<br/>
      4.2 Il Cliente si impegna a comunicare tempestivamente il superamento dei limiti di ricavi per il regime forfetario.</p>`
  } else {
    labelCliente = 'Azienda / Ditta / Società Datrice di Lavoro'
    art1 = `
      <h3>1. OGGETTO DEL MANDATO</h3>
      <p>1.1 Elaborazione mensile dei prospetti paga (cedolini) e prospetti contabili.<br/>
      1.2 Adempimenti mensili e periodici: flusso telematico UNIEMENS, F24 per ritenute e contributi.<br/>
      1.3 Pratiche telematiche di assunzione, variazione, trasformazione e licenziamento (UNILAV, INPS, INAIL).<br/>
      1.4 Elaborazione e invio telematico del Modello 770 Semplificato e Certificazioni Uniche (CU).<br/>
      1.5 Autoliquidazione annuale INAIL e tenuta/stampa del Libro Unico del Lavoro (LUL).<br/>
      1.6 Consulenza del lavoro generica legata alle problematiche correnti dell'azienda cliente.</p>`
    art2 = `
      <h3>2. COMPENSI E TARIFFARIO DI STUDIO</h3>
      <p>2.1 I compensi per la gestione del personale sono definiti in base al tariffario concordato: <strong>${esc(compensoTesto)}</strong>.<br/>
      2.2 Il Professionista emetterà fattura/parcella con cadenza trimestrale in regime Forfetario (esente IVA ex L. 190/2014) con rivalsa Cassa 4% e bollo di € 2,00 su importi &gt; € 77,47. Pagamento entro il 10° giorno dal ricevimento parcella su IBAN: <span class="mono">${esc(studioIban)}</span>.</p>`
    art3 = `
      <h3>3. DURATA E RECESSO</h3>
      <p>3.1 L'incarico ha decorrenza continuativa con rinnovo tacito automatico annuale.<br/>
      3.2 Ciascuna parte può recedere dal contratto mediante comunicazione a mezzo PEC o Raccomandata A/R con preavviso di 90 giorni.</p>`
    art4 = `
      <h3>4. RISOLUZIONE DI CONTROVERSIE E MEDIAZIONE</h3>
      <p>4.1 Qualsiasi controversia connessa all'interpretazione o esecuzione del presente contratto sarà sottoposta al Servizio di Conciliazione dell'Organismo di Mediazione della C.C.I.A.A. di Reggio Emilia (Piazza della Vittoria n. 3, Reggio Emilia).</p>`
    extraArtX = `<p><strong>0. Esenzione per le paghe e riserva di adeguata verifica:</strong> Ai sensi dell'art. 17, comma 7 del D.Lgs. 231/2007, gli adempimenti di mera amministrazione del personale ed elaborazione cedolini sono esenti dall'obbligo di adeguata verifica ordinaria. Tuttavia, qualora l'incarico comprenda consulenze lavoristiche straordinarie o qualora emergano elementi di sospetto o dubbi sull'identità, lo Studio procederà all'adeguata verifica della clientela.</p>`
  }

  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<title>Lettera di Incarico — ${esc(METADATA_LETTERE[tipo].titoloBreve)} — ${esc(azienda.ragioneSociale)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #0f172a; margin: 22px 28px; line-height: 1.42; }
  .header { border-top: 2px solid #1e3a8a; border-bottom: 2px solid #1e3a8a; padding: 8px 10px; text-align: center; margin-bottom: 14px; }
  .header h1 { margin: 0 0 3px 0; font-size: 12pt; color: #1e3a8a; letter-spacing: 0.4px; }
  .header .sub { font-size: 8.5pt; color: #475569; }
  .title-block { text-align: center; margin: 12px 0 14px 0; }
  .title-block h2 { margin: 0; font-size: 13.5pt; color: #1e3a8a; text-transform: uppercase; }
  .title-block p { margin: 3px 0 0 0; font-size: 10pt; font-weight: bold; color: #334155; }
  .box { border: 1px solid #94a3b8; border-radius: 4px; padding: 10px 12px; margin-bottom: 12px; background: #f8fafc; }
  .box h4 { margin: 0 0 6px 0; font-size: 9.5pt; color: #1e3a8a; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
  h3 { font-size: 10pt; color: #1e3a8a; margin: 12px 0 4px 0; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px; }
  p { margin: 0 0 7px 0; text-align: justify; font-size: 9.6pt; }
  .mono { font-family: Consolas, monospace; font-weight: bold; }
  .f24-box { border: 1.5px solid #1e3a8a; background: #eff6ff; padding: 10px 12px; margin-top: 12px; border-radius: 4px; }
  .signatures { display: flex; justify-content: space-between; margin-top: 28px; gap: 30px; }
  .sig-col { width: 45%; text-align: center; font-size: 9.5pt; }
  .sig-line { border-top: 1px solid #334155; margin-top: 34px; padding-top: 4px; }
  @media print { body { margin: 12mm 15mm; } }
</style>
</head>
<body>
  <div class="header">
    <h1>STUDIO DI CONSULENZA COMMERCIALE E DEL LAVORO</h1>
    <div class="sub">
      <strong>${esc(studioNome)}</strong> — Dottore Commercialista e Revisore Contabile<br/>
      ${esc(studioInd)} – ${esc(studioCap)} ${esc(studioComune)} (${esc(studioProv)}) | Tel. ${esc(studioTel)}<br/>
      C.F. ${esc(studioCf)} | Iscrizione Albo ODCEC Reggio Emilia n. 742/A | Reg. Rev. n. 132197<br/>
      PEC: ${esc(studioPec)} | Email: ${esc(studioEmail)}
    </div>
  </div>

  <div class="title-block">
    <h2>LETTERA DI INCARICO PROFESSIONALE</h2>
    <p>${esc(METADATA_LETTERE[tipo].sottotitolo)} ${anno}</p>
  </div>

  <div class="box">
    <h4>SOGGETTI CONTRAENTI</h4>
    <p><strong>IL CLIENTE — ${labelCliente}:</strong> ${esc(azienda.ragioneSociale)}<br/>
    <strong>Sede Legale / Residenza:</strong> ${esc(sedeCliente) || '______________________________________________________'}<br/>
    <strong>Codice Fiscale / P.IVA:</strong> <span class="mono">${esc(cfPiva) || '____________________________'}</span> &nbsp;|&nbsp; <strong>PEC:</strong> ${esc(azienda.pec || azienda.emailAmministrativa) || '____________________________'}<br/>
    <strong>Rappresentato da (se società/ente):</strong> ${esc(rappr)}<br/>
    <strong>Nato/a a:</strong> ${esc(azienda.luogoNascitaRappr) || '_______________________'} <strong>il:</strong> ${fmtDate(azienda.dataNascitaRappr)} &nbsp;|&nbsp; <strong>C.F.:</strong> <span class="mono">${esc(azienda.cfRappresentante) || '_______________________'}</span></p>
    <p style="margin-bottom:0;"><strong>IL PROFESSIONISTA:</strong> ${esc(studioNome)}, iscritto all'Albo dei Dottori Commercialisti e degli Esperti Contabili di Reggio Emilia al n. 742/A, Registro dei Revisori Legali n. 132197, C.F. ${esc(studioCf)}, con studio professionale in ${esc(studioComune)} (${esc(studioProv)}), ${esc(studioInd)}, PEC: ${esc(studioPec)}, Email: ${esc(studioEmail)}.</p>
  </div>

  <p>Si conviene e si stipula il presente mandato professionale, regolato dagli articoli e condizioni seguenti:</p>

  ${art1}
  ${art2}
  ${art3}
  ${art4}

  <h3>ART. X — DISCIPLINA ANTIRICICLAGGIO, TUS E ASTENSIONE (D.LGS. 231/2007)</h3>
  ${extraArtX}
  <p><strong>1. Obbligo di informazione del Cliente (Art. 22):</strong> Il Cliente si obbliga a fornire per iscritto e sotto la propria responsabilità tutte le informazioni necessarie e aggiornate relative all'identificazione del Cliente, dell'Esecutore e del Titolare Effettivo (con specificazione dei criteri di individuazione: proprietà &gt;25%, controllo o rappresentanza legale), nonché sullo scopo e sulla natura della prestazione e sulla provenienza dei fondi. Il Cliente è consapevole delle sanzioni penali previste dall'art. 55, comma 3 del D.Lgs. 231/2007 in caso di dichiarazioni mendaci o omesse.</p>
  <p><strong>2. Clausola Risolutiva Espressa e Obbligo di Astensione (Art. 42):</strong> L'impossibilità di effettuare o completare l'adeguata verifica per causa imputabile al Cliente, inclusa la mancata sottoscrizione del Modello AV.4 o il mancato conferimento delle informazioni sul Titolare Effettivo entro 30 giorni, costituisce causa di risoluzione di diritto del presente mandato ex art. 1456 c.c. e comporta l'obbligo di astensione o interruzione immediata dell'incarico da parte del Professionista (Modello AV.6).</p>
  <p><strong>3. Conservazione e Fascicolo del Cliente (Art. 31):</strong> Tutti i dati, i documenti identificativi e i modelli di valutazione del rischio (AV.1, AV.4, AV.7) saranno inseriti nel Fascicolo Specifico del Cliente e conservati dallo Studio per 10 anni dalla cessazione del rapporto professionale, garantendone la riservatezza e l'accessibilità alle Autorità di controllo (UIF, Guardia di Finanza).</p>

  <h3>ART. Y — INFORMATIVA SUL TRATTAMENTO DEI DATI PERSONALI (ARTT. 13–14 REG. UE 2016/679 — GDPR)</h3>
  <p><strong>1. Titolare del Trattamento e Basi Giuridiche:</strong> Titolare del trattamento è ${esc(studioNome)}, con studio in ${esc(studioInd)}, ${esc(studioComune)} (${esc(studioProv)}). Qualora lo Studio esegua l'elaborazione delle paghe su dati di dipendenti forniti dall'impresa cliente, opera quale Responsabile del trattamento ex <strong>art. 28 GDPR</strong> su istruzione del Cliente Titolare. I dati personali sono trattati lecitamente <strong>senza necessità di acquisire il consenso espresso</strong> sulla base di: esecuzione del mandato (<strong>art. 6, par. 1, lett. b GDPR</strong>), obblighi di legge tributari, previdenziali, lavoristici (L. 12/1979) e antiriciclaggio D.Lgs. 231/2007 (<strong>art. 6, par. 1, lett. c GDPR</strong>), dati particolari sanitari/sindacali in ambito fiscale/CAF e lavoristico (<strong>art. 9, par. 2, lett. b e g GDPR</strong>) e legittimo interesse del Titolare (<strong>art. 6, par. 1, lett. f GDPR</strong>).</p>
  <p><strong>2. Conservazione e Diritti (Artt. 15–22 e 77 GDPR):</strong> I dati sono trattati con misure di sicurezza adeguate da soggetti autorizzati (art. 29 GDPR), comunicati esclusivamente agli enti/soggetti necessari per l'incarico o per legge (AdE/Entratel, INPS, INAIL, INL, CCIAA, Cassa Edile, CAF, banche, UIF/GdF), conservati per <strong>10 anni</strong> dalla cessazione (art. 2220 c.c. e art. 31 D.Lgs. 231/2007). L'Interessato può esercitare i propri diritti via PEC (${esc(studioPec)}) o email (${esc(studioEmail)}) e proporre reclamo al Garante (www.garanteprivacy.it). Con la firma del presente mandato il Cliente attesta presa visione e ricevuta della presente informativa ai sensi dell'art. 13 GDPR.</p>

  <div class="f24-box">
    <h3 style="margin-top:0;border-bottom:none;">AUTORIZZAZIONE TRASMISSIONE TELEMATICA MODELLI F24 ENTRATEL</h3>
    <p>Il Cliente autorizza ${esc(studioNome)} (C.F. ${esc(studioCf)}), intermediario abilitato al servizio Entratel, a disporre gli ordini di pagamento delle imposte, contributi e tasse tramite modello F24 telematico a valere sul conto corrente bancario/postale del Cliente.<br/>
    <strong>IBAN del Cliente:</strong> <span class="mono">${esc(azienda.ibanRiferimento) || '____________________________________________________________'}</span><br/>
    Il Professionista metterà al corrente il Cliente degli importi e delle scadenze dei versamenti. Qualora il Cliente richieda (anche verbalmente) di sospendere l'invio di una delega, il Professionista si asterrà dall'invio rimanendo sollevato da ogni responsabilità per sanzioni o ritardi.</p>
  </div>

  <p style="margin-top:16px;"><strong>Luogo e data:</strong> ${esc(studioComune)}, lì ${dataOggi}</p>
  <div class="signatures">
    <div class="sig-col">
      <div class="sig-line"><strong>Firma del Cliente / Legale Rappresentante</strong><br/>(${esc(azienda.ragioneSociale)})</div>
    </div>
    <div class="sig-col">
      <div class="sig-line"><strong>Firma del Professionista</strong><br/>(${esc(studioNome)})</div>
    </div>
  </div>
</body>
</html>`
}
