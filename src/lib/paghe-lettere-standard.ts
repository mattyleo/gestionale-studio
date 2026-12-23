// src/lib/paghe-lettere-standard.ts
// Libreria di modelli giuslavoristici italiani pronti all'uso per l'Autocompilazione Lettere Paghe.
// Usata automaticamente quando il formulario caricato in Biblioteca IA non contiene lo specifico fac-simile richiesto
// (evitando di restituire testi errati come le schede Decreto Trasparenza CCNL).

import { formatTipoContrattoLabel } from '@/lib/paghe-templates'

export interface RisultatoLetteraStandard {
  codice: string
  titolo: string
  fonte: string
  testo: string
}

function fmtData(d?: Date | string | null): string {
  if (!d) return '____/____/________'
  const dt = new Date(d)
  return isNaN(dt.getTime()) ? '____/____/________' : dt.toLocaleDateString('it-IT')
}

function formatIndirizzo(obj?: { indirizzo?: string | null; cap?: string | null; comune?: string | null; provincia?: string | null } | null): string {
  if (!obj) return '________________________________'
  const parts = [
    obj.indirizzo,
    obj.cap,
    obj.comune,
    obj.provincia ? `(${obj.provincia})` : '',
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : '________________________________'
}

function formatRetribuzione(val?: any): string {
  if (val == null || val === '') return 'come previsto dal CCNL applicato'
  const n = Number(val)
  if (!isFinite(n)) return String(val)
  return `€ ${n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function generaLetteraStandardPaghe(params: {
  richiesta: string
  azienda: any
  dipendente: any
  istruzioniExtra?: string
}): RisultatoLetteraStandard {
  const { richiesta, azienda, dipendente, istruzioniExtra } = params
  const q = (richiesta || '').toLowerCase()
  const extra = (istruzioniExtra || '').trim()

  const azNome = azienda?.ragioneSociale || '[RAGIONE SOCIALE AZIENDA]'
  const azCf = azienda?.codiceFiscale || azienda?.partitaIva || '________________'
  const azPiva = azienda?.partitaIva || azienda?.codiceFiscale || '________________'
  const azSede = formatIndirizzo(azienda)
  const azComune = azienda?.comune || '________________'
  const azLegale = azienda?.legaleRappresentante || azienda?.referente || 'il Legale Rappresentante pro tempore'

  const dipNome = `${dipendente?.cognome || ''} ${dipendente?.nome || ''}`.trim() || '[COGNOME NOME LAVORATORE]'
  const dipCf = dipendente?.codiceFiscale || '________________'
  const dipIndirizzo = formatIndirizzo(dipendente)
  const dipDataAss = fmtData(dipendente?.dataAssunzione)
  const dipScad = fmtData(dipendente?.dataScadenzaContratto)
  const dipCcnl = dipendente?.ccnl || '[CCNL APPLICATO]'
  const dipLivello = dipendente?.livelloInquadramento || '[LIVELLO]'
  const dipMansione = dipendente?.qualificaMansione || '[MANSIONE / QUALIFICA]'
  const dipOrario = dipendente?.orarioTipo === 'PART_TIME'
    ? `Part-Time (${dipendente?.oreSettimanali || '___'} ore settimanali)`
    : `Tempo Pieno (${dipendente?.oreSettimanali || 40} ore settimanali)`
  const dipSedeLav = dipendente?.sedeLavoro || azSede
  const dipRetrib = formatRetribuzione(dipendente?.retribuzioneLordaMensile)
  const dipUnilav = dipendente?.codiceUnilav || '—'
  const numProrogheAttuali = Number(dipendente?.numeroProroghe ?? 0)
  const prossimaProroga = Math.min(4, numProrogheAttuali + 1)

  const intestazioneDestinatario = `Spett.le / Gentile Sig./Sig.ra
${dipNome}
C.F.: ${dipCf}
${dipIndirizzo}

${azComune}, lì ____/____/________`

  // 1. LETTERA DI DISTACCO TEMPORANEO (Art. 30 D.Lgs. 276/2003)
  if (q.includes('distacc')) {
    return {
      codice: 'DISTACCO',
      titolo: 'Lettera di distacco temporaneo del lavoratore (Art. 30 D.Lgs. 276/2003)',
      fonte: 'Modello Giuslavoristico Studio — Distacco (Art. 30 D.Lgs. 276/2003)',
      testo: `${intestazioneDestinatario}

OGGETTO: Comunicazione di distacco temporaneo ex art. 30 D.Lgs. n. 276/2003.

Gentile ${dipNome},

con la presente la sottoscritta impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), con sede in ${azSede}, in persona di ${azLegale}, Le comunica che, ai sensi e per gli effetti dell'art. 30 del D.Lgs. 10 settembre 2003, n. 276, per soddisfare un proprio specifico interesse produttivo ed organizzativo, dispone il Suo distacco temporaneo presso il soggetto distaccatario di seguito indicato:

1. SOGGETTO DISTACCATARIO E SEDE DI SVOLGIMENTO
Azienda / Ente distaccatario: ________________________________________________
Sede operativa del distacco: __________________________________________________
${extra ? `Dettagli / Disposizioni operative: ${extra}\n` : ''}
2. DURATA E TEMPORANEITÀ DEL DISTACCO
Il distacco avrà decorrenza dal ____/____/________ e termine presunto al ____/____/________ (salvo eventuale proroga o rientro anticipato che Le sarà comunicato per iscritto), permanendo comunque legato al perdurare dell'interesse produttivo della scrivente società.

3. MANSIONI, INQUADRAMENTO E POTERE DIRETTIVO
Durante il periodo di distacco Ella continuerà a svolgere le mansioni proprie del Suo attuale inquadramento (${dipMansione} — Livello ${dipLivello} — CCNL ${dipCcnl}) con regime orario ${dipOrario}.
Il potere direttivo, tecnico ed organizzativo funzionale allo svolgimento della prestazione sarà esercitato dal soggetto distaccatario, fermo restando che la titolarità del rapporto di lavoro subordinato, il potere disciplinare e l'intero trattamento economico, contributivo e assicurativo (INPS/INAIL) resteranno integralmente a carico della scrivente ${azNome}.

4. SICUREZZA SUL LAVORO (D.LGS. 81/2008)
Ai sensi dell'art. 3, comma 6, del D.Lgs. 81/2008, gli obblighi di informazione e formazione sui rischi specifici connessi allo svolgimento delle mansioni presso la sede di destinazione sono a carico della scrivente, mentre tutti gli ulteriori obblighi di prevenzione e protezione in loco gravano sul soggetto distaccatario.

5. CONSENSO DEL LAVORATORE (ART. 30, COMMA 3, D.LGS. 276/2003)
Qualora il distacco comporti un mutamento di mansioni ovvero il trasferimento a una unità produttiva sita a più di 50 km da quella a cui Ella è adibito/a (${dipSedeLav}), la sottoscrizione della presente vale altresì quale espresso consenso del lavoratore ai sensi di legge.

La preghiamo di restituire copia della presente debitamente firmata per ricevuta, presa visione ed integrale accettazione.

Distinti saluti.`,
    }
  }

  // 2. LETTERA DI PROROGA CONTRATTO A TEMPO DETERMINATO (Art. 21 D.Lgs. 81/2015)
  if (q.includes('prorog')) {
    return {
      codice: 'PROROGA_TD',
      titolo: 'Lettera di proroga contratto a tempo determinato (Art. 21 D.Lgs. 81/2015)',
      fonte: 'Modello Giuslavoristico Studio — Proroga Tempo Determinato (Art. 21 D.Lgs. 81/2015)',
      testo: `${intestazioneDestinatario}

OGGETTO: Proroga del contratto di lavoro a tempo determinato (Proroga n. ${prossimaProroga} di max 4 — Art. 21 D.Lgs. 81/2015).

Gentile ${dipNome},

facendo riferimento al contratto di lavoro subordinato a tempo determinato in essere tra Lei e la scrivente impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), stipulato con decorrenza dal ${dipDataAss} (UNILAV: ${dipUnilav}) e attualmente in scadenza il ${dipScad}, con la presente Le proponiamo la proroga del termine finale del rapporto di lavoro.

