// src/lib/ccnl-trasparenza.ts
// Schede Ufficiali di Trasparenza Contrattuale (Modello Rausei ex D.Lgs. 104/2022)
// per i principali CCNL dello Studio + Informativa e Modulo Trattamento Integrativo (Art. 1 D.L. 3/2020)

export interface SchedaCcnlTrasparenza {
  codiceCnel: string
  titolo: string
  sottotitolo: string
  partiFirmatarie: string
  contenutoHtml: string
}

export const SCHEDE_CCNL_TRASPARENZA: SchedaCcnlTrasparenza[] = [
  {
    codiceCnel: 'H011',
    titolo: 'CCNL Terziario, Distribuzione e Servizi — Confcommercio (CNEL H011)',
    sottotitolo: 'Accordo di Rinnovo 22 e 28 Marzo 2024 — Minimi 01/11/2025 e 01/11/2026',
    partiFirmatarie:
      'Parte Datoriale: CONFCOMMERCIO - Imprese per l\'Italia | Parte Sindacale: FILCAMS-CGIL, FISASCAT-CISL, UILTUCS-UIL',
    contenutoHtml: `
      <h3 style="color:#1e3a8a;margin:0 0 4px 0;">INFORMATIVA DI TRASPARENZA CONTRATTUALE (D.LGS. 104/2022)</h3>
      <p style="margin:0 0 10px 0;font-size:9.5pt;color:#475569;"><strong>CCNL Terziario, Distribuzione e Servizi — Confcommercio (Codice CNEL H011)</strong> • Rinnovo 22/28 Marzo 2024</p>
      <p><strong>1. Parti Firmatarie:</strong> CONFCOMMERCIO - Imprese per l'Italia (Parte Datoriale) e FILCAMS-CGIL, FISASCAT-CISL, UILTUCS-UIL (Parte Sindacale).</p>
      <p><strong>2. Minimi Retributivi Tabellari (01/11/2025 e 01/11/2026):</strong></p>
      <table style="width:100%;border-collapse:collapse;font-size:8.5pt;margin-bottom:8px;">
        <tr style="background:#e2e8f0;"><th style="border:1px solid #cbd5e1;padding:3px;">Livello</th><th style="border:1px solid #cbd5e1;padding:3px;">Paga Base 11/2025</th><th style="border:1px solid #cbd5e1;padding:3px;">Paga Base 11/2026</th><th style="border:1px solid #cbd5e1;padding:3px;">Conting. + EDR</th><th style="border:1px solid #cbd5e1;padding:3px;">3° Elem.</th><th style="border:1px solid #cbd5e1;padding:3px;">Totale 11/2026</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Quadro</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2.183,09</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2.243,85</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 540,37</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 2.786,29</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">1° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.966,54</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2.021,28</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 537,52</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 2.560,87</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">2° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.701,04</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.748,39</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 532,54</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 2.283,00</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">3° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.453,94</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.494,41</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 527,90</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 2.024,38</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">4° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.257,46</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.292,46</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 524,22</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.818,75</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">5° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.136,07</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.167,69</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 521,94</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.691,70</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">6° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.019,94</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.048,33</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 519,76</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2,07</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.570,16</strong></td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">7° Livello</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 873,22</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 897,53</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 517,51</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 5,16</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.420,20</strong></td></tr>
      </table>
      <p><strong>3. Mensilità Aggiuntive &amp; Maggiorazioni:</strong> 13ª mensilità (entro 24 dicembre) e 14ª mensilità (entro 1° luglio). Straordinari: 15% (41ª–48ª ora), 20% (&gt;48ª ora), 30% festivo/domenicale, 50% notturno (22:00–06:00). Scatti: fino a 10 triennali.</p>
      <p><strong>4. Periodo di Prova:</strong> Quadri e 1° liv.: 6 mesi calendario; 2°/3°/4°/5° liv.: 60 gg lavoro effettivo; 6°/7° liv.: 45 gg lavoro effettivo.</p>
      <p><strong>5. Orario, Ferie &amp; Permessi (ROL):</strong> 40 ore/sett. su 5 o 6 gg (divisore orario 168, giornaliero 26). Ferie: 26 gg lavorativi/anno. Permessi: 32h ex festività + 56h ROL (fino a 15 dip.) o 72h ROL (&gt;15 dip.), con maturazione graduale per nuovi assunti (0h ROL primi 2 anni, 50% 3°–4° anno, 100% dal 5° anno).</p>
      <p><strong>6. Preavviso (decorrenza 1° o 16° del mese):</strong> Fino a 5 anni: Quadri/1° 60gg, 2°/3° 30gg, 4°/5° 20gg, 6°/7° 15gg (dimezzato in caso di dimissioni volontarie).</p>
      <p><strong>7. Bilateralità &amp; Welfare Obbligatori:</strong> <strong>Fondo EST</strong> (€ 12/mese × 12 mens. ditta; sanzione omessa adesione: EDR € 16 × 14 mens.); <strong>Cassa QU.A.S.</strong> (Quadri € 350/anno ditta); <strong>EBT</strong> (0,10% ditta + 0,05% lav.; sanzione 0,30% × 14 mens.); <strong>Fondo Fon.Te.</strong> (0,55% ditta se lav. versa 0,55%).</p>
    `,
  },
  {
    codiceCnel: 'H05Y',
    titolo: 'CCNL Turismo Confcommercio — Pubblici Esercizi (CNEL H05Y)',
    sottotitolo: 'Rinnovo 5 Giugno 2024 (vigenza 01/06/2024 – 31/12/2027)',
    partiFirmatarie:
      'Parte Datoriale: FIPE, ANGEM, Legacoop, Confcooperative, Agci-Servizi con CONFCOMMERCIO | Parte Sindacale: FILCAMS-CGIL, FISASCAT-CISL, UILTUCS-UIL',
    contenutoHtml: `
      <h3 style="color:#1e3a8a;margin:0 0 4px 0;">INFORMATIVA DI TRASPARENZA CONTRATTUALE (D.LGS. 104/2022)</h3>
      <p style="margin:0 0 10px 0;font-size:9.5pt;color:#475569;"><strong>CCNL Turismo Confcommercio — Pubblici Esercizi (Codice CNEL H05Y)</strong> • Rinnovo 5 Giugno 2024</p>
      <p><strong>1. Parti Firmatarie &amp; Vigenza:</strong> FIPE, ANGEM, Legacoop, Confcooperative, Agci-Servizi (con CONFCOMMERCIO) e FILCAMS-CGIL, FISASCAT-CISL, UILTUCS-UIL. Scadenza: 31/12/2027.</p>
      <p><strong>2. Minimi Retributivi Tabellari (Accordo 5 Giugno 2024 — Paga Base + Contingenza):</strong></p>
      <table style="width:100%;border-collapse:collapse;font-size:8.5pt;margin-bottom:8px;">
        <tr style="background:#e2e8f0;"><th style="border:1px solid #cbd5e1;padding:3px;">Livello</th><th style="border:1px solid #cbd5e1;padding:3px;">01/06/2025</th><th style="border:1px solid #cbd5e1;padding:3px;">01/06/2026</th><th style="border:1px solid #cbd5e1;padding:3px;">01/06/2027</th><th style="border:1px solid #cbd5e1;padding:3px;">Contingenza</th><th style="border:1px solid #cbd5e1;padding:3px;">Ind. Funz.</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Quadro A / B</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.848,80 / 1.669,47</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.914,58 / 1.728,87</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.963,91 / 1.773,42</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 542,19 / 537,12</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 75 / 70</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">1° / 2° Liv.</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.511,98 / 1.332,91</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.565,79 / 1.380,34</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.606,15 / 1.415,91</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 536,24 / 531,20</td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">3° / 4° Liv.</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.225,02 / 1.124,39</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.268,61 / 1.164,39</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.301,30 / 1.194,39</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 527,91 / 524,64</td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">5° / 6°S Liv.</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.018,38 / 957,29</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.054,61 / 991,34</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.081,78 / 1.016,88</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 522,09 / 520,38</td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">6° / 7° Liv.</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 934,97 / 839,31</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 968,23 / 869,17</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 993,18 / 891,57</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 520,25 / 518,22</td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
      </table>
      <p><strong>3. Patto di Prova (Art. 110):</strong> Quadri A/B 180gg, 1° 150gg, 2° 75gg, 3° 45gg, 4°/5° 30gg, 6°S 20gg, 6°/7° 15gg di effettivo lavoro (stagionali: 10gg).</p>
      <p><strong>4. Orario, Ferie &amp; ROL:</strong> 40 ore/sett. (divisore orario 172, giornaliero 26). Ferie: 26 gg/anno. Permessi: 72h ROL + 32h ex festività (nuovi assunti: 32h ROL anni 1-2, 36h anni 3-4, 72h dal 5° anno).</p>
      <p><strong>5. Mensilità, Maggiorazioni &amp; Malattia:</strong> 13ª (dicembre) e 14ª (luglio). Straordinario diurno 30%, notturno 60%, ordinario notturno 25%, festivo 20%, domenicale 10%, supplementare part-time 30%. Malattia: comporto 180gg/anno civile; carenza integrata al 100% solo per eventi &gt; 5 giorni (art. 190).</p>
      <p><strong>6. Bilateralità &amp; Welfare:</strong> <strong>Fondo EST</strong> (€ 12/mese × 12 mens., € 15 dal 01/01/2027; sanzione omessa adesione EDR € 16 × 14 mens.); <strong>Cassa Qu.A.S.</strong> (Quadri € 380/anno dal 2026); <strong>Fondo Fon.Te.</strong> (0,55% ditta + 0,55% lav.).</p>
      <p><strong>7. Preavviso (decorrenza 1° o 16° del mese):</strong> Fino a 5 anni: Quadri 4 mesi (dim. 45gg), 1° 2 mesi (dim. 45gg), 2°/3° 1 mese (dim. 20gg), 4°/5° 20gg (dim. 15gg), 6°S/6°/7° 15gg (dim. 10gg).</p>
    `,
  },
  {
    codiceCnel: 'C030',
    titolo: 'CCNL Area Meccanica Artigianato (CNEL C030)',
    sottotitolo: 'Accordo Economico 21 Dicembre 2023 — Aggiornato fino al 31/12/2026',
    partiFirmatarie:
      'Parte Datoriale: CONFARTIGIANATO, CNA, CASARTIGIANI, C.L.A.A.I. | Parte Sindacale: FIOM-CGIL, FIM-CISL, UILM-UIL',
    contenutoHtml: `
      <h3 style="color:#1e3a8a;margin:0 0 4px 0;">INFORMATIVA DI TRASPARENZA CONTRATTUALE (D.LGS. 104/2022)</h3>
      <p style="margin:0 0 10px 0;font-size:9.5pt;color:#475569;"><strong>CCNL Area Meccanica Artigianato (Codice CNEL C030)</strong> • Accordo 21/12/2023 (fino al 31/12/2026)</p>
      <p><strong>1. Parti Firmatarie:</strong> CONFARTIGIANATO, CNA, CASARTIGIANI, C.L.A.A.I. (Parte Datoriale) e FIOM-CGIL, FIM-CISL, UILM-UIL (Parte Sindacale).</p>
      <p><strong>2. Minimi Contrattuali Conglobati (fino al 31/12/2026):</strong></p>
      <table style="width:100%;border-collapse:collapse;font-size:8.5pt;margin-bottom:8px;">
        <tr style="background:#e2e8f0;"><th style="border:1px solid #cbd5e1;padding:3px;">Liv.</th><th style="border:1px solid #cbd5e1;padding:3px;">Profilo</th><th style="border:1px solid #cbd5e1;padding:3px;">01/07/2025</th><th style="border:1px solid #cbd5e1;padding:3px;">01/03/2026</th><th style="border:1px solid #cbd5e1;padding:3px;">01/11/2026</th><th style="border:1px solid #cbd5e1;padding:3px;">Ind. Funz.</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">1Q / 1</td><td style="border:1px solid #cbd5e1;padding:3px;">Quadro / Impiegato direttivo</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2.049,51</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 2.080,91</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 2.106,03</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">€ 70 / € 50</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">2 / 2B</td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegato concetto / Op. spec.</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.906,99 / 1.800,66</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.936,20 / 1.828,24</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.959,57 / 1.850,31</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">3 / 4</td><td style="border:1px solid #cbd5e1;padding:3px;">Imp. d'ordine / Op. spec.-qual.</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.731,48 / 1.631,98</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.758,00 / 1.656,98</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.779,22 / 1.676,98</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">5 / 6</td><td style="border:1px solid #cbd5e1;padding:3px;">Op. qualificato / Op. comune</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.571,83 / 1.498,88</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 1.595,91 / 1.521,84</td><td style="border:1px solid #cbd5e1;padding:3px;"><strong>€ 1.615,17 / 1.540,21</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">—</td></tr>
      </table>
      <p><strong>3. Periodo di Prova:</strong> Impiegati e Apprendisti: 3 mesi; Operai Cat. 5-6: 4 settimane; Operai Cat. 1-4: 6 settimane (estendibile fino a 3 mesi per percettori di ammortizzatori sociali).</p>
      <p><strong>4. Orario, Ferie &amp; ROL:</strong> 40 ore/sett. (divisore orario 173, giornaliero 26). Ferie: 160 ore (20 gg/anno). Permessi: 16h ROL + 32h ex festività (48h/anno). 13ª mensilità a dicembre (14ª non prevista). Scatti: fino a 5 biennali.</p>
      <p><strong>5. Maggiorazioni:</strong> Straordinario feriale 25% (prime 2h), 30% (oltre 2h), sabato 25%/50%, festivo 45%, notturno 55%.</p>
      <p><strong>6. Fondi Obbligatori Artigianato:</strong> <strong>SAN.ARTI.</strong> (€ 10,42/mese × 12 mens.; sanzione omessa adesione EAR € 25 × 13 mens.); <strong>EBNA / FSBA</strong> (€ 11,65/mese × 12 mens.; sanzione EAR € 30 × 13 mens.); <strong>FON.TE.</strong> (1% ditta se lav. versa 1% + TFR).</p>
      <p><strong>7. Preavviso:</strong> Operai fino a 5 anni: 6gg (8gg 6-10 anni, 10gg &gt;10 anni); Impiegati liv. 1-2: 1 mese e mezzo; liv. 3-6: 1 mese (dimezzato per dimissioni volontarie).</p>
    `,
  },
]

