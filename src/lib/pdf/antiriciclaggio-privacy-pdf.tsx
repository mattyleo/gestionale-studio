// src/lib/pdf/antiriciclaggio-privacy-pdf.tsx
// Informativa sul Trattamento dei Dati Personali conforme agli artt. 13 e 14 Reg. (UE) 2016/679 (GDPR)
// e D.Lgs. 196/2003 (come modificato dal D.Lgs. 101/2018).
// Formato ufficiale Studio: NESSUNA casella di consenso ("Autorizzo/Non autorizzo") per mandato e obblighi di legge,
// basi giuridiche esplicite Artt. 6.1.b / 6.1.c / 6.1.f e Art. 9.2.b-g GDPR, distinzione Titolare/Responsabile ex Art. 28 GDPR,
// e chiusura con Attestazione di Presa Visione e Ricevuta dell'Informativa (Art. 13 GDPR).

import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: {
    paddingTop: 26,
    paddingBottom: 36,
    paddingHorizontal: 34,
    fontSize: 8.2,
    fontFamily: 'Helvetica',
    color: '#1e293b',
    lineHeight: 1.38,
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
  },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottom: '0.75pt solid #94a3b8',
    paddingBottom: 4,
    marginBottom: 10,
    fontSize: 7,
    color: '#1e3a8a',
    fontFamily: 'Helvetica-Bold',
  },
  studioHeaderBox: {
    borderTop: '1.5pt solid #1e3a8a',
    borderBottom: '1.5pt solid #1e3a8a',
    paddingVertical: 7,
    paddingHorizontal: 8,
    marginBottom: 10,
    textAlign: 'center',
  },
  studioTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  studioSub: {
    fontSize: 7.4,
    color: '#475569',
    lineHeight: 1.35,
  },
  docTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    textAlign: 'center',
    textTransform: 'uppercase',
    marginTop: 2,
    marginBottom: 3,
  },
  docNorma: {
    fontSize: 8,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 10,
  },
  clientBox: {
    border: '0.75pt solid #94a3b8',
    marginBottom: 10,
  },
  clientBoxHeader: {
    backgroundColor: '#eff6ff',
    borderBottom: '0.75pt solid #94a3b8',
    paddingVertical: 4,
    paddingHorizontal: 7,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
  },
  clientGridRow: {
    flexDirection: 'row',
    borderBottom: '0.5pt solid #cbd5e1',
  },
  clientCellLeft: {
    width: '56%',
    paddingVertical: 5,
    paddingHorizontal: 7,
    borderRight: '0.5pt solid #cbd5e1',
  },
  clientCellRight: {
    width: '44%',
    paddingVertical: 5,
    paddingHorizontal: 7,
  },
  clientFieldLabel: {
    fontSize: 7.4,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    marginBottom: 2,
  },
  clientFieldValue: {
    fontSize: 8.2,
    color: '#1e293b',
    minHeight: 10,
  },
  ambitoRow: {
    paddingVertical: 5,
    paddingHorizontal: 7,
    fontSize: 7.8,
    color: '#0f172a',
  },
  sectionHeading: {
    fontSize: 9.2,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    marginTop: 7,
    marginBottom: 3,
  },
  paragraph: {
    fontSize: 8.1,
    color: '#1e293b',
    textAlign: 'justify',
    marginBottom: 4,
  },
  bulletItem: {
    flexDirection: 'row',
    marginBottom: 4,
    paddingLeft: 6,
  },
  bulletDot: {
    width: 10,
    fontSize: 8.5,
    color: '#1e3a8a',
    fontFamily: 'Helvetica-Bold',
  },
  bulletText: {
    flex: 1,
    fontSize: 8.1,
    color: '#1e293b',
    textAlign: 'justify',
  },
  attestazioneBox: {
    marginTop: 12,
    border: '1pt solid #1e3a8a',
    backgroundColor: '#f8fafc',
  },
  attestazioneHeader: {
    backgroundColor: '#eff6ff',
    borderBottom: '0.75pt solid #1e3a8a',
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    fontSize: 8.2,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    textTransform: 'uppercase',
  },
  attestazioneBody: {
    padding: 9,
  },
  signLineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    fontSize: 8,
    color: '#0f172a',
  },
  footer: {
    position: 'absolute',
    bottom: 14,
    left: 34,
    right: 34,
    borderTop: '0.5pt solid #cbd5e1',
    paddingTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7,
    color: '#64748b',
  },
})