1. NUOVA DATA DI SCADENZA E CONTEGGIO PROROGHE
Il contratto di lavoro a tempo determinato viene prorogato fino al ____/____/________ (proroga n. ${prossimaProroga} nel limite massimo di 4 proroghe complessive nell'arco di 24 mesi previsto dall'art. 21 del D.Lgs. 81/2015).
${extra ? `Condizioni / Scadenza specificate: ${extra}\n` : ''}
2. CONDIZIONI CONTRATTUALI E CAUSALE (ART. 19 D.LGS. 81/2015)
Restano pienamente confermate tutte le altre condizioni normative ed economiche del contratto originario, tra cui:
- CCNL applicato: ${dipCcnl}
- Inquadramento e mansione: Livello ${dipLivello} — ${dipMansione}
- Orario di lavoro: ${dipOrario}
- Sede di lavoro: ${dipSedeLav}
- Retribuzione lorda mensile: ${dipRetrib}

Qualora per effetto della presente proroga la durata complessiva dei rapporti a tempo determinato superi i 12 mesi (entro il limite massimo di 24 mesi), la proroga è giustificata dalla seguente causale ex art. 19, comma 1, D.Lgs. 81/2015 (come modificato dal D.L. 48/2023):
[ ] Esigenze previste dal CCNL applicato;
[ ] Esigenze di natura tecnica, organizzativa o produttiva individuate dalle parti: ________________________________________________;
[ ] Esigenze sostitutive di altri lavoratori: ________________________________________________.