export function trovaSchedaCcnlTrasparenza(ccnlTesto?: string | null): SchedaCcnlTrasparenza | null {
  if (!ccnlTesto) return null
  const t = ccnlTesto.toLowerCase()
  if (t.includes('h011') || t.includes('terziario') || t.includes('commercio') && !t.includes('turismo') && !t.includes('pubblici')) {
    return SCHEDE_CCNL_TRASPARENZA.find((s) => s.codiceCnel === 'H011') || null
  }
  if (t.includes('h05y') || t.includes('turismo') || t.includes('pubblici esercizi') || t.includes('fipe') || t.includes('ristoraz')) {
    return SCHEDE_CCNL_TRASPARENZA.find((s) => s.codiceCnel === 'H05Y') || null
  }
  if (t.includes('c030') || t.includes('meccanic') || t.includes('artigian') || t.includes('impiant')) {
    return SCHEDE_CCNL_TRASPARENZA.find((s) => s.codiceCnel === 'C030') || null
  }
  return null
}

/**
 * Genera l'Informativa + Modulo Scelta Trattamento Integrativo (Art. 1 D.L. 3/2020 - L. 234/2021)
 * pre-compilato con i dati del Datore di Lavoro e del Dipendente.
 */
export function generaHtmlTrattamentoIntegrativo(params: {
  aziendaNome: string
  aziendaIndirizzo?: string | null
  aziendaComune?: string | null
  aziendaCap?: string | null
  aziendaCf?: string | null
  dipendenteNomeCompleto: string
  dipendenteCf?: string | null
  anno?: number
}): string {
  const anno = params.anno || new Date().getFullYear()
  const oggi = new Date().toLocaleDateString('it-IT')
  const sede = [params.aziendaIndirizzo, params.aziendaComune, params.aziendaCap].filter(Boolean).join(' — ')

  return `
    <div style="font-size:9.5pt;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;border-bottom:1.5px solid #1e3a8a;padding-bottom:6px;margin-bottom:10px;">
        <div>
          <strong style="font-size:11pt;color:#1e3a8a;">${params.aziendaNome}</strong><br/>
          <span style="font-size:8.5pt;color:#475569;">${sede || 'Sede legale azienda'} · C.F./P.IVA: ${params.aziendaCf || '—'}</span>
        </div>
        <div style="text-align:right;font-size:8.5pt;">
          <strong>INFORMATIVA AL LAVORATORE</strong><br/>
          Dipendente: <strong>${params.dipendenteNomeCompleto}</strong><br/>
          ${params.aziendaComune || ''}, lì ____/____/________
        </div>
      </div>

      <h3 style="font-size:10.5pt;color:#1e3a8a;margin:0 0 6px 0;">TRATTAMENTO INTEGRATIVO — ART. 1, D.L. N. 3/2020 (MOD. L. 234/2021 ART. 1 C. 3)</h3>
      <p style="margin:0 0 6px 0;">
        Ai lavoratori che producono un reddito da lavoro dipendente e/o assimilato con <strong>reddito complessivo annuo non superiore a € 15.000,00</strong> e imposta lorda positiva (al netto delle detrazioni da lavoro dipendente) spetta un <strong>trattamento integrativo fino a € 1.200,00 annui</strong> (rapportato al periodo di lavoro).
        Per redditi compresi tra <strong>€ 15.000,01 e € 28.000,00</strong>, il beneficio spetta solo se la somma delle detrazioni previste (artt. 12, 13 c. 1, 15 c. 1 lett. a/b/c, 16-bis TUIR) supera l'imposta lorda, fino a € 1.200,00.
      </p>
      <p style="margin:0 0 8px 0;">
        Il sostituto d'imposta riconosce automaticamente l'integrazione fino a € 15.000 sulla base dei soli dati in suo possesso. Per evitare restituzioni in sede di conguaglio o Mod. 730/Redditi (es. altri redditi, più rapporti contestuali, o precedente percezione nell'anno ${anno}), La invitiamo a restituire compilato il modulo sottostante.
      </p>

      <div style="border:1.5px solid #334155;border-radius:6px;padding:10px 12px;background:#f8fafc;margin-top:8px;">
        <div style="font-weight:700;font-size:10pt;color:#0f172a;margin-bottom:6px;text-transform:uppercase;">
          COMUNICAZIONE AI FINI DEL RICONOSCIMENTO DEL TRATTAMENTO INTEGRATIVO (ART. 1 D.L. 3/2020)
        </div>
        <p style="margin:0 0 8px 0;">
          Il/La sottoscritto/a <strong>${params.dipendenteNomeCompleto}</strong> (C.F.: <strong>${params.dipendenteCf || '________________'}</strong>),
          dipendente dell'azienda <strong>${params.aziendaNome}</strong> (C.F./P.IVA: ${params.aziendaCf || '________________'}), in relazione all'art. 1 del D.L. n. 3/2020 per l'anno <strong>${anno}</strong>:
        </p>
        <div style="font-size:9pt;line-height:1.6;">
          <div>[ &nbsp; ] <strong>Richiedo la NON applicazione</strong> del trattamento integrativo di cui all'art. 1 del D.L. n. 3/2020;</div>
          <div>[ &nbsp; ] Comunico che percepirò presuntivamente nell'anno ${anno} ulteriori redditi aggiuntivi pari ad € _______________ di cui chiedo venga tenuto conto ai fini dell'art. 1 D.L. 3/2020 e degli artt. 12 e 13 TUIR;</div>
          <div>[ &nbsp; ] Comunico di aver già percepito nel ${anno} in precedenti rapporti il trattamento integrativo per € _______________ (gg _____ / reddito € _______________);</div>
          <div>[ &nbsp; ] Comunico — sotto la mia responsabilità — detrazioni utili per redditi tra € 15.000 e € 28.000 pari ad € _______________;</div>
          <div>[ &nbsp; ] <strong>Richiedo l'applicazione</strong> del Trattamento integrativo (art. 1 D.L. 3/2020) <strong>solo in sede di conguaglio</strong>;</div>
          <div>[ &nbsp; ] Richiedo — sotto la mia responsabilità — l'applicazione mensile per redditi compresi tra € 15.000 ed € 28.000;</div>
          <div>[ &nbsp; ] Richiedo — sotto la mia responsabilità — l'applicazione per redditi tra € 15.000 ed € 28.000 solo in sede di conguaglio.</div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:9pt;">
          <div>${params.aziendaComune || 'Luogo'}, lì ____/____/________</div>
          <div style="text-align:center;">
            Firma del Lavoratore (${params.dipendenteNomeCompleto})<br/><br/>
            ____________________________________________
          </div>
        </div>
      </div>
    </div>
  `
}