function formatDate(d: any): string {
  if (!d) return '____/____/________'
  try {
    return new Intl.DateTimeFormat('it-IT').format(new Date(d))
  } catch {
    return '____/____/________'
  }
}

export function AntiriciclaggioPrivacyDocument({
  azienda,
  emittente,
}: {
  azienda: any
  emittente: any
}) {
  const rawDenom = (emittente?.denominazione || 'Dott. Antonio Tuzio')
    .replace(/^STUDIO\s+COMMERCIALE\s+/i, '')
    .trim()
  const studioNome = rawDenom || 'Dott. Antonio Tuzio'
  const studioPIVA = emittente?.partitaIva || '05389400481'
  const studioCF = emittente?.codiceFiscale || 'TZUNTN69A16D612E'
  const studioIndirizzo = emittente?.indirizzo || 'Via Umberto Poli 9/B'
  const studioCap = emittente?.cap || '42123'
  const studioComune = emittente?.comune || "Reggio nell'Emilia"
  const studioProv = emittente?.provincia || 'RE'
  const studioTel = emittente?.telefono || '0522/331628'
  const studioPec = emittente?.pec || 'studiotuzio@legalmail.it'
  const studioEmail =
    emittente?.email && !emittente.email.includes('postmaster') && !emittente.email.includes('infooizut')
      ? emittente.email
      : 'antoniotuzio@cafcgnrostanuova.it'

  // Pre-spunta automatica dell'ambito prestazione in base ai dati azienda
  const regime = String(azienda?.regimeContabile || '').toUpperCase()
  const settore = String(azienda?.settoreAttivita || '').toUpperCase()
  const tipoSogg = String(azienda?.tipoSoggetto || '').toUpperCase()

  const isCaf = settore === 'CAF' || (!azienda?.partitaIva && tipoSogg === 'PERSONA_FISICA')
  const isForfetario = regime === 'FORFETTARIO'
  const isPaghe = settore === 'PAGHE' || settore === 'MISTO'
  const isConsulenzaLavoro = settore === 'PAGHE' || settore === 'MISTO'

  const check = (flag: boolean) => (flag ? '[X]' : '[ ]')

  const cfPiva = [
    azienda?.codiceFiscale ? `C.F. ${azienda.codiceFiscale}` : '',
    azienda?.partitaIva ? `P.IVA ${azienda.partitaIva}` : '',
  ]
    .filter(Boolean)
    .join('  /  ')

  const contattiCliente = [
    azienda?.pec ? `PEC: ${azienda.pec}` : '',
    azienda?.emailAmministrativa ? `Email: ${azienda.emailAmministrativa}` : '',
    azienda?.telefono ? `Tel: ${azienda.telefono}` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Document title={`Informativa_Privacy_GDPR_${azienda?.ragioneSociale || 'Cliente'}`}>
      {/* PAGINA 1: Intestazione, Dati Interessato, Punti 1–3 */}
      <Page size="A4" style={styles.page}>
        <View style={styles.topMeta}>
          <Text>INFORMATIVA PRIVACY GDPR — {studioNome.toUpperCase()}</Text>
          <Text>REG. UE 2016/679</Text>
        </View>

        <View style={styles.studioHeaderBox}>
          <Text style={styles.studioTitle}>
            {studioNome} — DOTTORE COMMERCIALISTA E REVISORE LEGALE
          </Text>
          <Text style={styles.studioSub}>
            Albo Dottori Commercialisti ed Esperti Contabili di Reggio Emilia n. 742/A · Registro Revisori Legali n. 132197
          </Text>
          <Text style={styles.studioSub}>
            Sede Studio: {studioIndirizzo} – {studioCap} {studioComune} ({studioProv}) · C.F. {studioCF} · P.IVA {studioPIVA}
          </Text>
          <Text style={styles.studioSub}>
            Tel. {studioTel} · PEC: {studioPec} · Email: {studioEmail}
          </Text>
        </View>

        <Text style={styles.docTitle}>INFORMATIVA SUL TRATTAMENTO DEI DATI PERSONALI</Text>
        <Text style={styles.docNorma}>
          Ai sensi degli artt. 13 e 14 del Regolamento (UE) 2016/679 (GDPR) e del D.Lgs. 196/2003 (come modificato dal D.Lgs. 101/2018)
        </Text>

        {/* Tabella Dati dell'Interessato / Cliente */}
        <View style={styles.clientBox}>
          <Text style={styles.clientBoxHeader}>DATI DELL&apos;INTERESSATO / CLIENTE</Text>
          <View style={styles.clientGridRow}>
            <View style={styles.clientCellLeft}>
              <Text style={styles.clientFieldLabel}>Cognome e Nome / Ragione Sociale:</Text>
              <Text style={[styles.clientFieldValue, styles.bold]}>
                {azienda?.ragioneSociale || '________________________________________'}
              </Text>
            </View>
            <View style={styles.clientCellRight}>
              <Text style={styles.clientFieldLabel}>Codice Fiscale / Partita IVA:</Text>
              <Text style={styles.clientFieldValue}>
                {cfPiva || '_____________________________'}
              </Text>
            </View>
          </View>
          <View style={styles.clientGridRow}>
            <View style={styles.clientCellLeft}>
              <Text style={styles.clientFieldLabel}>Legale Rappresentante (se società/ente):</Text>
              <Text style={styles.clientFieldValue}>
                {azienda?.legaleRappresentante || azienda?.referente || '________________________________________'}
              </Text>
            </View>
            <View style={styles.clientCellRight}>
              <Text style={styles.clientFieldLabel}>Email / PEC e Recapito Telefonico:</Text>
              <Text style={styles.clientFieldValue}>
                {contattiCliente || '_____________________________'}
              </Text>
            </View>
          </View>
          <View style={styles.ambitoRow}>
            <Text>
              <Text style={styles.bold}>Ambito della prestazione (barrare le voci): </Text>
              {check(isCaf)} Persone Fisiche / CAF / 730   {check(isForfetario)} Regime Forfetario   {check(isPaghe)} Paghe e Contributi   {check(isConsulenzaLavoro)} Consulenza del Lavoro
            </Text>
          </View>
        </View>

        {/* 1. Titolare del Trattamento */}
        <Text style={styles.sectionHeading}>1. Titolare del Trattamento e Dati di Contatto</Text>
        <Text style={styles.paragraph}>
          Il Titolare del trattamento dei dati personali è il <Text style={styles.bold}>{studioNome}</Text>, Dottore Commercialista e Revisore Legale, con studio in {studioIndirizzo}, {studioCap} {studioComune} ({studioProv}), C.F. {studioCF}, P.IVA {studioPIVA}, contattabile all&apos;indirizzo PEC <Text style={styles.bold}>{studioPec}</Text>, all&apos;indirizzo email <Text style={styles.bold}>{studioEmail}</Text> o al numero telefonico <Text style={styles.bold}>{studioTel}</Text>. Qualora lo Studio esegua l&apos;elaborazione delle paghe su dati di dipendenti forniti dall&apos;impresa cliente, lo Studio opera quale Responsabile del trattamento ex art. 28 GDPR su istruzione del Cliente Titolare.
        </Text>

        {/* 2. Categorie di Dati Personali Trattati */}
        <Text style={styles.sectionHeading}>2. Categorie di Dati Personali Trattati</Text>
        <Text style={styles.paragraph}>
          Nell&apos;ambito dell&apos;attività professionale richiesta, lo Studio tratta dati personali comuni (dati anagrafici, codice fiscale, partita IVA, estremi dei documenti d&apos;identità, recapiti telefonici ed elettronici, dati bancari, situazione reddituale, patrimoniale e contabile) e, laddove strettamente necessario per l&apos;espletamento di pratiche fiscali/CAF (es. detrazioni per spese sanitarie o disabilità) o per l&apos;amministrazione del personale e consulenza del lavoro (es. certificati di malattia, infortuni, maternità, permessi ex L. 104/1992, adesioni sindacali), anche <Text style={styles.bold}>categorie particolari di dati personali</Text> ai sensi dell&apos;art. 9 del GDPR.
        </Text>

        {/* 3. Finalità del Trattamento e Basi Giuridiche */}
        <Text style={styles.sectionHeading}>3. Finalità del Trattamento e Basi Giuridiche (Artt. 6 e 9 GDPR)</Text>
        <Text style={styles.paragraph}>
          I dati personali sono trattati lecitamente <Text style={styles.bold}>senza necessità di acquisire il consenso espresso dell&apos;Interessato</Text>, per le seguenti finalità e sulle corrispondenti basi giuridiche:
        </Text>

        <View style={styles.bulletItem}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>
            <Text style={styles.bold}>Esecuzione del mandato professionale e misure precontrattuali (Art. 6, par. 1, lett. b GDPR): </Text>
            redazione e invio di dichiarazioni fiscali e pratiche CAF (Mod. 730, Mod. Redditi PF, successioni); apertura e gestione fiscale di posizioni in regime forfetario RF19, contabilità semplificata e ordinaria; elaborazione cedolini paga, adempimenti UNILAV/INPS/INAIL/CU/770; consulenza del lavoro, contrattualistica e assistenza per rapporti autonomi occasionali, contenziosi e conciliazioni.
          </Text>
        </View>

        <View style={styles.bulletItem}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>
            <Text style={styles.bold}>Adempimento di obblighi di legge (Art. 6, par. 1, lett. c GDPR): </Text>
            osservanza della normativa tributaria, previdenziale, assicurativa, lavoristica (L. 12/1979), contabile, nonché degli obblighi di identificazione, adeguata verifica della clientela, individuazione del Titolare Effettivo e conservazione previsti dalla normativa <Text style={styles.bold}>Antiriciclaggio (D.Lgs. 231/2007)</Text> e dalle Regole Tecniche CNDCEC/CNOCDL vigenti.
          </Text>
        </View>

        <View style={styles.bulletItem}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>
            <Text style={styles.bold}>Gestione di dati particolari in ambito fiscale e lavoristico (Art. 9, par. 2, lett. b e g GDPR): </Text>
            trattamento di dati relativi alla salute o all&apos;appartenenza sindacale indispensabili per assolvere gli obblighi ed esercitare i diritti specifici in materia di diritto del lavoro, sicurezza sociale e assistenza fiscale.
          </Text>
        </View>

        <View style={styles.bulletItem}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>
            <Text style={styles.bold}>Legittimo interesse del Titolare (Art. 6, par. 1, lett. f GDPR): </Text>
            gestione amministrativa e contabile interna dello Studio, fatturazione, recupero crediti e tutela o difesa dei diritti del Titolare in sede stragiudiziale e giudiziaria.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text>Studio {studioNome} — {studioIndirizzo}, {studioComune} ({studioProv})</Text>
          <Text>Pagina 1 di 2</Text>
        </View>
      </Page>

      {/* PAGINA 2: Punti 4–8 + Attestazione di Presa Visione e Ricevuta (NO caselle di consenso) */}
      <Page size="A4" style={styles.page}>
        <View style={styles.topMeta}>
          <Text>INFORMATIVA PRIVACY GDPR — {studioNome.toUpperCase()}</Text>
          <Text>REG. UE 2016/679</Text>
        </View>

        {/* 4. Natura del Conferimento */}
        <Text style={styles.sectionHeading}>4. Natura del Conferimento dei Dati</Text>
        <Text style={styles.paragraph}>
          Il conferimento dei dati personali è necessario per l&apos;esecuzione dell&apos;incarico professionale e obbligatorio per l&apos;adempimento degli obblighi fiscali, previdenziali e antiriciclaggio. L&apos;eventuale rifiuto di fornire i dati richiesti comporta l&apos;impossibilità per lo Studio di instaurare o proseguire il rapporto professionale (incluso l&apos;obbligo di astensione previsto dall&apos;art. 42 del D.Lgs. 231/2007).
        </Text>

        {/* 5. Modalità di Trattamento */}
        <Text style={styles.sectionHeading}>5. Modalità di Trattamento, Sicurezza e Soggetti Autorizzati</Text>
        <Text style={styles.paragraph}>
          Il trattamento avviene mediante strumenti cartacei e informatici, con l&apos;adozione di misure tecniche e organizzative idonee a garantire la riservatezza, l&apos;integrità e la disponibilità dei dati (controlli di accesso, backup e tracciabilità). I dati sono trattati dal Titolare e da eventuale personale interno o collaboratori formalmente autorizzati e istruiti ai sensi dell&apos;art. 29 del GDPR, nonché da fornitori di software gestionali e servizi IT nominati Responsabili del trattamento ex art. 28 GDPR.
        </Text>

        {/* 6. Destinatari della Comunicazione */}
        <Text style={styles.sectionHeading}>6. Destinatari della Comunicazione e Trasferimento Dati</Text>
        <Text style={styles.paragraph}>
          I dati possono essere comunicati a soggetti pubblici e privati esclusivamente nei limiti necessari allo svolgimento dell&apos;incarico o per obbligo di legge: Agenzia delle Entrate (anche tramite servizio Entratel/cassetto fiscale), INPS, INAIL, Ispettorato Nazionale del Lavoro, Centri per l&apos;Impiego, Camere di Commercio (Registro Imprese), Cassa Edile, fondi di previdenza complementare, CAF nazionale convenzionato, istituti di credito (per deleghe F24 o pagamenti), autorità di vigilanza e controllo (UIF, Guardia di Finanza, MEF in materia antiriciclaggio), nonché consulenti legali e assicurativi dello Studio. I dati non sono oggetto di diffusione né di trasferimento verso Paesi extra-UE privi di garanzie adeguate ai sensi del Capo V del GDPR.
        </Text>

        {/* 7. Periodo di Conservazione */}
        <Text style={styles.sectionHeading}>7. Periodo di Conservazione dei Dati</Text>
        <Text style={styles.paragraph}>
          I dati personali e la relativa documentazione sono conservati per tutta la durata del rapporto professionale e, successivamente alla sua cessazione o all&apos;ultimazione della prestazione, per un periodo di <Text style={styles.bold}>10 anni</Text> in adempimento degli obblighi civilistici (art. 2220 c.c.), fiscali e della disciplina antiriciclaggio (art. 31 D.Lgs. 231/2007), salvo un maggior termine reso necessario da contenziosi in corso.
        </Text>

        {/* 8. Diritti dell'Interessato */}
        <Text style={styles.sectionHeading}>8. Diritti dell&apos;Interessato e Reclamo al Garante</Text>
        <Text style={styles.paragraph}>
          In ogni momento l&apos;Interessato può esercitare i diritti riconosciuti dagli artt. 15–22 del GDPR — diritto di accesso ai propri dati, rettifica, cancellazione (nei limiti consentiti dagli obblighi di conservazione di legge), limitazione del trattamento, portabilità dei dati e opposizione — inviando una richiesta al Titolare via PEC all&apos;indirizzo <Text style={styles.bold}>{studioPec}</Text> o via email a <Text style={styles.bold}>{studioEmail}</Text>. L&apos;Interessato ha inoltre il diritto di proporre reclamo all&apos;Autorità di controllo (Garante per la Protezione dei Dati Personali, www.garanteprivacy.it) ai sensi dell&apos;art. 77 del GDPR.
        </Text>

        {/* Attestazione di Presa Visione e Ricevuta (NESSUNA casella di consenso) */}
        <View style={styles.attestazioneBox} wrap={false}>
          <Text style={styles.attestazioneHeader}>
            ATTESTAZIONE DI PRESA VISIONE E RICEVUTA DELL&apos;INFORMATIVA (ART. 13 GDPR)
          </Text>
          <View style={styles.attestazioneBody}>
            <Text style={styles.paragraph}>
              Il/La sottoscritto/a, nella qualità sopra indicata, dichiara di aver ricevuto, letto e compreso la presente Informativa sul trattamento dei dati personali resa da <Text style={styles.bold}>{studioNome}</Text> ai sensi degli artt. 13 e 14 del Regolamento (UE) 2016/679 (GDPR).
            </Text>
            <View style={styles.signLineRow}>
              <Text>
                Luogo e data: {studioComune}, lì {formatDate(azienda?.privacyData)}
              </Text>
              <Text>
                Firma leggibile dell&apos;Interessato / Legale Rappresentante: ____________________________
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>Studio {studioNome} — {studioIndirizzo}, {studioComune} ({studioProv})</Text>
          <Text>Pagina 2 di 2</Text>
        </View>
      </Page>
    </Document>
  )
}

export async function generaAntiriciclaggioPrivacyPDF(azienda: any, emittente: any): Promise<Buffer> {
  return await renderToBuffer(<AntiriciclaggioPrivacyDocument azienda={azienda} emittente={emittente} />)
}