3. CONSENSO DEL LAVORATORE
Ai sensi dell'art. 21 del D.Lgs. 81/2015 la proroga è efficace solo previo consenso del lavoratore. La invitiamo pertanto a restituire copia della presente debitamente sottoscritta in segno di integrale accettazione.

Distinti saluti.`,
    }
  }

  // 3. TRASFORMAZIONE DA TEMPO DETERMINATO A TEMPO INDETERMINATO
  if (q.includes('trasformaz') || q.includes('indeterminat')) {
    return {
      codice: 'TRASFORMAZIONE_TI',
      titolo: 'Trasformazione contratto da tempo determinato a tempo indeterminato',
      fonte: 'Modello Giuslavoristico Studio — Trasformazione a Tempo Indeterminato',
      testo: `${intestazioneDestinatario}

OGGETTO: Trasformazione del contratto di lavoro da tempo determinato a tempo indeterminato.

Gentile ${dipNome},

con riferimento al contratto di lavoro subordinato a tempo determinato in essere con la scrivente impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), iniziato in data ${dipDataAss} (UNILAV: ${dipUnilav}) con scadenza originaria fissata al ${dipScad}, siamo lieti di comunicarLe la trasformazione del Suo rapporto di lavoro a TEMPO INDETERMINATO.

1. DECORRENZA DELLA TRASFORMAZIONE
A far data dal ____/____/________ il Suo rapporto di lavoro proseguirà senza soluzione di continuità a tempo indeterminato, con conservazione dell'anzianità di servizio già maturata dal ${dipDataAss}.
${extra ? `Ulteriori condizioni concordate: ${extra}\n` : ''}
2. CONFERMA DELLE CONDIZIONI CONTRATTUALI
Restano confermate tutte le vigenti condizioni contrattuali, normative ed economiche:
- CCNL applicato: ${dipCcnl}
- Inquadramento: Livello ${dipLivello} — Qualifica/Mansione: ${dipMansione}
- Regime orario: ${dipOrario}
- Sede di lavoro: ${dipSedeLav}
- Retribuzione lorda mensile: ${dipRetrib}
- Periodo di prova: già superato / non applicabile.

