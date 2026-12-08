// src/lib/causali-contabili.ts
// Catalogo Completo Causali Contabili IVA — Gestionale Studio Professionale
// Classificazione originale per Prima Nota, Registri IVA, Note di Credito separate,
// Reverse Charge (doppia annotazione), Acquisti Intra-UE, Split Payment e Chiusura Partite.

export type CategoriaCausale =
  | 'ACQUISTI'
  | 'VENDITE'
  | 'NOTE_CREDITO'
  | 'CORRISPETTIVI'
  | 'SPECIALI_NO_IVA'
  | 'FINANZIARIE'

export type MeccanismoContabile =
  | 'NESSUNO'
  | 'RITENUTA'
  | 'REVERSE_CHARGE_SEMPL'
  | 'REVERSE_CHARGE_DOPPIA'
  | 'INTRA_UE_SEMPL'
  | 'INTRA_UE_DOPPIA'
  | 'SPLIT_PAYMENT_ACQ'
  | 'NOTA_CREDITO_ACQ'
  | 'NOTA_CREDITO_VEN'
  | 'NOTA_CREDITO_RC_DOPPIA'
  | 'NOTA_CREDITO_SP_DOPPIA'
  | 'CORRISPETTIVI_SCORPORO'
  | 'NO_IVA'

export interface CausaleContabileDef {
  codice: string
  descrizione: string
  categoria: CategoriaCausale
  registroDefault: string
  richiedeProtocollo: boolean
  effettoPartita: 'APRE' | 'CHIUDE' | 'RIAPRE' | 'NESSUNO'
  /** +1 = normale, -1 = storno (Note di Credito / Storni), 0 = fuori liquidazione IVA */
  segnoIva: 1 | -1 | 0
  meccanismo: MeccanismoContabile
  /** Registro di destinazione della scrittura gemella automatica (es. V2 o NCV1) */
  registroGemello?: string
  /** Conto transitorio / giroconto per scritture gemelle */
  contoTransitorioCodice?: string
  contoTransitorioNome?: string
  /** Conti suggeriti in Prima Nota */
  contoDareDefault?: { codice: string; nome: string }
  contoAvereDefault?: { codice: string; nome: string }
  /** Aliquota IVA predefinita (se applicabile) */
  aliquotaDefault?: number | null
  /** Codici Natura SdI ammessi/consigliati per il filtro di coerenza */
  natureSdiConsigliate?: string[]
  /** Se la causale è una scrittura NO IVA per contabilità semplificate */
  isScritturaNoIva?: boolean
  /** Note operative e regole fiscali per l'operatore di studio */
  noteOperative: string
}

export const CATEGORIE_CAUSALI_LABEL: Record<CategoriaCausale, string> = {
  ACQUISTI: '1. Ciclo Passivo — Fatture di Acquisto, Reverse Charge, Intra-UE, Split Payment',
  VENDITE: '2. Ciclo Attivo — Fatture Emesse',
  NOTE_CREDITO: '3. Note di Credito e Storni (Registri Dedicati NCA1 / NCV1)',
  CORRISPETTIVI: '4. Corrispettivi e Commercio al Minuto',
  SPECIALI_NO_IVA: '5. Scritture Speciali, Autofatture e Annotazioni NO IVA',
  FINANZIARIE: '6. Movimenti Finanziari e Chiusura Partite (Cassa)',
}

