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
      <h3 style="color:#1e3a8a;margin:0 0 4px 0;font-size:12pt;">SCHEDA DI TRASPARENZA CONTRATTUALE (MODELLO RAUSEI)</h3>
      <p style="margin:0 0 8px 0;font-size:9pt;color:#991b1b;font-weight:700;">Sintesi per l'assunzione e la compilazione UNILAV • CCNL Area Meccanica Artigianato (CNEL C030) — Aggiornato fino al 31.12.2026</p>
      <p style="font-size:8.5pt;margin:0 0 10px 0;color:#334155;">La presente scheda costituisce lo schema contrattuale redatto secondo il Modello Rausei per adempiere in modo strutturato agli obblighi informativi introdotti dal Decreto Trasparenza (D.Lgs. 104/2022). Riporta gli elementi essenziali del rapporto di lavoro, le tabelle dei minimi contrattuali aggiornate fino al 31.12.2026, i regimi orari, i periodi di prova/preavviso, le parti stipulanti e le coperture previdenziali e assistenziali obbligatorie.</p>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">1. SOGGETTI FIRMATARI, INQUADRAMENTO E COSTITUZIONE DEL RAPPORTO (PERIODO DI PROVA)</h4>
      <p style="font-size:8.5pt;margin:0 0 4px 0;"><strong>• Parti Datoriali:</strong> CONFARTIGIANATO (Autoriparazione, Impianti, Meccanica, Odontotecnici, Orafi, Restauro, Imprese), CNA (Produzione, Installazione e Impianti, Servizi alla comunità/Autoriparazione, Artistico e tradizionale, Benessere e Sanità - SNO, CNA), CASARTIGIANI, C.L.A.A.I.<br/>
      <strong>• Parti Sindacali:</strong> FIOM-CGIL, FIM-CISL, UILM-UIL.</p>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:4px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Qualifica / Livello di inquadramento</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Durata Periodo di Prova Ordinario</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Estensione (Inoccupati / Ammortizzatori)*</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati (Tutti i livelli di inquadramento)</td><td style="border:1px solid #cbd5e1;padding:3px;">3 Mesi</td><td style="border:1px solid #cbd5e1;padding:3px;">Estendibile fino a 3 mesi complessivi</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Operai - Categorie 5 e 6 (Comuni e primo impiego)</td><td style="border:1px solid #cbd5e1;padding:3px;">4 Settimane</td><td style="border:1px solid #cbd5e1;padding:3px;">Estendibile fino a 3 mesi complessivi</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Operai - Altre Categorie (1, 2, 2 bis, 3, 4)</td><td style="border:1px solid #cbd5e1;padding:3px;">6 Settimane</td><td style="border:1px solid #cbd5e1;padding:3px;">Estendibile fino a 3 mesi complessivi</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Apprendisti Professionalizzanti (Qualifiche finali)</td><td style="border:1px solid #cbd5e1;padding:3px;">3 Mesi</td><td style="border:1px solid #cbd5e1;padding:3px;">Non estendibile</td></tr>
      </table>
      <p style="font-size:7.5pt;color:#475569;margin:0 0 8px 0;"><em>* Nota di Flessibilità: L'estensione fino a 3 mesi è ammessa per l'assunzione di lavoratori percettori di ammortizzatori sociali o sostegni al reddito (es. NASpI), a condizione che non siano intercorsi precedenti rapporti tra le parti.</em></p>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">2. REGIME ORARIO, DIVISORI CONTRATTUALI E STRAORDINARIO</h4>
      <p style="font-size:8.5pt;margin:0 0 5px 0;"><strong>Orario Ordinario:</strong> 40 ore settimanali, distribuite su 5 giorni (lun-ven) o su 6 giorni per installazione impianti e autoriparazione. Turnisti: pausa pasto retribuita di 30 min.<br/>
      <strong>Divisori Contrattuali Standard:</strong> Quota giornaliera pari a <strong>26</strong>; quota oraria pari a <strong>173</strong>.<br/>
      <strong>Flessibilità (Banca Ore &amp; Recuperi):</strong> Superamento orario settimanale fino a 48 ore per max 120 ore/anno. Ore in eccedenza compensate con recupero entro 12 mesi (+5% ore accumulate) o retribuite con maggiorazione 10% feriale.</p>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:8px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Tipologia di Prestazione Lavorativa</th><th style="border:1px solid #94a3b8;padding:3px;text-align:center;">Maggiorazione</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Elementi e Base di Computo</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Lavoro Straordinario Diurno feriale (Prime 2 ore feriali, max 10 ore/sett)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>25%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto (Paga base + AFAC + Scatti)</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Lavoro Straordinario Feriale — Ore successive alle prime 2 nella giornata</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>30%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Straordinario Sabato (Prime 3 ore feriali in regime orario su 5 giorni)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>25%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Straordinario Sabato (Sesta giornata) — Ore successive alle prime 3</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>50%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Lavoro Straordinario Festivo (Lavoro domenicale / festivo oltre le 8 ore)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>45%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Lavoro Straordinario Notturno (Feriale, dalle ore 22:00 alle ore 06:00)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>55%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Lavoro Notturno (Feriale ordinario, non straordinario)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>15%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Lavoro Festivo ordinario (Diurno)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>45%</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Retribuzione di fatto</td></tr>
      </table>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">3. TRATTAMENTO ECONOMICO E TABELLE DEI MINIMI CONTRATTUALI (FINO AL 31.12.2026)</h4>
      <p style="font-size:8.2pt;margin:0 0 4px 0;">Accordo Economico 21 Dicembre 2023 (Metalmeccanica e Installazione Impianti). E.D.R. e contingenza integralmente conglobati:</p>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:4px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;">Liv.</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Esempio Mansione / Profilo</th><th style="border:1px solid #94a3b8;padding:3px;text-align:right;">01.12.24</th><th style="border:1px solid #94a3b8;padding:3px;text-align:right;">01.07.25</th><th style="border:1px solid #94a3b8;padding:3px;text-align:right;">01.03.26</th><th style="border:1px solid #94a3b8;padding:3px;text-align:right;">01.11.26</th><th style="border:1px solid #94a3b8;padding:3px;text-align:right;">Ind. Funz.*</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>1Q</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Direttore / Responsabile ad elevata resp.</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 2.018,11</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 2.049,51</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 2.080,91</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 2.106,03</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 70,00</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>1</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati con funzioni direttive ed autonome</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 2.018,11</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 2.049,51</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 2.080,91</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 2.106,03</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 50,00</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>2</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati di concetto / Op. specializzatissimi</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.877,78</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.906,99</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.936,20</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 1.959,57</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">—</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>2B</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati di concetto / Op. specializzati CN</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.773,08</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.800,66</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.828,24</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 1.850,31</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>3</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati d'ordine / Operai specializzati</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.704,96</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.731,48</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.758,00</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 1.779,22</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">—</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>4</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati d'ordine / Operai qualificati</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.606,98</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.631,98</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.656,98</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 1.676,98</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">—</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>5</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati d'ordine / Operai qualificati</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.547,75</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.571,83</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.595,91</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 1.615,17</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">—</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;"><strong>6</strong></td><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati d'ordine / Operai comuni</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.475,92</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.498,88</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 1.521,84</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;"><strong>€ 1.540,21</strong></td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">—</td></tr>
      </table>
      <p style="font-size:7.5pt;color:#475569;margin:0 0 8px 0;"><em>* Nota: L'indennità di funzione spetta mensilmente per 13 mensilità ai Quadri (€ 70,00) e Impiegati direttivi di 1° livello (€ 50,00).</em></p>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">4. SCATTI DI ANZIANITÀ E ALTRE COMPONENTI RETRIBUTIVE</h4>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:5px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Livello di Inquadramento</th><th style="border:1px solid #94a3b8;padding:3px;text-align:right;">Importo Scatto Biennale</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Numero Massimo Scatti</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Decorrenza ed Effetti</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Quadro / Livello 1</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 32,94</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Livello 2</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 29,08</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Livello 2 bis</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 26,13</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Livello 3</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 24,29</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Livello 4</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 21,72</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Livello 5</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 20,24</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Livello 6</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:right;">€ 18,40</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 scatti biennali</td><td style="border:1px solid #cbd5e1;padding:3px;">1° giorno del mese successivo alla maturazione</td></tr>
      </table>
      <p style="font-size:8.2pt;margin:0 0 8px 0;"><strong>• Tredicesima Mensilità:</strong> A dicembre, pari ad una mensilità globale di fatto (173 ore operai). Quattordicesima non prevista.<br/>
      <strong>• Erogazione Epifania (Operai):</strong> A fine anno, pari a 1 ora e 20 minuti di retribuzione ordinaria.<br/>
      <strong>• Indennità Maneggio Denaro (Cassa):</strong> 6% del minimo tabellare mensile. <strong>• Reperibilità:</strong> Festivo (24h) € 13,65; feriale (16h) € 7,35.</p>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">5. ASSENZE RETRIBUITE, TUTELA DELLA SALUTE E MALATTIA</h4>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:5px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Qualifica Lavoratore</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Anzianità</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Comporto (Conservazione Posto)</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Trattamento Economico Integrativo Azienda</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Operai / Apprendisti</td><td style="border:1px solid #cbd5e1;padding:3px;">Qualsiasi</td><td style="border:1px solid #cbd5e1;padding:3px;">9 Mesi (10 mesi per più assenze in 24 mesi)</td><td style="border:1px solid #cbd5e1;padding:3px;">Integrazione al 100% netta dal 4° giorno per eventi &le; 8gg, o dal 1° giorno per eventi &gt; 8gg (max 150gg).</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati</td><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 anni</td><td style="border:1px solid #cbd5e1;padding:3px;">6 Mesi di calendario</td><td style="border:1px solid #cbd5e1;padding:3px;">100% della retribuzione per i primi 2 mesi; 50% per i successivi 4 mesi.</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati</td><td style="border:1px solid #cbd5e1;padding:3px;">Oltre 5 anni</td><td style="border:1px solid #cbd5e1;padding:3px;">8 Mesi (10 mesi per più assenze in 24 mesi)</td><td style="border:1px solid #cbd5e1;padding:3px;">100% della retribuzione per i primi 3 mesi; 50% per i successivi 5 mesi.</td></tr>
      </table>
      <p style="font-size:8.2pt;margin:0 0 8px 0;"><strong>• Ferie &amp; ROL:</strong> 160 ore (20 giorni) di ferie/anno (200 ore / 25 gg per impiegati con oltre 18 anni di anzianità). 16 ore annue ROL + 32 ore ex-festività (totale 48 ore/anno).<br/>
      <strong>• Maternità:</strong> Integrazione a carico ditta fino al 100% retribuzione di fatto nei 2 mesi prima e 3 mesi dopo il parto.<br/>
      <strong>• Infortunio sul Lavoro:</strong> Conservazione posto fino a guarigione clinica; integrazione al 100% a carico ditta per tutti i giorni, carenza compresa.</p>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">6. WELFARE CONTRATTUALE E FONDI OBBLIGATORI DI SETTORE</h4>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:8px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Fondo / Ente di Settore</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Tipologia e Decorrenza</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Aliquota / Contribuzione Azienda</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Sanzione in caso di Omissione (EAR)</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;"><strong>SAN.ARTI.</strong> (Assistenza Sanitaria Integrativa)</td><td style="border:1px solid #cbd5e1;padding:3px;">Obbligatorio per tempo indet. e det. &ge; 12 mesi (compresi apprendisti)</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 10,42 / mese per dipendente</td><td style="border:1px solid #cbd5e1;padding:3px;">EAR non assorbibile di € 25,00 lordi/mese per 13 mensilità</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;"><strong>EBNA / FSBA</strong> (Ente Bilaterale e Integrazione Salariale)</td><td style="border:1px solid #cbd5e1;padding:3px;">Obbligatorio per tutte le ditte artigiane e tutti i dipendenti (incl. part-time e apprendisti)</td><td style="border:1px solid #cbd5e1;padding:3px;">€ 11,65 / mese in cifra fissa per 12 mensilità</td><td style="border:1px solid #cbd5e1;padding:3px;">EAR non assorbibile di € 30,00 lordi/mese per 13 mensilità (incide su tutti gli istituti tranne TFR)</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;"><strong>Fondo FON.TE</strong> (Previdenza Complementare)</td><td style="border:1px solid #cbd5e1;padding:3px;">Adesione volontaria del lavoratore con destinazione TFR</td><td style="border:1px solid #cbd5e1;padding:3px;">1% del minimo tabellare (se il lav. versa l'1%) + TFR</td><td style="border:1px solid #cbd5e1;padding:3px;">Nessun EAR sanzionatorio, ma obbligo di versamento in caso di adesione formale</td></tr>
      </table>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">7. APPRENDISTATO PROFESSIONALIZZANTE (D.LGS. 81/2015)</h4>
      <p style="font-size:8.2pt;margin:0 0 4px 0;"><strong>Inquadramento:</strong> Livello finale della qualifica da conseguire; retribuzione calcolata con le percentuali semestrali sotto sul minimo tabellare di destinazione. <strong>Riduzione Durata:</strong> -6 mesi per qualifica/diploma attinente, -12 mesi per laurea attinente, ulteriori -6 mesi per stage/tirocinio &ge; 6 mesi.</p>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:8px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Gruppo / Qualifica Finale</th><th style="border:1px solid #94a3b8;padding:3px;">Durata Max</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Progressione Percentuale Retribuzione sui Semestri</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">1° e 2° Gruppo: Operai e Impiegati Tecnici (Liv. 1, 2, 2 bis, 3, 4, 5)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;">5 Anni (60 mesi)</td><td style="border:1px solid #cbd5e1;padding:3px;">I-II sem: 70% • III: 75% • IV: 78% • V: 80% • VI: 85% • VII: 88% • VIII: 92% • IX-X: 100%</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Impiegati Amministrativi (Tutti i livelli)</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;">3 Anni (36 mesi)</td><td style="border:1px solid #cbd5e1;padding:3px;">I-II sem: 70% • III: 75% • IV: 80% • V: 85% • VI: 90%</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Addetti al Centralino</td><td style="border:1px solid #cbd5e1;padding:3px;text-align:center;">2 Anni (24 mesi)</td><td style="border:1px solid #cbd5e1;padding:3px;">I-II sem: 70% • III: 75% • IV: 80%</td></tr>
      </table>

      <h4 style="color:#1e3a8a;margin:10px 0 4px 0;font-size:9.5pt;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">8. TERMINI DI PREAVVISO DI LICENZIAMENTO E DIMISSIONI</h4>
      <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:4px;">
        <tr style="background:#1e3a8a;color:#fff;"><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Anzianità di Servizio presso la Ditta</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Operai (Tutti i livelli)</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Impiegati (Livelli 1 e 2)</th><th style="border:1px solid #94a3b8;padding:3px;text-align:left;">Impiegati (Livelli 3, 4, 5 e 6)</th></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Fino a 5 anni di servizio</td><td style="border:1px solid #cbd5e1;padding:3px;">6 Giorni (di calendario)</td><td style="border:1px solid #cbd5e1;padding:3px;">1 Mese e Mezzo</td><td style="border:1px solid #cbd5e1;padding:3px;">1 Mese</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:3px;">Da 6 a 10 anni di servizio</td><td style="border:1px solid #cbd5e1;padding:3px;">8 Giorni (di calendario)</td><td style="border:1px solid #cbd5e1;padding:3px;">2 Mesi</td><td style="border:1px solid #cbd5e1;padding:3px;">1 Mese e Mezzo</td></tr>
        <tr><td style="border:1px solid #cbd5e1;padding:3px;">Oltre 10 anni di servizio</td><td style="border:1px solid #cbd5e1;padding:3px;">10 Giorni (di calendario)</td><td style="border:1px solid #cbd5e1;padding:3px;">2 Mesi e Mezzo</td><td style="border:1px solid #cbd5e1;padding:3px;">2 Mesi</td></tr>
      </table>
      <p style="font-size:7.5pt;color:#475569;margin:0;"><em>Note di Decorrenza: Per gli operai i termini decorrono da qualunque giorno della settimana; per gli impiegati dal 15° o dall'ultimo giorno del mese. In caso di dimissioni volontarie, i termini sono ridotti alla metà.</em></p>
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