La preghiamo di restituire copia della presente debitamente sottoscritta per ricevuta ed integrale accettazione.

Distinti saluti.`,
    }
  }

  // 4. ACCORDO DI LAVORO AGILE / SMART WORKING (L. 81/2017)
  if (q.includes('agile') || q.includes('smart')) {
    return {
      codice: 'SMART_WORKING',
      titolo: 'Accordo individuale di lavoro agile / Smart Working (L. 81/2017)',
      fonte: 'Modello Giuslavoristico Studio — Lavoro Agile (Artt. 18-23 L. 81/2017)',
      testo: `${intestazioneDestinatario}

OGGETTO: Accordo individuale per lo svolgimento della prestazione lavorativa in modalità di lavoro agile (Smart Working — Artt. 18-23 Legge n. 81/2017).

TRA
La società / impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), con sede in ${azSede}, in persona di ${azLegale} ("Datore di Lavoro")
E
Il/La Sig./Sig.ra ${dipNome} (C.F. ${dipCf}), residente in ${dipIndirizzo}, dipendente assunto/a in data ${dipDataAss} con CCNL ${dipCcnl}, Livello ${dipLivello}, mansione ${dipMansione} ("Lavoratore")

SI CONVIENE E SI STIPULA QUANTO SEGUE:

1. OGGETTO E DURATA
Le parti concordano lo svolgimento della prestazione lavorativa parzialmente in modalità agile (senza precisi vincoli di luogo, entro i limiti massimi di durata giornaliera e settimanale dell'orario ${dipOrario}) a decorrere dal ____/____/________ [ ] a tempo indeterminato / [ ] fino al ____/____/________.
${extra ? `Modalità e giornate concordate: ${extra}\n` : 'Giornate di lavoro agile concordate: n. ___ giorni a settimana, previa programmazione con il responsabile aziendale.\n'}
2. LUOGO, STRUMENTI TECNOLOGICI E RISERVATEZZA
Il lavoratore individuerà luoghi idonei che garantiscano sicurezza, riservatezza dei dati aziendali (GDPR Reg. UE 2016/679) e connettività adeguata. Gli strumenti informatici assegnati dall'azienda devono essere custoditi con diligenza ed utilizzati esclusivamente per scopi lavorativi.

3. TEMPI DI RIPOSO E DIRITTO ALLA DISCONNESSIONE
Al lavoratore sono garantiti i riposi giornalieri e settimanali previsti dalla legge e dal CCNL ${dipCcnl}. Al di fuori della fascia di operatività concordata (dalle ____:____ alle ____:____) il lavoratore ha diritto alla disconnessione dalle strumentazioni tecnologiche e dalle piattaforme aziendali.

4. SICUREZZA SUL LAVORO E POTERE DIRETTIVO
Il Datore di Lavoro consegna l'informativa scritta annuale sui rischi generali e specifici connessi al lavoro agile ai sensi dell'art. 22 L. 81/2017. Restano invariati il trattamento economico (${dipRetrib}), l'inquadramento e il potere direttivo e disciplinare.

5. RECESSO
Ciascuna delle parti può recedere dal presente accordo con preavviso scritto non inferiore a 30 giorni (90 giorni per i lavoratori disabili ex art. 19 L. 81/2017), oppure senza preavviso in presenza di giustificato motivo.

Letto, confermato e sottoscritto.`,
    }
  }

  // 5. CONTESTAZIONE DISCIPLINARE (Art. 7 L. 300/1970)
  if (q.includes('disciplinar') || q.includes('contestaz')) {
    return {
      codice: 'CONTESTAZIONE_DISCIPLINARE',
      titolo: 'Lettera di contestazione disciplinare (Art. 7 Legge n. 300/1970)',
      fonte: 'Modello Giuslavoristico Studio — Contestazione Disciplinare (Art. 7 L. 300/1970)',
      testo: `${intestazioneDestinatario}
(Consegna a mani / Raccomandata A.R.)

OGGETTO: Contestazione di addebito disciplinare ai sensi dell'art. 7 della Legge 20 maggio 1970, n. 300 e del CCNL ${dipCcnl}.

Gentile ${dipNome},

con la presente la scrivente ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), ai sensi e per gli effetti dell'art. 7 della Legge n. 300/1970 (Statuto dei Lavoratori) nonché delle disposizioni disciplinari del vigente CCNL ${dipCcnl}, Le contesta formalmente il seguente comportamento tenuto nell'ambito del rapporto di lavoro in essere (Livello ${dipLivello} — ${dipMansione}):