export const CAUSALI_CONTABILI: CausaleContabileDef[] = [
  // =========================================================================
  // 1. CICLO PASSIVO — ACQUISTI ORDINARI, REVERSE CHARGE, INTRA-UE, SPLIT
  // =========================================================================
  {
    codice: 'ACQ-ORD',
    descrizione: 'Fattura di acquisto ordinaria',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4010', nome: 'Acquisto merci e servizi' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    noteOperative:
      'Acquisto ordinario di beni, servizi o cespiti con detrazione IVA sul Registro Acquisti (A1). Apre la partita fornitore.',
  },
  {
    codice: 'ACQ-RIT',
    descrizione: 'Fattura di acquisto con ritenuta d\'acconto',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'RITENUTA',
    contoDareDefault: { codice: '4025', nome: 'Consulenze professionali e prestazioni terzi' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    noteOperative:
      'Parcelle di professionisti, notai e collaboratori soggetti a ritenuta IRPEF (cod. tributo 1040). Al pagamento alimenta CU e Modello 770.',
  },
  {
    codice: 'ACQ-FORF',
    descrizione: 'Fattura acquisto compensi/provvigioni (Regime Forfettario)',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 0,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4025', nome: 'Compensi a terzi (Forfettario)' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 0,
    natureSdiConsigliate: ['N2.2'],
    noteOperative:
      'Specifica per clienti in Regime Forfettario (L. 190/2014): rileva compensi corrisposti a terzi per il Quadro RS (righi RS371-RS373) al momento del pagamento per cassa.',
  },
  {
    codice: 'ACQ-CARB',
    descrizione: 'Acquisto carburante / Scheda carburante tracciabile',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4030', nome: 'Carburanti e lubrificanti automezzi' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    noteOperative:
      'Acquisti di carburante con pagamento tracciabile. Applicare la percentuale di detraibilità IVA prevista per il tipo di veicolo (40% autovetture / 100% autocarri).',
  },
  {
    codice: 'ACQ-ND',
    descrizione: 'Nota di debito ricevuta da fornitore',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4010', nome: 'Integrazione costi / rettifiche a debito' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    noteOperative:
      'Variazione in aumento ricevuta dal fornitore (art. 26 c. 1 DPR 633/72): incrementa imponibile, IVA a credito e debito fornitore.',
  },
  {
    codice: 'ACQ-DOG',
    descrizione: 'Bolla doganale importazione Extra-UE',
    categoria: 'ACQUISTI',
    registroDefault: 'AD1',
    richiedeProtocollo: true,
    effettoPartita: 'NESSUNO',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4015', nome: 'Acquisti importazione Extra-UE / Oneri doganali' },
    contoAvereDefault: { codice: '2090', nome: 'Conto transitorio Dogana' },
    aliquotaDefault: 22,
    noteOperative:
      'Annotazione su Registro Bollette Doganali (AD1) dell\'IVA e dei diritti doganali liquidati in dogana per importazioni Extra-UE.',
  },
  {
    codice: 'ACQ-RIEP',
    descrizione: 'Documento riepilogativo acquisti (< 300 €)',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4010', nome: 'Acquisti riepilogativi mensili' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    noteOperative:
      'Registrazione cumulativa mensile ex art. 6 c. 1 DPR 695/1996 per fatture di acquisto di importo unitario inferiore a 300 €.',
  },
  {
    codice: 'ACQ-RC-S',
    descrizione: 'Acquisto in Reverse Charge (Semplificato — solo AR1)',
    categoria: 'ACQUISTI',
    registroDefault: 'AR1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'REVERSE_CHARGE_SEMPL',
    contoDareDefault: { codice: '4012', nome: 'Acquisti soggetti a Reverse Charge' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.1', 'N6.2', 'N6.3', 'N6.4', 'N6.5', 'N6.6', 'N6.7', 'N6.8', 'N6.9'],
    noteOperative:
      'Reverse Charge Semplificato (art. 17 DPR 633/72): annotazione unica sul registro AR1. In Liquidazione IVA il sistema computa automaticamente sia l\'IVA a credito sia l\'IVA a debito (saldo neutro). Non usare per fatture miste.',
  },
  {
    codice: 'ACQ-RC-I',
    descrizione: 'Integrazione Acquisto Reverse Charge (Doppia Registrazione AR1 + V2)',
    categoria: 'ACQUISTI',
    registroDefault: 'AR1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'REVERSE_CHARGE_DOPPIA',
    registroGemello: 'V2',
    contoTransitorioCodice: '8010',
    contoTransitorioNome: 'Transitorio Integrazione IVA Reverse Charge',
    contoDareDefault: { codice: '4012', nome: 'Acquisti in Reverse Charge (TD16)' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.1', 'N6.2', 'N6.3', 'N6.4', 'N6.5', 'N6.6', 'N6.7', 'N6.8', 'N6.9'],
    noteOperative:
      'Reverse Charge Ordinario con DOPPIA REGISTRAZIONE AUTOMATICA: annota l\'acquisto su AR1 (IVA a credito) e genera in automatico la scrittura gemella di integrazione su Registro Vendite V2 (IVA a debito) con giroconto transitorio. Ideale anche per fatture miste.',
  },
  {
    codice: 'ACQ-INTRA-S',
    descrizione: 'Acquisto Intracomunitario UE (Semplificato — solo AI1)',
    categoria: 'ACQUISTI',
    registroDefault: 'AI1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'INTRA_UE_SEMPL',
    contoDareDefault: { codice: '4014', nome: 'Acquisti Intracomunitari UE (TD18/TD17)' },
    contoAvereDefault: { codice: '2012', nome: 'Debiti verso Fornitori UE' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.9', 'N3.2'],
    noteOperative:
      'Acquisto intracomunitario su registro AI1 senza scrittura gemella manuale: in Liquidazione IVA rileva automaticamente sia IVA a credito sia IVA a debito (art. 46 DL 331/93).',
  },
  {
    codice: 'ACQ-INTRA-I',
    descrizione: 'Integrazione Acquisto Intra-UE (Doppia Registrazione AI1 + V2)',
    categoria: 'ACQUISTI',
    registroDefault: 'AI1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'INTRA_UE_DOPPIA',
    registroGemello: 'V2',
    contoTransitorioCodice: '8015',
    contoTransitorioNome: 'Transitorio Integrazione Acquisti Intra-UE',
    contoDareDefault: { codice: '4014', nome: 'Acquisti beni/servizi Intra-UE (TD17/TD18)' },
    contoAvereDefault: { codice: '2012', nome: 'Debiti verso Fornitori UE' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.9', 'N3.2'],
    noteOperative:
      'Integrazione Intra-UE Ordinaria (art. 46 DL 331/93): annota l\'acquisto su AI1 e genera automaticamente la scrittura gemella sul Registro Vendite/Integrazioni V2 con conto transitorio dedicato.',
  },
  {
    codice: 'ACQ-NRES',
    descrizione: 'Integrazione acquisto da non residente identificato in IT',
    categoria: 'ACQUISTI',
    registroDefault: 'AI1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'INTRA_UE_DOPPIA',
    registroGemello: 'V2',
    contoTransitorioCodice: '8016',
    contoTransitorioNome: 'Transitorio Integrazione Non Residenti IT',
    contoDareDefault: { codice: '4014', nome: 'Acquisti da soggetti non residenti IT (TD19)' },
    contoAvereDefault: { codice: '2012', nome: 'Debiti verso Fornitori Esteri' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.9'],
    noteOperative:
      'Acquisti da fornitori esteri con identificazione diretta o rappresentante fiscale in Italia (art. 17 c. 2 DPR 633/72): doppia annotazione automatica su AI1 e V2.',
  },
  {
    codice: 'ACQ-RSM',
    descrizione: 'Integrazione fattura San Marino (Art. 71 DPR 633/72)',
    categoria: 'ACQUISTI',
    registroDefault: 'AI1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'INTRA_UE_DOPPIA',
    registroGemello: 'V2',
    contoTransitorioCodice: '8017',
    contoTransitorioNome: 'Transitorio Integrazione San Marino',
    contoDareDefault: { codice: '4014', nome: 'Acquisti da operatori San Marino (TD28)' },
    contoAvereDefault: { codice: '2012', nome: 'Debiti verso Fornitori San Marino' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.9'],
    noteOperative:
      'Acquisti da operatori di San Marino senza addebito IVA (art. 71 DPR 633/72): genera doppia registrazione automatica AI1 + V2.',
  },
  {
    codice: 'ACQ-SP',
    descrizione: 'Fattura acquisto in Split Payment (Art. 17-ter DPR 633/72)',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'SPLIT_PAYMENT_ACQ',
    registroGemello: 'V2',
    contoTransitorioCodice: '2215',
    contoTransitorioNome: 'Erario c/IVA Split Payment da versare (art. 17-ter)',
    contoDareDefault: { codice: '4010', nome: 'Acquisti soggetti a Split Payment' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori (netto IVA)' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['S'],
    noteOperative:
      'Scissione dei pagamenti (PA / Società controllate e quotate): annota l\'acquisto su A1 e genera automaticamente la scrittura gemella su V2 per il versamento diretto dell\'IVA all\'Erario.',
  },
  {
    codice: 'ACQ-SP-RIT',
    descrizione: 'Fattura acquisto in Split Payment con ritenuta d\'acconto',
    categoria: 'ACQUISTI',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'SPLIT_PAYMENT_ACQ',
    registroGemello: 'V2',
    contoTransitorioCodice: '2215',
    contoTransitorioNome: 'Erario c/IVA Split Payment da versare (art. 17-ter)',
    contoDareDefault: { codice: '4025', nome: 'Consulenze in Split Payment con ritenuta' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['S'],
    noteOperative:
      'Parcelle con scissione dei pagamenti (IVA versata all\'Erario tramite scrittura gemella su V2) e ritenuta d\'acconto IRPEF contestuale.',
  },

  // =========================================================================
  // 2. CICLO ATTIVO — FATTURE EMESSE (VENDITE)
  // =========================================================================
  {
    codice: 'VEN-ORD',
    descrizione: 'Fattura di vendita ordinaria',
    categoria: 'VENDITE',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti' },
    contoAvereDefault: { codice: '3010', nome: 'Ricavi vendite e prestazioni' },
    aliquotaDefault: 22,
    noteOperative:
      'Causale ordinaria per fatture attive su Registro Vendite (V1). Nei Forfettari (aliquota 0%, natura N2.2) concorre al Quadro LM solo a partita incassata per cassa.',
  },
  {
    codice: 'VEN-RIT',
    descrizione: 'Fattura di vendita con ritenuta d\'acconto / Enasarco',
    categoria: 'VENDITE',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'RITENUTA',
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti' },
    contoAvereDefault: { codice: '3015', nome: 'Compensi professionali / Provvigioni' },
    aliquotaDefault: 22,
    noteOperative:
      'Professionisti e Agenti: rileva l\'IVA a debito su V1 e la ritenuta d\'acconto IRPEF/Enasarco subita (rilevata contabilmente all\'incasso).',
  },
  {
    codice: 'VEN-INTRA',
    descrizione: 'Fattura di vendita Intracomunitaria / Esportazione (V2)',
    categoria: 'VENDITE',
    registroDefault: 'V2',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '1112', nome: 'Crediti verso Clienti Esteri / UE' },
    contoAvereDefault: { codice: '3012', nome: 'Ricavi cessioni Intra-UE / Esportazioni' },
    aliquotaDefault: 0,
    natureSdiConsigliate: ['N3.2', 'N3.1', 'N2.1'],
    noteOperative:
      'Cessioni non imponibili art. 41 DL 331/93 o art. 8 DPR 633/72 (aliquota 0%, natura N3.2 / N3.1) annotate sul sezionale V2.',
  },
  {
    codice: 'VEN-CORR',
    descrizione: 'Fattura emessa su corrispettivi già battuti a RT',
    categoria: 'VENDITE',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 0,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti' },
    contoAvereDefault: { codice: '3020', nome: 'Storno corrispettivi fatturati' },
    aliquotaDefault: 22,
    noteOperative:
      'Fattura richiesta dal cliente a fronte di scontrino/corrispettivo già trasmesso a RT: evita la duplicazione dell\'IVA a debito in liquidazione.',
  },
  {
    codice: 'VEN-SSN',
    descrizione: 'Foglio liquidazione compensi medici convenzionati ASL/SSN',
    categoria: 'VENDITE',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'RITENUTA',
    contoDareDefault: { codice: '1115', nome: 'Crediti verso ASL / SSN' },
    contoAvereDefault: { codice: '3018', nome: 'Compensi sanitari esenti art. 10 n. 18' },
    aliquotaDefault: 0,
    natureSdiConsigliate: ['N4'],
    noteOperative:
      'Compensi medici convenzionati ASL esenti IVA art. 10 n. 18 con quote ENPAM e ritenute d\'acconto. Gestire l\'incasso analitico da Prima Nota.',
  },
  {
    codice: 'VEN-TRA',
    descrizione: 'Fattura vendita autotrasportatori (Art. 74 c. 4 DPR 633/72)',
    categoria: 'VENDITE',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti' },
    contoAvereDefault: { codice: '3010', nome: 'Ricavi autotrasporto merci conto terzi' },
    aliquotaDefault: 22,
    noteOperative:
      'Riservata agli autotrasportatori con differimento dell\'esigibilità IVA al trimestre solare successivo (art. 74 c. 4 DPR 633/72).',
  },
  {
    codice: 'VEN-RIEP',
    descrizione: 'Documento riepilogativo fatture emesse (< 300 €)',
    categoria: 'VENDITE',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti' },
    contoAvereDefault: { codice: '3010', nome: 'Ricavi vendite riepilogativi' },
    aliquotaDefault: 22,
    noteOperative:
      'Riepilogo mensile globale delle fatture attive di importo unitario inferiore a 300 € emesse nel mese solare.',
  },

  // =========================================================================
  // 3. NOTE DI CREDITO & STORNI — REGISTRI DEDICATI NCA1 E NCV1 (SEGNO -1)
  // =========================================================================
  {
    codice: 'NC-ACQ',
    descrizione: 'Nota di credito ricevuta da fornitore (Registro NCA1 — a storno)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCA1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_ACQ',
    contoDareDefault: { codice: '2010', nome: 'Debiti verso Fornitori (storno)' },
    contoAvereDefault: { codice: '4090', nome: 'Resi, abbuoni e rettifiche su acquisti' },
    aliquotaDefault: 22,
    noteOperative:
      'Annotata nel registro separato NCA1 (non sporca il registro A1). Inserire con importi POSITIVI: il gestionale applica automaticamente il segno negativo (-1) a storno dell\'IVA a credito in Liquidazione IVA.',
  },
  {
    codice: 'NC-ACQ-RIT',
    descrizione: 'Nota di credito ricevuta con ritenuta d\'acconto (NCA1 — a storno)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCA1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_ACQ',
    contoDareDefault: { codice: '2010', nome: 'Debiti verso Fornitori (storno)' },
    contoAvereDefault: { codice: '4090', nome: 'Rettifica parcelle e compensi professionali' },
    aliquotaDefault: 22,
    noteOperative:
      'Nota di accredito fornitore su parcella con ritenuta: annotata su registro separato NCA1 a storno automatico di imponibile, IVA a credito e ritenuta.',
  },
  {
    codice: 'NC-ACQ-RC',
    descrizione: 'Nota di credito ricevuta Reverse Charge (Storno doppio NCA1 + NCV1)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCA1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_RC_DOPPIA',
    registroGemello: 'NCV1',
    contoTransitorioCodice: '8010',
    contoTransitorioNome: 'Storno Transitorio Reverse Charge',
    contoDareDefault: { codice: '2010', nome: 'Debiti verso Fornitori (storno RC)' },
    contoAvereDefault: { codice: '4090', nome: 'Resi e rettifiche acquisti Reverse Charge' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.1', 'N6.2', 'N6.3', 'N6.4', 'N6.5', 'N6.6', 'N6.7', 'N6.8', 'N6.9'],
    noteOperative:
      'Inserire con importi POSITIVI: annota lo storno su NCA1 (riduce IVA a credito) e genera automaticamente la scrittura gemella di storno su NCV1 (riduce IVA a debito integrata).',
  },
  {
    codice: 'NC-ACQ-INTRA',
    descrizione: 'Nota di credito ricevuta Intra-UE (Storno doppio NCA1 + NCV1)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCA1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_RC_DOPPIA',
    registroGemello: 'NCV1',
    contoTransitorioCodice: '8015',
    contoTransitorioNome: 'Storno Transitorio Acquisti Intra-UE',
    contoDareDefault: { codice: '2012', nome: 'Debiti verso Fornitori UE (storno)' },
    contoAvereDefault: { codice: '4090', nome: 'Resi e rettifiche acquisti Intra-UE' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['N6.9'],
    noteOperative:
      'Storno di acquisto intracomunitario UE: inserita con importi positivi su NCA1, genera in automatico lo storno gemello su NCV1 per azzerare sia IVA a credito che IVA a debito.',
  },
  {
    codice: 'NC-ACQ-SP',
    descrizione: 'Nota di credito ricevuta Split Payment (Storno doppio NCA1 + NCV1)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCA1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_SP_DOPPIA',
    registroGemello: 'NCV1',
    contoTransitorioCodice: '2215',
    contoTransitorioNome: 'Storno Erario c/IVA Split Payment',
    contoDareDefault: { codice: '2010', nome: 'Debiti verso Fornitori (storno Split)' },
    contoAvereDefault: { codice: '4090', nome: 'Rettifiche acquisti Split Payment' },
    aliquotaDefault: 22,
    natureSdiConsigliate: ['S'],
    noteOperative:
      'Rettifica acquisti in Split Payment: inserita con importi positivi su NCA1, genera automaticamente lo storno dell\'IVA a debito verso Erario su NCV1.',
  },
  {
    codice: 'ACQ-STORNO',
    descrizione: 'Storno contabile fattura di acquisto / scheda carburante',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCA1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_ACQ',
    contoDareDefault: { codice: '2010', nome: 'Debiti verso Fornitori (storno)' },
    contoAvereDefault: { codice: '4090', nome: 'Storno costi per errata imputazione' },
    aliquotaDefault: 22,
    noteOperative:
      'Storno contabile di documento di acquisto per cancellazione o errata imputazione: annotato su NCA1 con effetto automatico a riduzione in Liquidazione IVA.',
  },
  {
    codice: 'NC-VEN',
    descrizione: 'Nota di credito emessa a cliente (Registro NCV1 — a storno)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCV1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_VEN',
    contoDareDefault: { codice: '3090', nome: 'Resi, abbuoni e rettifiche su vendite' },
    contoAvereDefault: { codice: '1110', nome: 'Crediti verso Clienti (storno)' },
    aliquotaDefault: 22,
    noteOperative:
      'Annotata nel registro separato NCV1 (non sporca il registro vendite V1). Inserire con importi POSITIVI: storna automaticamente l\'IVA a debito nella Liquidazione IVA.',
  },
  {
    codice: 'NC-VEN-RIT',
    descrizione: 'Nota di credito emessa con ritenuta d\'acconto (NCV1 — a storno)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCV1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_VEN',
    contoDareDefault: { codice: '3090', nome: 'Rettifica compensi / provvigioni emesse' },
    contoAvereDefault: { codice: '1110', nome: 'Crediti verso Clienti (storno)' },
    aliquotaDefault: 22,
    noteOperative:
      'Nota di variazione attiva su parcella o provvigione con ritenuta: registrata su NCV1 con storno automatico dell\'IVA a debito.',
  },
  {
    codice: 'NC-VEN-TRA',
    descrizione: 'Nota di credito emessa autotrasportatori (NCV1 — art. 74 c. 4)',
    categoria: 'NOTE_CREDITO',
    registroDefault: 'NCV1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: -1,
    meccanismo: 'NOTA_CREDITO_VEN',
    contoDareDefault: { codice: '3090', nome: 'Rettifiche ricavi autotrasporto' },
    contoAvereDefault: { codice: '1110', nome: 'Crediti verso Clienti (storno)' },
    aliquotaDefault: 22,
    noteOperative:
      'Nota di credito emessa da autotrasportatori con differimento IVA al trimestre successivo (registro dedicato NCV1).',
  },

  // =========================================================================
  // 4. CORRISPETTIVI
  // =========================================================================
  {
    codice: 'COR-SCO',
    descrizione: 'Corrispettivi giornalieri / mensili a scorporo',
    categoria: 'CORRISPETTIVI',
    registroDefault: 'C1',
    richiedeProtocollo: false,
    effettoPartita: 'NESSUNO',
    segnoIva: 1,
    meccanismo: 'CORRISPETTIVI_SCORPORO',
    contoDareDefault: { codice: '1010', nome: 'Cassa / Incassi Corrispettivi RT' },
    contoAvereDefault: { codice: '3020', nome: 'Corrispettivi vendite al minuto' },
    aliquotaDefault: 22,
    noteOperative:
      'Commercio al minuto: annotazione corrispettivi lordi su Registro Corrispettivi (C1) con scorporo automatico dell\'IVA per aliquota.',
  },
  {
    codice: 'COR-VEN',
    descrizione: 'Corrispettivi in regime di ventilazione IVA (Art. 24 c. 3)',
    categoria: 'CORRISPETTIVI',
    registroDefault: 'CV1',
    richiedeProtocollo: true,
    effettoPartita: 'NESSUNO',
    segnoIva: 1,
    meccanismo: 'CORRISPETTIVI_SCORPORO',
    contoDareDefault: { codice: '1010', nome: 'Cassa Corrispettivi Ventilati' },
    contoAvereDefault: { codice: '3022', nome: 'Corrispettivi ventilati (DM 24/02/1973)' },
    aliquotaDefault: 22,
    noteOperative:
      'Regime speciale ventilazione IVA (farmacie, alimentari, casalinghi): l\'IVA a debito è ripartita in proporzione agli acquisti destinati alla rivendita.',
  },
  {
    codice: 'COR-TIT',
    descrizione: 'Corrispettivi cessione titoli, obbligazioni o quote',
    categoria: 'CORRISPETTIVI',
    registroDefault: 'C1',
    richiedeProtocollo: true,
    effettoPartita: 'NESSUNO',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '1020', nome: 'Banca c/c' },
    contoAvereDefault: { codice: '3080', nome: 'Proventi cessione titoli/quote (esenti art. 10)' },
    aliquotaDefault: 0,
    natureSdiConsigliate: ['N4'],
    noteOperative:
      'Rilevazione dei corrispettivi esenti IVA art. 10 n. 4 derivanti dalla cessione di titoli di Stato, obbligazioni o partecipazioni.',
  },

  // =========================================================================
  // 5. CAUSALI SPECIALI, AUTOFATTURE E REGIME SEMPLIFICATO (NO IVA)
  // =========================================================================
  {
    codice: 'NOIVA-COSTO',
    descrizione: 'Costo generico — Annotazione NO IVA (Semplificata)',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'NESSUNO',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '4100', nome: 'Costi del personale / INPS / INAIL / Polizze' },
    contoAvereDefault: { codice: '2599', nome: 'Conto transitorio Annotazioni NO IVA' },
    aliquotaDefault: 0,
    noteOperative:
      'Cardine Contabilità Semplificate: annota sui registri IVA costi privi di fattura elettronica (stipendi, contributi INPS, premi INAIL, polizze, oneri bancari) ai fini del Quadro RG.',
  },
  {
    codice: 'NOIVA-RICAVO',
    descrizione: 'Ricavo / Provento generico — Annotazione NO IVA',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'V1',
    richiedeProtocollo: true,
    effettoPartita: 'NESSUNO',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '2599', nome: 'Conto transitorio Annotazioni NO IVA' },
    contoAvereDefault: { codice: '3095', nome: 'Altri ricavi e proventi fuori campo IVA' },
    aliquotaDefault: 0,
    noteOperative:
      'Annotazione nel registro vendite di proventi e ricavi privi di fattura (es. contributi, rimborsi) per la concorrenza al reddito nel Quadro RG.',
  },
  {
    codice: 'NOIVA-COMP-RIT',
    descrizione: 'Compenso generico con ritenuta (non da fattura ordinaria)',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 0,
    meccanismo: 'RITENUTA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '4026', nome: 'Compensi e provvigioni soggetti a ritenuta' },
    contoAvereDefault: { codice: '2015', nome: 'Debiti per compensi a terzi' },
    aliquotaDefault: 0,
    noteOperative:
      'Rilevazione di compensi o provvigioni atipici soggetti a ritenuta d\'acconto non documentati da fattura elettronica ordinaria.',
  },
  {
    codice: 'NOIVA-OCC',
    descrizione: 'Prestazione occasionale (Art. 67 TUIR — Ritenuta 20% F24 1040)',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 0,
    meccanismo: 'RITENUTA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '4028', nome: 'Compensi lavoro autonomo occasionale' },
    contoAvereDefault: { codice: '2015', nome: 'Debiti verso prestatori occasionali' },
    aliquotaDefault: 0,
    noteOperative:
      'Ricevute di lavoro autonomo occasionale (art. 67 TUIR): fuori campo IVA, soggette a ritenuta d\'acconto 20% da versare con F24 codice tributo 1040.',
  },
  {
    codice: 'AUTO-AGR',
    descrizione: 'Autofattura acquisti da produttori agricoli esonerati (Art. 34 c. 6)',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'APRE',
    segnoIva: 1,
    meccanismo: 'NESSUNO',
    contoDareDefault: { codice: '4016', nome: 'Acquisti prodotti agricoli (art. 34 c. 6)' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso produttori agricoli' },
    aliquotaDefault: 4,
    noteOperative:
      'Acquisti da agricoltori in regime di esonero ex art. 34 c. 6 DPR 633/72 con applicazione delle percentuali di compensazione.',
  },
  {
    codice: 'AUTO-SPLAF',
    descrizione: 'Autofattura regolarizzazione splafonamento IVA (TD21)',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'A1',
    richiedeProtocollo: true,
    effettoPartita: 'NESSUNO',
    segnoIva: 1,
    meccanismo: 'REVERSE_CHARGE_DOPPIA',
    registroGemello: 'V2',
    contoTransitorioCodice: '8018',
    contoTransitorioNome: 'Transitorio Splafonamento Plafond IVA',
    contoDareDefault: { codice: '4018', nome: 'Regolarizzazione splafonamento IVA (TD21)' },
    contoAvereDefault: { codice: '2210', nome: 'Erario c/IVA da splafonamento' },
    aliquotaDefault: 22,
    noteOperative:
      'Regolarizzazione del superamento del plafond IVA per esportatori abituali con doppia annotazione automatica su A1 e V2.',
  },
  {
    codice: 'RETT-REGIME',
    descrizione: 'Rettifica costi/ricavi passaggio regime contabile (Art. 18 c. 5)',
    categoria: 'SPECIALI_NO_IVA',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'NESSUNO',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '4900', nome: 'Rettifiche passaggio regime cassa/competenza' },
    contoAvereDefault: { codice: '3900', nome: 'Neutralizzazione salti/duplicazioni imposta' },
    aliquotaDefault: 0,
    noteOperative:
      'Scritture contabili in Prima Nota Generale per neutralizzare salti o duplicazioni d\'imposta nel passaggio tra cassa reale, opzione art. 18 c. 5 e competenza.',
  },

  // =========================================================================
  // 6. MOVIMENTI FINANZIARI E CHIUSURA PARTITE (PRINCIPIO DI CASSA)
  // =========================================================================
  {
    codice: 'FIN-PAG-FORN',
    descrizione: 'Pagamento fornitore (Chiusura partita — Cassa/Banca)',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'CHIUDE',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '2010', nome: 'Debiti verso Fornitori' },
    contoAvereDefault: { codice: '1020', nome: 'Banca c/c / Cassa' },
    aliquotaDefault: 0,
    noteOperative:
      'Registra l\'uscita finanziaria chiudendo la partita fornitore: rende fiscalmente deducibile il costo nei regimi per cassa (Professionisti, Semplificati cassa, Quadro RS Forfettari).',
  },
  {
    codice: 'FIN-INC-CLI',
    descrizione: 'Incasso cliente (Chiusura partita — Cassa/Banca)',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'CHIUDE',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '1020', nome: 'Banca c/c / Cassa' },
    contoAvereDefault: { codice: '1110', nome: 'Crediti verso Clienti' },
    aliquotaDefault: 0,
    noteOperative:
      'Registra l\'entrata finanziaria chiudendo la partita cliente: nei Forfettari abilita la rilevanza del ricavo nel Quadro LM (principio di cassa puro) e nei professionisti rileva la ritenuta subita.',
  },
  {
    codice: 'FIN-INC-NCF',
    descrizione: 'Incasso / Compensazione nota di credito ricevuta da fornitore',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'CHIUDE',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '1020', nome: 'Banca c/c / Cassa' },
    contoAvereDefault: { codice: '2010', nome: 'Debiti verso Fornitori (chiusura NC)' },
    aliquotaDefault: 0,
    noteOperative:
      'Chiusura finanziaria o compensazione di note di credito passive ricevute da fornitori.',
  },
  {
    codice: 'FIN-PAG-NCC',
    descrizione: 'Rimborso / Pagamento nota di credito emessa a cliente',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'CHIUDE',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti (rimborso NC)' },
    contoAvereDefault: { codice: '1020', nome: 'Banca c/c / Cassa' },
    aliquotaDefault: 0,
    noteOperative:
      'Rimborso finanziario al cliente a seguito di nota di variazione/credito attiva emessa.',
  },
  {
    codice: 'FIN-INSOLUTO',
    descrizione: 'Addebito insoluto cliente (Riapertura partita Ri.Ba./Effetti)',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'RIAPRE',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '1110', nome: 'Crediti verso Clienti (insoluto)' },
    contoAvereDefault: { codice: '1020', nome: 'Banca c/c (addebito insoluto)' },
    aliquotaDefault: 0,
    noteOperative:
      'Riapertura automatica della partita cliente a seguito di mancato buon fine di Ri.Ba. o effetti commerciali.',
  },
  {
    codice: 'FIN-POS',
    descrizione: 'Incasso giornaliero POS / Carte di credito e commissioni',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'NESSUNO',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '1020', nome: 'Banca c/c (accredito POS)' },
    contoAvereDefault: { codice: '1015', nome: 'Crediti c/POS e carte di credito' },
    aliquotaDefault: 0,
    noteOperative:
      'Rilevazione diretta degli accrediti bancari da terminale POS/carte di credito con eventuale separazione delle commissioni bancarie.',
  },
  {
    codice: 'FIN-F24',
    descrizione: 'Versamento Tributi e Contributi F24 / F23',
    categoria: 'FINANZIARIE',
    registroDefault: 'GEN',
    richiedeProtocollo: false,
    effettoPartita: 'NESSUNO',
    segnoIva: 0,
    meccanismo: 'NO_IVA',
    isScritturaNoIva: true,
    contoDareDefault: { codice: '2210', nome: 'Erario c/IVA, Ritenute e Contributi INPS' },
    contoAvereDefault: { codice: '1020', nome: 'Banca c/c (addebito F24)' },
    aliquotaDefault: 0,
    noteOperative:
      'Contabilizzazione deleghe F24: chiude i debiti IVA periodici, le ritenute IRPEF operate e i contributi previdenziali INPS (deducibili nel rigo LM35 per i forfettari).',
  },
]

export function trovaCausaleContabile(codice?: string | null): CausaleContabileDef | undefined {
  if (!codice) return undefined
  const norm = codice.trim().toUpperCase()
  return CAUSALI_CONTABILI.find((c) => c.codice.toUpperCase() === norm)
}