/**
 * Genera il Modello TFR2 (Scelta per la destinazione del Trattamento di Fine Rapporto — D.Lgs. 252/2005)
 * pre-compilato con i dati del Datore di Lavoro e del Lavoratore.
 */
export function generaHtmlModuloTfr2(params: {
  aziendaNome: string
  aziendaIndirizzo?: string | null
  aziendaComune?: string | null
  aziendaCap?: string | null
  aziendaCf?: string | null
  dipendenteNomeCompleto: string
  dipendenteCf?: string | null
  dataAssunzione?: string | null
}): string {
  const dataAssFmt = params.dataAssunzione
    ? (() => {
        const dt = new Date(params.dataAssunzione)
        return isNaN(dt.getTime()) ? '____/____/________' : dt.toLocaleDateString('it-IT')
      })()
    : '____/____/________'

  return `
    <div style="font-size:9.3pt;line-height:1.45;color:#111827;">
      <div style="display:flex;justify-content:space-between;border-bottom:1.5px solid #1e3a8a;padding-bottom:6px;margin-bottom:10px;">
        <div>
          <strong style="font-size:11pt;color:#1e3a8a;">${params.aziendaNome}</strong><br/>
          <span style="font-size:8.5pt;color:#475569;">${[params.aziendaIndirizzo, params.aziendaComune, params.aziendaCap].filter(Boolean).join(' — ')} · C.F./P.IVA: ${params.aziendaCf || '—'}</span>
        </div>
        <div style="text-align:right;font-size:8.5pt;color:#475569;">
          <strong>MODELLO TFR2 (D.LGS. 252/2005)</strong><br/>
          Dipendente: <strong>${params.dipendenteNomeCompleto}</strong><br/>
          Data assunzione: ${dataAssFmt}
        </div>
      </div>

      <h3 style="color:#1e3a8a;margin:0 0 6px 0;font-size:11pt;text-transform:uppercase;">
        SCELTA PER LA DESTINAZIONE DEL TRATTAMENTO DI FINE RAPPORTO (TFR)
      </h3>
      <p style="margin:0 0 8px 0;font-size:8.5pt;color:#334155;">
        Modulo da compilare a cura del lavoratore dipendente entro <strong>6 mesi dalla data di assunzione</strong> ai sensi dell'art. 8, comma 7, del D.Lgs. 5 dicembre 2005, n. 252. In mancanza di scelta esplicita entro 6 mesi, il TFR maturando viene conferito tacitamente alla forma pensionistica complementare prevista dal CCNL o al fondo residuale INPS (FONDINPS / COMETA / FON.TE).
      </p>

      <div style="border:1px solid #334155;border-radius:4px;padding:10px 12px;background:#f8fafc;margin-bottom:10px;">
        <p style="margin:0 0 8px 0;">
          Il/La sottoscritto/a <strong>${params.dipendenteNomeCompleto}</strong>, Codice Fiscale <strong>${params.dipendenteCf || '________________'}</strong>, assunto/a presso l'azienda <strong>${params.aziendaNome}</strong> in data <strong>${dataAssFmt}</strong>, dichiara di voler destinare il proprio Trattamento di Fine Rapporto (TFR) maturando secondo la seguente opzione (barrare <strong>una sola</strong> casella):
        </p>

        <div style="margin:8px 0;padding:8px;border:1px solid #cbd5e1;background:#fff;border-radius:3px;">
          <div style="font-weight:700;color:#1e3a8a;margin-bottom:4px;">SEZIONE 1 — Lavoratori di prima occupazione successiva al 28 aprile 1993</div>
          <div style="margin-bottom:4px;">[ &nbsp; ] <strong>OPZIONE A — Mantenimento del TFR in azienda:</strong> Dichiaro di voler <strong>mantenere il TFR maturando presso il datore di lavoro</strong> (ovvero presso il Fondo di Tesoreria INPS per aziende con almeno 50 addetti), fermo restando il diritto di revocare in futuro la presente scelta.</div>
          <div>[ &nbsp; ] <strong>OPZIONE B — Conferimento a Previdenza Complementare:</strong> Dichiaro di voler <strong>conferire integralmente il TFR maturando</strong> alla seguente forma pensionistica complementare (es. FON.TE, COMETA, FONDO EST, PIP, Fondo Aperto):<br/>
          Denominazione Fondo: _________________________________________________ &nbsp; Data adesione: ____/____/________</div>
        </div>

        <div style="margin:8px 0;padding:8px;border:1px solid #cbd5e1;background:#fff;border-radius:3px;">
          <div style="font-weight:700;color:#1e3a8a;margin-bottom:4px;">SEZIONE 2 — Lavoratori già iscritti alla previdenza obbligatoria ante 29 aprile 1993</div>
          <div style="margin-bottom:4px;">[ &nbsp; ] <strong>Mantenimento del TFR in azienda</strong> secondo il regime di cui all'art. 2120 c.c.</div>
          <div>[ &nbsp; ] <strong>Conferimento del TFR maturando</strong> (integrale o quota prevista dal CCNL: ____%) al Fondo Pensione: _________________________________________________</div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:16px;font-size:9pt;">
          <div>${params.aziendaComune || 'Luogo'}, lì ____/____/________</div>
          <div style="text-align:center;">
            Firma del Lavoratore (${params.dipendenteNomeCompleto})<br/><br/>
            ____________________________________________
          </div>
        </div>
      </div>

      <div style="border:1px dashed #64748b;padding:8px 10px;font-size:8.5pt;">
        <strong>RICEVUTA DI CONSEGNA DEL DATORE DI LAVORO:</strong> Si attesta di aver ricevuto copia del presente Modello TFR2 debitamente compilato e sottoscritto dal lavoratore.<br/>
        <div style="display:flex;justify-content:space-between;margin-top:14px;">
          <span>Data ricezione: ____/____/________</span>
          <span>Timbro e Firma Datore di Lavoro (${params.aziendaNome}): ______________________________</span>
        </div>
      </div>
    </div>
  `
}