DESCRIZIONE SPECIFICA DEI FATTI CONTESTATI:
${extra || 'In data ____/____/________, presso ______________________________, è stato riscontrato quanto segue:\n_____________________________________________________________________________\n_____________________________________________________________________________'}

Tale condotta costituisce violazione degli obblighi di diligenza, fedeltà e correttezza previsti dagli artt. 2104 e 2105 c.c. e dal vigente codice disciplinare aziendale/CCNL.

TERMINE PER LE GIUSTIFICAZIONI (ART. 7 L. 300/1970)
Ai sensi di legge, Ella ha facoltà di presentare eventuali giustificazioni scritte e/o di richiedere di essere ascoltato/a oralmente a propria difesa — anche con l'assistenza di un rappresentante dell'associazione sindacale cui aderisce o conferisce mandato — entro e non oltre il termine perentorio di 5 (cinque) giorni lavorativi/di calendario dal ricevimento della presente (ovvero il maggior termine eventualmente previsto dal CCNL ${dipCcnl}).

Decorso inutilmente tale termine, ovvero valutate le giustificazioni eventualmente rese, l'azienda si riserva di adottare i conseguenti provvedimenti disciplinari previsti dalla legge e dal CCNL.

Distinti saluti.`,
    }
  }

  // 6. VARIAZIONE ORARIO DI LAVORO (PART-TIME / FULL-TIME — D.Lgs. 81/2015)
  if (q.includes('orario') || q.includes('part-time') || q.includes('part time') || q.includes('full-time') || q.includes('full time')) {
    return {
      codice: 'VARIAZIONE_ORARIO',
      titolo: 'Accordo di variazione orario di lavoro (Part-Time / Full-Time)',
      fonte: 'Modello Giuslavoristico Studio — Variazione Orario (D.Lgs. 81/2015)',
      testo: `${intestazioneDestinatario}

OGGETTO: Accordo di variazione dell'orario di lavoro (Art. 8 D.Lgs. n. 81/2015).

Gentile ${dipNome},

facendo seguito agli accordi intercorsi, la scrivente impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}) Le conferma la modifica del Suo regime di orario di lavoro relativo al contratto in essere dal ${dipDataAss} (CCNL ${dipCcnl}, Livello ${dipLivello}, ${dipMansione}).

1. DECORRENZA E NUOVO REGIME ORARIO
A decorrere dal ____/____/________, l'attuale regime orario (${dipOrario}) viene modificato come segue:
${extra || '- Nuovo regime: [ ] Part-Time (___ ore settimanali, pari al ___%)  /  [ ] Tempo Pieno (40 ore settimanali)\n- Distribuzione settimanale e collocazione temporale: ____________________________________'}

2. TRATTAMENTO ECONOMICO E NORMATIVO
La retribuzione (attualmente ${dipRetrib}) e tutti gli istituti contrattuali e di legge (ferie, permessi/ROL, mensilità aggiuntive, TFR) saranno conseguentemente adeguati in proporzione alla nuova prestazione lavorativa, fermo restando ogni altro termine del contratto originario.

La preghiamo di restituire copia della presente debitamente sottoscritta per integrale accettazione.

Distinti saluti.`,
    }
  }

  // 7. LETTERA DI ASSUNZIONE CON PATTO DI PROVA
  if (q.includes('assunzion') || q.includes('prova')) {
    return {
      codice: 'ASSUNZIONE_PROVA',
      titolo: 'Lettera di assunzione con patto di prova (Art. 2096 c.c. — D.Lgs. 104/2022)',
      fonte: 'Modello Giuslavoristico Studio — Assunzione con Patto di Prova',
      testo: `${intestazioneDestinatario}

OGGETTO: Lettera di assunzione con patto di prova — ${formatTipoContrattoLabel(dipendente?.tipoContratto)}.

Gentile ${dipNome},

con la presente la sottoscritta impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), con sede in ${azSede}, in persona di ${azLegale}, Le conferma l'assunzione alle proprie dipendenze alle seguenti condizioni:

1. DECORRENZA E TIPOLOGIA CONTRATTUALE
Data di assunzione: ${dipDataAss} — Tipologia: ${formatTipoContrattoLabel(dipendente?.tipoContratto)}${dipendente?.dataScadenzaContratto ? ` (scadenza prevista: ${dipScad})` : ''}.
Codice UNILAV: ${dipUnilav}.

2. INQUADRAMENTO, MANSIONI E CCNL
CCNL applicato: ${dipCcnl}.
Livello di inquadramento: ${dipLivello} — Qualifica / Mansione: ${dipMansione}.

3. PATTO DI PROVA (ART. 2096 C.C. E ART. 7 D.LGS. 104/2022)
La presente assunzione è espressamente subordinata al positivo superamento di un periodo di prova di ${dipendente?.periodoProva || 'durata conforme al vigente CCNL applicato'}, durante il quale ciascuna delle parti potrà recedere liberamente dal contratto senza obbligo di preavviso né indennità sostitutiva.

4. SEDE E ORARIO DI LAVORO
Sede di lavoro: ${dipSedeLav}.
Orario di lavoro: ${dipOrario}.

5. TRATTAMENTO RETRIBUTIVO
La retribuzione lorda mensile è fissata in ${dipRetrib}, oltre mensilità aggiuntive e istituti previsti dal CCNL applicato.
${extra ? `\n6. CONDIZIONI PARTICOLARI\n${extra}\n` : ''}
La preghiamo di restituire copia della presente debitamente sottoscritta in segno di integrale accettazione del contratto e del patto di prova.

Distinti saluti.`,
    }
  }

  // 8. COMUNICAZIONE AZIENDALE GENERICA PRECOMPILATA (mai dump di un PDF sbagliato!)
  return {
    codice: 'COMUNICAZIONE_GENERICA',
    titolo: richiesta?.trim() || 'Comunicazione aziendale al lavoratore',
    fonte: 'Modello Giuslavoristico Studio — Comunicazione al Lavoratore',
    testo: `${intestazioneDestinatario}

OGGETTO: ${richiesta?.trim() || 'Comunicazione relativa al rapporto di lavoro'}.

Gentile ${dipNome},

con riferimento al rapporto di lavoro subordinato in essere con la scrivente impresa ${azNome} (C.F. ${azCf} / P.IVA ${azPiva}), con sede in ${azSede}, instaurato in data ${dipDataAss} (CCNL ${dipCcnl}, Livello ${dipLivello}, mansione ${dipMansione}, orario ${dipOrario}), con la presente Le comunichiamo quanto segue:

${extra || '[Inserire qui il dettaglio della comunicazione / disposizione richiesta]'}

Restano invariate tutte le ulteriori condizioni contrattuali, normative ed economiche in vigore.

La preghiamo di restituire copia della presente debitamente sottoscritta per ricevuta e presa visione.

Distinti saluti.`,
  }
}
