// src/components/contabilita/AziendaContabilitaTab.tsx
// Modulo Contabilità, Registri IVA con Protocolli Progressivi, Prima Nota, Scritture NO IVA e Piano dei Conti
// Specifiche Dott. Antonio Tuzio

'use client'

import * as React from 'react'
import {
  BookOpen,
  Plus,
  Receipt,
  FileSpreadsheet,
  RefreshCw,
  Trash2,
  Calendar,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Building,
  Printer,
  FileText,
  RotateCcw,
  Zap,
  Bot,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { formatEuro, formatData } from '@/lib/utils'
import { TABELLA_IVA_CGN, CodificaIvaCGN, trovaCodificaCgn } from '@/lib/cgn-tabelle-iva'
import { REGISTRI_IVA_STANDARD, TIPI_SCRITTURE_NO_IVA, trovaRegistroIva, RegistroIvaDef } from '@/lib/registri-iva'
import {
  CAUSALI_CONTABILI,
  CATEGORIE_CAUSALI_LABEL,
  trovaCausaleContabile,
  type CategoriaCausale,
} from '@/lib/causali-contabili'
import { TabelloneCorrispettiviView, LibroGiornaleView } from './CorrispettiviLibroGiornaleTabs'
import { MascheraRegistrazioneVendite } from './MascheraRegistrazioneVendite'
import { ImportaFattureXmlVendite } from './ImportaFattureXmlVendite'

interface AziendaContabilitaTabProps {
  aziendaId: string
  aziendaNome: string
  partitaIva?: string | null
  regimeContabile?: string | null
  periodicitaIva?: string | null
  codiceAteco?: string | null
  onDatiAggiornati?: () => void
}

export function AziendaContabilitaTab({
  aziendaId,
  aziendaNome,
  partitaIva,
  regimeContabile,
  periodicitaIva,
  codiceAteco,
  onDatiAggiornati,
}: AziendaContabilitaTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = React.useState(true)
  const [datiContabili, setDatiContabili] = React.useState<any>(null)
  const [sottoTab, setSottoTab] = React.useState('prima-nota')

  // Filtri registro e anno per i protocolli IVA
  const [filtroRegistro, setFiltroRegistro] = React.useState<string>('A1')
  const [filtroAnno, setFiltroAnno] = React.useState<string>(new Date().getFullYear().toString())

  // Filtri CGN
  const [cgnFiltroAmbito, setCgnFiltroAmbito] = React.useState<string>('TUTTI')
  const [cgnRicerca, setCgnRicerca] = React.useState<string>('')

  // Modale Rinumerazione / Modifica Protocolli
  const [openModalRinumera, setOpenModalRinumera] = React.useState(false)
  const [rinumerando, setRinumerando] = React.useState(false)
  const [rinumeraRegistro, setRinumeraRegistro] = React.useState<string>('A1')
  const [rinumeraPartenza, setRinumeraPartenza] = React.useState<string>('1')
  const [protEdits, setProtEdits] = React.useState<Record<string, string>>({})
  const [salvandoSingoloProt, setSalvandoSingoloProt] = React.useState<string | null>(null)

  // Modale Nuova Registrazione Prima Nota / IVA
  const [openModalNuova, setOpenModalNuova] = React.useState(false)
  const [salvando, setSalvando] = React.useState(false)

  // Modale Diagnostica & Audit Fiscale IA
  const [openModalAudit, setOpenModalAudit] = React.useState(false)
  const [auditCaricamento, setAuditCaricamento] = React.useState(false)
  const [auditDati, setAuditDati] = React.useState<any>(null)

  // Modale Riclassificazione Fiscale Automatica (Quadro RG / LM / RE / RF + ISA + Notebook IA)
  const [openModalRiclassifica, setOpenModalRiclassifica] = React.useState(false)
  const [caricandoRiclassifica, setCaricandoRiclassifica] = React.useState(false)
  const [datiRiclassifica, setDatiRiclassifica] = React.useState<any>(null)

  const handleApriRiclassificaFiscale = async () => {
    setOpenModalRiclassifica(true)
    setCaricandoRiclassifica(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/riclassifica-fiscale`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anno: parseInt(filtroAnno || String(new Date().getFullYear()), 10) }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setDatiRiclassifica(json)
    } catch (e: any) {
      toast({
        title: 'Errore riclassificazione fiscale',
        description: e.message,
        variant: 'destructive',
      })
    } finally {
      setCaricandoRiclassifica(false)
    }
  }

  const stampaProspettoRiclassifica = () => {
    const r = datiRiclassifica?.riclassifica
    if (!r) return
    const refs = datiRiclassifica?.riferimentiNotebook || []
    const w = window.open('', '_blank')
    if (!w) return

    const renderRighi = (rows: any[]) =>
      rows
        .map(
          (row) => `
        <tr style="${row.evidenzia ? 'background:#eef2ff;font-weight:700;' : ''}">
          <td style="font-family:monospace;font-weight:700;width:90px;">${row.rigo}</td>
          <td>
            <div>${row.descrizione}</div>
            ${row.contiCollegati?.length ? `<div style="font-size:10px;color:#475569;margin-top:2px;">Conti: ${row.contiCollegati.join(' • ')}</div>` : ''}
          </td>
          <td style="text-align:right;font-family:monospace;white-space:nowrap;width:130px;">${
            row.rigo === 'LM21' ? `${row.importo}%` : `€ ${Number(row.importo || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          }</td>
        </tr>`
        )
        .join('')

    w.document.write(`
      <!doctype html>
      <html lang="it">
        <head>
          <meta charset="utf-8" />
          <title>Riclassificazione Fiscale ${r.quadroPrincipale} + ISA — ${r.azienda.ragioneSociale} (${r.anno})</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; margin: 22px; font-size: 12px; }
            h1 { font-size: 18px; margin: 0 0 4px 0; color: #1e3a8a; }
            h2 { font-size: 14px; margin: 18px 0 8px 0; padding: 5px 8px; background: #f1f5f9; border-left: 4px solid #1d4ed8; }
            .meta { display: flex; justify-content: space-between; border-bottom: 2px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 14px; font-size: 11px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; }
            th { background: #e2e8f0; text-align: left; font-size: 11px; }
            .box { background: #f8fafc; border: 1px solid #cbd5e1; padding: 8px 10px; margin-bottom: 10px; font-size: 11px; }
            .warn { background: #fffbeb; border-left: 4px solid #d97706; padding: 7px 10px; margin-bottom: 8px; font-size: 11px; }
            @media print { body { margin: 10mm; } }
          </style>
        </head>
        <body>
          <div class="meta">
            <div>
              <h1>PROSPETTO RICLASSIFICAZIONE FISCALE &amp; ISA — ANNO ${r.anno}</h1>
              <div><strong>${r.azienda.ragioneSociale}</strong> — P.IVA: ${r.azienda.partitaIva || 'N/D'} — C.F.: ${r.azienda.codiceFiscale || 'N/D'}</div>
              <div>Regime: <strong>${r.azienda.regimeContabile}</strong> • ATECO: <strong>${r.azienda.codiceAteco || 'N/D'}</strong> ${r.azienda.descrizioneAteco ? `(${r.azienda.descrizioneAteco})` : ''}</div>
            </div>
            <div style="text-align:right;">
              <div>Data stampa: ${new Date().toLocaleDateString('it-IT')}</div>
              <div>Quadro Modello Redditi: <strong>${r.quadroPrincipale}</strong></div>
              <div>Prospetto ISA: <strong>${r.quadroIsa}</strong></div>
            </div>
          </div>

          <h2>1. Conto Economico Civilistico Sintetico (${r.anno})</h2>
          <div class="box">
            <strong>Totale Ricavi / Compensi:</strong> € ${Number(r.contoEconomico.totaleRicavi).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
            &nbsp;&nbsp;|&nbsp;&nbsp;
            <strong>Totale Costi:</strong> € ${Number(r.contoEconomico.totaleCosti).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
            &nbsp;&nbsp;|&nbsp;&nbsp;
            <strong>Risultato Civilistico:</strong> € ${Number(r.contoEconomico.risultatoCivilistico).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
          </div>

          <h2>2. ${r.titoloQuadroPrincipale}</h2>
          <table>
            <thead><tr><th>Rigo</th><th>Descrizione Rigo &amp; Conti Sorgente</th><th style="text-align:right;">Importo (€)</th></tr></thead>
            <tbody>${renderRighi(r.righiDichiarativi)}</tbody>
          </table>

          <h2>3. ${r.titoloQuadroIsa}</h2>
          <table>
            <thead><tr><th>Rigo ISA</th><th>Descrizione Voce ISA &amp; Conti Sorgente</th><th style="text-align:right;">Importo (€)</th></tr></thead>
            <tbody>${renderRighi(r.righiIsa)}</tbody>
          </table>

          ${
            r.avvisiFiscali?.length
              ? `<h2>4. Avvisi di Verifica Fiscale per il Professionista</h2>${r.avvisiFiscali
                  .map((a: string) => `<div class="warn">${a}</div>`)
                  .join('')}`
              : ''
          }

          ${
            refs.length
              ? `<h2>5. Riferimenti Estratti dal Notebook IA dello Studio (Istruzioni AdE)</h2>${refs
                  .map(
                    (ref: any) =>
                      `<div class="box"><strong>${ref.titolo}</strong> (${ref.fonte}): «...${ref.estratto}...»</div>`
                  )
                  .join('')}`
              : ''
          }
          <script>window.print();</script>
        </body>
      </html>
    `)
    w.document.close()
  }

  const esportaJsonRiclassifica = () => {
    if (!datiRiclassifica?.riclassifica) return
    const r = datiRiclassifica.riclassifica
    const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `riclassifica_${r.quadroPrincipale}_ISA_${r.azienda.ragioneSociale.replace(/[^a-zA-Z0-9]/g, '_')}_${r.anno}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const [filtroCatCausale, setFiltroCatCausale] = React.useState<CategoriaCausale | 'TUTTE'>('TUTTE')
  const [formPN, setFormPN] = React.useState({
    dataRegistrazione: new Date().toISOString().split('T')[0],
    dataCompetenza: new Date().toISOString().split('T')[0],
    numeroDocumento: '',
    dataDocumento: '',
    descrizione: '',
    contoDareCodice: '',
    contoDareNome: '',
    contoAvereCodice: '',
    contoAvereNome: '',
    importoDare: '',
    importoAvere: '',
    tipoRegistro: 'ACQUISTI',
    registroCodice: 'A1',
    protocollo: '',
    anno: new Date().getFullYear().toString(),
    codiceIvaCgn: '',
    naturaSdi: '',
    anagraficaSoggetto: '',
    isScritturaNoIva: false,
    aliquotaIva: '22',
    impostaIva: '',
    reverseCharge: false,
    splitPayment: false,
    causaleCodice: 'ACQ-ORD',
    segnoIva: 1,
    note: '',
  })

  const applicaCausaleContabile = React.useCallback(
    (codice: string) => {
      const c = trovaCausaleContabile(codice)
      if (!c) return
      const regDef = trovaRegistroIva(c.registroDefault)
      const nextProt = datiContabili?.prossimiProtocolliPerRegistro?.[c.registroDefault] ?? 1
      setFormPN((prev) => {
        const impBase = parseFloat(prev.importoDare || prev.importoAvere || '0') || 0
        const aliqStr = c.aliquotaDefault != null ? String(c.aliquotaDefault) : prev.aliquotaIva
        const aliqNum = parseFloat(aliqStr) || 0
        const nuovaIva =
          c.isScritturaNoIva || aliqNum === 0
            ? '0'
            : impBase > 0
            ? ((impBase * aliqNum) / 100).toFixed(2)
            : prev.impostaIva

        return {
          ...prev,
          causaleCodice: c.codice,
          registroCodice: c.registroDefault,
          tipoRegistro: regDef.tipo,
          protocollo: String(nextProt),
          descrizione: c.descrizione,
          contoDareCodice: c.contoDareDefault?.codice || prev.contoDareCodice,
          contoDareNome: c.contoDareDefault?.nome || prev.contoDareNome,
          contoAvereCodice: c.contoAvereDefault?.codice || prev.contoAvereCodice,
          contoAvereNome: c.contoAvereDefault?.nome || prev.contoAvereNome,
          aliquotaIva: aliqStr,
          impostaIva: nuovaIva,
          naturaSdi: c.natureSdiConsigliate?.[0] || '',
          isScritturaNoIva: Boolean(c.isScritturaNoIva),
          reverseCharge:
            c.meccanismo === 'REVERSE_CHARGE_SEMPL' ||
            c.meccanismo === 'REVERSE_CHARGE_DOPPIA' ||
            c.meccanismo === 'INTRA_UE_SEMPL' ||
            c.meccanismo === 'INTRA_UE_DOPPIA' ||
            c.meccanismo === 'NOTA_CREDITO_RC_DOPPIA',
          splitPayment:
            c.meccanismo === 'SPLIT_PAYMENT_ACQ' || c.meccanismo === 'NOTA_CREDITO_SP_DOPPIA',
          segnoIva: c.segnoIva,
        }
      })
    },
    [datiContabili]
  )

  // Avviso Preventivo in Tempo Reale dell'Agente Mastro (prima del salvataggio)
  const inlineWarning = React.useMemo(() => {
    if (!openModalNuova) return null
    const d = parseFloat(formPN.importoDare) || 0
    const a = parseFloat(formPN.importoAvere) || 0
    const aliq = parseFloat(formPN.aliquotaIva) || 0
    const desc = (formPN.descrizione || '').toLowerCase()

    // 1. Coerenza cronologica: Data registrazione >= Data documento (regola bloccante CGN / DPR 633/72)
    if (formPN.dataRegistrazione && formPN.dataDocumento && formPN.dataRegistrazione < formPN.dataDocumento) {
      return {
        tipo: 'ERRORE',
        titolo: 'Data Registrazione anteriore alla Data Documento',
        messaggio: `Per conformità SdI / DPR 633/72 (artt. 23 e 25), la Data di Registrazione (${formPN.dataRegistrazione}) non può essere anteriore alla Data Documento (${formPN.dataDocumento}).`,
      }
    }

    // 2. Squadratura Dare != Avere
    if (d > 0 && a > 0 && Math.abs(d - a) > 0.01) {
      return {
        tipo: 'ERRORE',
        titolo: `Squadratura Dare / Avere di € ${Math.abs(d - a).toFixed(2)}`,
        messaggio: `I mastri Dare (€ ${d.toFixed(2)}) e Avere (€ ${a.toFixed(2)}) non pareggiano. La partita doppia richiede il perfetto pareggio prima del salvataggio.`,
      }
    }

    // 2. Regime Forfettario con IVA
    if (regimeContabile === 'FORFETTARIO' && formPN.tipoRegistro === 'VENDITE' && aliq > 0) {
      return {
        tipo: 'ERRORE',
        titolo: 'Regime Forfettario: IVA non applicabile (N2.2)',
        messaggio: `Le fatture emesse dai contribuenti in regime forfettario non espongono IVA (L. 190/2014). Imposta aliquota a 0% e codice CGN FORF (Natura SDI N2.2).`,
      }
    }

    // 3. Costi stipendiali / previdenziali con IVA
    if ((desc.includes('stipend') || desc.includes('buste paga') || desc.includes('inps') || desc.includes('inail')) && aliq > 0) {
      return {
        tipo: 'ERRORE',
        titolo: 'Oneri stipendiali/previdenziali esenti da IVA',
        messaggio: `Le retribuzioni e i contributi sono operazioni fuori campo IVA (art. 2 DPR 633/72). Azzera l'aliquota ed imposta Scrittura NO IVA (Causale 899).`,
      }
    }

    // 4. Reverse charge
    if ((desc.includes('reverse charge') || desc.includes('pulizie') || desc.includes('rottami')) && !formPN.reverseCharge && formPN.registroCodice !== 'AR1') {
      return {
        tipo: 'ATTENZIONE',
        titolo: 'Possibile Reverse Charge (Inversione Contabile)',
        messaggio: `La voce indica un'operazione tipica da reverse charge (art. 17 c. 6). Ricordati di selezionare la casella Reverse Charge e il registro AR1.`,
      }
    }

    return null
  }, [openModalNuova, formPN, regimeContabile])

  const caricaContabilita = React.useCallback(async () => {
    setLoading(true)
    try {
      const regQuery = filtroRegistro !== 'TUTTI' ? `&registroCodice=${encodeURIComponent(filtroRegistro)}` : ''
      const annoQuery = filtroAnno ? `&anno=${encodeURIComponent(filtroAnno)}` : ''
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita?t=${Date.now()}${regQuery}${annoQuery}`)
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      setDatiContabili(dati)
    } catch (e: any) {
      toast({ title: 'Errore contabilità', description: e.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [aziendaId, filtroRegistro, filtroAnno, toast])

  React.useEffect(() => {
    caricaContabilita()
  }, [caricaContabilita])

  // Salva Scrittura Contabile / IVA
  const handleSalvaPrimaNota = async () => {
    if (!formPN.descrizione.trim()) {
      toast({ title: 'Inserisci la causale / descrizione operazione', variant: 'destructive' })
      return
    }
    const impDare = parseFloat(formPN.importoDare) || 0
    const impAvere = parseFloat(formPN.importoAvere) || 0
    if (impDare <= 0 && impAvere <= 0) {
      toast({ title: 'Inserisci un importo valido in Dare o in Avere', variant: 'destructive' })
      return
    }

    setSalvando(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formPN),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: '✅ Registrazione salvata', description: dati.messaggio })
      setOpenModalNuova(false)
      // Reset form parziale
      setFormPN({
        dataRegistrazione: new Date().toISOString().split('T')[0],
        dataCompetenza: new Date().toISOString().split('T')[0],
        numeroDocumento: '',
        dataDocumento: '',
        descrizione: '',
        contoDareCodice: '',
        contoDareNome: '',
        contoAvereCodice: '',
        contoAvereNome: '',
        importoDare: '',
        importoAvere: '',
        tipoRegistro: formPN.tipoRegistro,
        registroCodice: formPN.registroCodice,
        protocollo: '',
        anno: formPN.anno,
        codiceIvaCgn: '',
        naturaSdi: '',
        anagraficaSoggetto: '',
        isScritturaNoIva: false,
        aliquotaIva: '22',
        impostaIva: '',
        reverseCharge: false,
        splitPayment: false,
        causaleCodice: formPN.causaleCodice || 'ACQ-ORD',
        segnoIva: formPN.segnoIva ?? 1,
        note: '',
      })
      caricaContabilita()
      onDatiAggiornati?.()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio prima nota', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  // Apertura modale Nuova Registrazione con pre-compilazione automatica del prossimo protocollo
  const apriNuovaRegistrazione = (regOverride?: string) => {
    const regTarget = regOverride || (filtroRegistro === 'TUTTI' ? 'A1' : filtroRegistro)
    const regDef = trovaRegistroIva(regTarget)
    const nextProt = datiContabili?.prossimiProtocolliPerRegistro?.[regTarget] ?? datiContabili?.prossimoProtocollo ?? 1
    setFormPN((prev) => ({
      ...prev,
      registroCodice: regTarget,
      tipoRegistro: regDef.tipo,
      anno: filtroAnno || new Date().getFullYear().toString(),
      protocollo: String(nextProt),
    }))
    setOpenModalNuova(true)
  }

  // Apertura modale Modifica Protocolli allineata al registro corrente
  const apriModalModificaProtocolli = () => {
    const regTarget = filtroRegistro === 'TUTTI' ? 'A1' : filtroRegistro
    setRinumeraRegistro(regTarget)
    setRinumeraPartenza('1')
    const edits: Record<string, string> = {}
    ;(datiContabili?.primaNota || []).forEach((e: any) => {
      edits[e.id] = e.protocollo != null ? String(e.protocollo) : ''
    })
    setProtEdits(edits)
    setOpenModalRinumera(true)
  }

  // Azione Rinumera / Modifica Protocolli
  const handleRinumeraProtocolli = async () => {
    const regTarget = rinumeraRegistro || (filtroRegistro === 'TUTTI' ? 'A1' : filtroRegistro)
    const annoTarget = filtroAnno || new Date().getFullYear().toString()
    setRinumerando(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rinumera-protocolli',
          registroCodice: regTarget,
          anno: annoTarget,
          numeroPartenza: parseInt(rinumeraPartenza) || 1,
        }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: '⚡ Rinumerazione Protocolli completata', description: dati.messaggio })
      setOpenModalRinumera(false)
      caricaContabilita()
    } catch (e: any) {
      toast({ title: 'Errore rinumerazione', description: e.message, variant: 'destructive' })
    } finally {
      setRinumerando(false)
    }
  }

  // Modifica manuale di un singolo numero di protocollo
  const handleModificaSingoloProtocollo = async (entryId: string) => {
    const val = protEdits[entryId]
    const num = parseInt(val)
    if (isNaN(num) || num < 1) {
      toast({ title: 'Protocollo non valido', description: 'Inserisci un numero intero >= 1 (campo obbligatorio).', variant: 'destructive' })
      return
    }
    setSalvandoSingoloProt(entryId)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'modifica-protocollo',
          entryId,
          nuovoProtocollo: num,
        }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: '✅ Protocollo aggiornato', description: dati.messaggio })
      caricaContabilita()
    } catch (e: any) {
      toast({ title: 'Errore modifica protocollo', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoSingoloProt(null)
    }
  }

  // Azione Diagnostica & Audit Fiscale IA
  const handleEseguiAudit = async () => {
    setAuditCaricamento(true)
    setOpenModalAudit(true)
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita/audit`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setAuditDati(json)
    } catch (e: any) {
      toast({ title: 'Errore durante audit IA', description: e.message, variant: 'destructive' })
    } finally {
      setAuditCaricamento(false)
    }
  }

  // Pre-compilazione rapida per "Scritture NO IVA" (Paghe, INPS, INAIL, Assicurazioni, Fine Anno)
  const apriScritturaNoIva = (conf: typeof TIPI_SCRITTURE_NO_IVA[0]) => {
    const regDest = conf.registroDestinazione || 'A1'
    const regDef = trovaRegistroIva(regDest)
    const nextProt = datiContabili?.prossimiProtocolliPerRegistro?.[regDest] ?? 1
    setFormPN((prev) => ({
      ...prev,
      registroCodice: regDest,
      tipoRegistro: regDef.tipo,
      protocollo: String(nextProt),
      descrizione: conf.causaleDescrizione,
      anagraficaSoggetto: conf.anagraficaFittizia,
      codiceIvaCgn: conf.codiceCgn,
      naturaSdi: conf.naturaSdi || 'Fuori campo',
      aliquotaIva: '0',
      impostaIva: '0',
      isScritturaNoIva: true,
      reverseCharge: false,
      contoDareNome: conf.causaleDescrizione.split('(')[0].trim(),
      contoAvereNome: 'Banca c/c ordinario',
      note: `Scrittura NO IVA (Causale ${conf.causaleCodice}) ai fini della deducibilità nel reddito d'impresa`,
    }))
    setOpenModalNuova(true)
  }

  const handleEliminaEntry = async (id: string) => {
    if (!confirm('Eliminare questa scrittura contabile / registrazione IVA?')) return
    try {
      const res = await fetch(`/api/aziende/${aziendaId}/contabilita?entryId=${id}`, {
        method: 'DELETE',
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: 'Registrazione eliminata' })
      caricaContabilita()
    } catch (e: any) {
      toast({ title: 'Errore eliminazione', description: e.message, variant: 'destructive' })
    }
  }

  // Stampa Ufficiale Registro IVA (ordinamento progressivo crescente per Protocollo 1..N)
  const handleStampaRegistro = () => {
    const regNome = filtroRegistro === 'TUTTI' ? 'Tutti i Registri IVA' : `${filtroRegistro} — ${trovaRegistroIva(filtroRegistro).nome}`
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const ordinatePerProtocollo = [...(datiContabili?.primaNota || [])].sort((a: any, b: any) => {
      const regCmp = (a.registroCodice || 'A1').localeCompare(b.registroCodice || 'A1')
      if (regCmp !== 0) return regCmp
      const pA = a.protocollo ?? Number.MAX_SAFE_INTEGER
      const pB = b.protocollo ?? Number.MAX_SAFE_INTEGER
      if (pA !== pB) return pA - pB
      return new Date(a.dataRegistrazione).getTime() - new Date(b.dataRegistrazione).getTime()
    })

    const rowsHtml = ordinatePerProtocollo.map((e: any) => `
      <tr>
        <td style="border: 1px solid #ddd; padding: 6px; font-family: monospace; font-weight: bold;">${e.registroCodice || 'A1'}/${e.protocollo || '—'}</td>
        <td style="border: 1px solid #ddd; padding: 6px;">${formatData(e.dataRegistrazione)}</td>
        <td style="border: 1px solid #ddd; padding: 6px;">${e.numeroDocumento || '—'} ${e.dataDocumento ? 'del ' + formatData(e.dataDocumento) : ''}</td>
        <td style="border: 1px solid #ddd; padding: 6px;"><strong>${e.anagraficaSoggetto || '—'}</strong> ${e.isScritturaNoIva ? '<span style="color:#d97706; font-size:10px;">[NO IVA]</span>' : ''}</td>
        <td style="border: 1px solid #ddd; padding: 6px;">${e.descrizione}</td>
        <td style="border: 1px solid #ddd; padding: 6px; text-align: right; font-weight: bold;">${Number(e.importoDare) > 0 ? formatEuro(e.importoDare) : Number(e.importoAvere) > 0 ? formatEuro(e.importoAvere) : '—'}</td>
        <td style="border: 1px solid #ddd; padding: 6px; text-align: center;">${e.aliquotaIva != null ? e.aliquotaIva + '%' : e.naturaSdi || '0%'}</td>
        <td style="border: 1px solid #ddd; padding: 6px; text-align: right; font-weight: bold;">${e.impostaIva != null ? formatEuro(e.impostaIva) : '—'}</td>
      </tr>
    `).join('')

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${regNome} — ${aziendaNome} — Anno ${filtroAnno}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 12px; margin: 20px; color: #222; }
            h2, h3 { margin: 0 0 5px 0; }
            .header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 15px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
            th { background: #f3f4f6; border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 11px; }
            .badge { display: inline-block; padding: 2px 6px; font-size: 10px; border-radius: 4px; background: #e0e7ff; color: #3730a3; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>${aziendaNome}</h2>
            <p style="margin: 0; color: #555;">Partita IVA: ${partitaIva || '—'} • Codice Fiscale: ${datiContabili?.azienda?.codiceFiscale || '—'}</p>
            <h3 style="margin-top: 10px; color: #1e40af;">STAMPA UFFICIALE: ${regNome.toUpperCase()} — ANNO ${filtroAnno}</h3>
            <p style="margin: 0; font-size: 11px; color: #666;">Elaborato dal Gestionale Studio Tuzio in data ${new Date().toLocaleDateString('it-IT')}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Protocollo</th>
                <th>Data Reg.</th>
                <th>Doc. N. / Data</th>
                <th>Fornitore / Cliente</th>
                <th>Descrizione Operazione</th>
                <th style="text-align: right;">Imponibile / Costo</th>
                <th style="text-align: center;">Aliquota / Natura</th>
                <th style="text-align: right;">Imposta IVA</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || '<tr><td colspan="8" style="text-align:center; padding: 20px;">Nessuna registrazione nel periodo selezionato</td></tr>'}
            </tbody>
          </table>
          <script>window.print();</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const regimeAttuale = datiContabili?.azienda?.regimeContabile || regimeContabile || 'SEMPLIFICATO'
  const periodicitaAttuale = datiContabili?.azienda?.periodicitaIva || periodicitaIva || 'TRIMESTRALE'

  return (
    <div className="space-y-6">
      {/* Intestazione Contabile Cliente */}
      <Card className="border-l-4 border-l-blue-600 shadow-sm bg-gradient-to-r from-blue-50/40 to-white">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-blue-600" />
                <h3 className="text-xl font-bold text-gray-900">
                  Gestione Contabilità Studio — {aziendaNome}
                </h3>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                P.IVA: <span className="font-semibold text-gray-800">{partitaIva || 'Mancante'}</span> • Codice ATECO: <span className="font-semibold text-gray-800">{codiceAteco || datiContabili?.azienda?.codiceAteco || 'Non impostato'}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-xs py-1 px-2.5 font-medium">
                Regime: {regimeAttuale === 'FORFETTARIO' ? 'FORFETTARIO (Principio di Cassa)' : regimeAttuale}
              </Badge>
              <Badge className={regimeAttuale === 'FORFETTARIO' || periodicitaAttuale === 'FORFETTARIO' || periodicitaAttuale === 'ESCLUSO' ? 'bg-emerald-100 text-emerald-800 border-emerald-200 text-xs py-1 px-2.5 font-medium' : 'bg-purple-100 text-purple-800 border-purple-200 text-xs py-1 px-2.5 font-medium'}>
                IVA: {regimeAttuale === 'FORFETTARIO' || periodicitaAttuale === 'FORFETTARIO' || periodicitaAttuale === 'ESCLUSO' ? 'Escluso IVA — Forfettario (Per Cassa)' : periodicitaAttuale}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={caricaContabilita}
                className="text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" /> Ricarica
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleApriRiclassificaFiscale}
                className="border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-semibold text-xs shadow-sm"
                title="Riclassifica automaticamente il Conto Economico in Quadro RG / LM / RE / RF e Prospetto ISA pronti per la stampa"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1 text-emerald-700" /> Riclassifica RG/LM/ISA
              </Button>
              <Button
                size="sm"
                onClick={() => apriNuovaRegistrazione()}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-sm"
              >
                <Plus className="h-4 w-4 mr-1" /> Nuova Scrittura
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alert Automatico Monitoraggio Soglie Regime Forfettario (€ 85.000 / € 100.000 — L. 190/2014) */}
      {datiContabili?.monitoraggioForfettario && (() => {
        const mf = datiContabili.monitoraggioForfettario
        const pct = Math.min(100, Math.round((mf.ricaviAnno / mf.sogliaImmediata) * 100))
        const stile =
          mf.livello === 'SUPERATA_100K'
            ? 'bg-red-50 border-red-400 text-red-950'
            : mf.livello === 'SUPERATA_85K'
            ? 'bg-orange-50 border-orange-400 text-orange-950'
            : mf.livello === 'ATTENZIONE'
            ? 'bg-amber-50 border-amber-400 text-amber-950'
            : 'bg-emerald-50 border-emerald-300 text-emerald-950'
        const barColor =
          mf.livello === 'SUPERATA_100K'
            ? 'bg-red-600'
            : mf.livello === 'SUPERATA_85K'
            ? 'bg-orange-500'
            : mf.livello === 'ATTENZIONE'
            ? 'bg-amber-500'
            : 'bg-emerald-600'

        return (
          <Card className={`border-2 ${stile}`}>
            <CardContent className="p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  {mf.livello === 'OK' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  )}
                  <span>Monitoraggio Soglie Regime Forfettario (Anno {filtroAnno})</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold">
                  <span>Ricavi: {formatEuro(mf.ricaviAnno)}</span>
                  <span className="text-gray-400">|</span>
                  <span>Soglia 85k: {mf.percentualeSu85k}%</span>
                  <span className="text-gray-400">|</span>
                  <span>Limite 100k: {formatEuro(mf.residuo100k)} residui</span>
                </div>
              </div>
              <div className="w-full h-2.5 bg-white/80 rounded-full overflow-hidden border">
                <div className={`h-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-xs leading-snug">{mf.messaggio}</p>
            </CardContent>
          </Card>
        )
      })()}

      {/* Sotto-Tabs: Registri IVA & Prima Nota | Liquidazione IVA | Piano dei Conti | Flussi AdE | Tabelle CGN */}
      <Tabs value={sottoTab} onValueChange={setSottoTab} className="space-y-4">
        <TabsList className="bg-gray-100 p-1 rounded-lg flex flex-wrap h-auto gap-1">
          <TabsTrigger value="prima-nota" className="gap-1.5 text-xs">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Registri IVA &amp; Prima Nota ({datiContabili?.primaNota?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="fatture-xml-vendite" className="gap-1.5 text-xs font-bold text-emerald-800 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-900">
            <FileText className="h-3.5 w-3.5 text-emerald-600" /> Fatture Emesse (XML)
          </TabsTrigger>
          <TabsTrigger value="maschera-vendite" className="gap-1.5 text-xs font-semibold text-blue-800 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-900">
            <FileText className="h-3.5 w-3.5 text-blue-600" /> Registra Vendite
          </TabsTrigger>
          <TabsTrigger value="corrispettivi" className="gap-1.5 text-xs">
            <Receipt className="h-3.5 w-3.5 text-emerald-600" /> Corrispettivi (C1)
          </TabsTrigger>
          <TabsTrigger value="libro-giornale" className="gap-1.5 text-xs">
            <BookOpen className="h-3.5 w-3.5 text-blue-600" /> Libro Giornale ({datiContabili?.libroGiornale?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="liquidazione-iva" className="gap-1.5 text-xs">
            <Receipt className="h-3.5 w-3.5" /> Liquidazione IVA &amp; LIPE
          </TabsTrigger>
          <TabsTrigger value="piano-conti" className="gap-1.5 text-xs">
            <BookOpen className="h-3.5 w-3.5" /> Piano dei Conti
          </TabsTrigger>
          <TabsTrigger value="flussi-ade" className="gap-1.5 text-xs">
            <ShieldCheck className="h-3.5 w-3.5" /> Fatture AdE &amp; RC
          </TabsTrigger>
          <TabsTrigger value="tabelle-cgn" className="gap-1.5 text-xs font-medium text-indigo-700 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-800">
            <BookOpen className="h-3.5 w-3.5 text-indigo-600" /> Codici IVA &amp; SDI
          </TabsTrigger>
        </TabsList>

        {/* 1. TAB: REGISTRI IVA & PRIMA NOTA (con Protocolli e Scritture NO IVA) */}
        <TabsContent value="prima-nota" className="space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-3 border-b bg-gray-50/50">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Selettore Anno e Registro IVA */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-gray-700">Anno:</span>
                    <Select value={filtroAnno} onValueChange={setFiltroAnno}>
                      <SelectTrigger className="h-8 w-24 text-xs font-bold bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {['2026', '2025', '2024', '2023'].map(a => (
                          <SelectItem key={a} value={a}>{a}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-gray-700">Registro:</span>
                    <Select value={filtroRegistro} onValueChange={setFiltroRegistro}>
                      <SelectTrigger className="h-8 w-56 text-xs font-semibold bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TUTTI">Tutti i Registri ({datiContabili?.primaNota?.length ?? 0})</SelectItem>
                        {REGISTRI_IVA_STANDARD.map(r => (
                          <SelectItem key={r.codice} value={r.codice}>
                            {r.codice} — {r.nome} ({datiContabili?.conteggiPerRegistro?.[r.codice] ?? 0})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Comandi Operativi Studio */}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleEseguiAudit}
                    className="h-8 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-300 shadow-sm"
                    title="L'Agente Mastro verifica squadrature, forfettari, reverse charge, scritture NO IVA e salti di protocollo"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1.5 text-indigo-600" />
                    Audit Errori IA
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={apriModalModificaProtocolli}
                    className="h-8 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-300"
                    title="Controllo e correzione automatica protocolli progressivi del registro"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5 text-amber-600" />
                    Modifica Protocolli
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleStampaRegistro}
                    className="h-8 text-xs font-medium text-gray-700 bg-white hover:bg-gray-100"
                  >
                    <Printer className="h-3.5 w-3.5 mr-1.5 text-gray-600" />
                    Stampa Registro
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => apriNuovaRegistrazione()}
                    className="h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Nuova Registrazione
                  </Button>
                </div>
              </div>

              {/* Barra Struttura Registri IVA Predisposti (Acquisti, Vendite, Corrispettivi, Riepilogativo) */}
              <div className="pt-3 border-t border-gray-200/70 mt-3 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-semibold text-gray-500 uppercase tracking-wider mr-1">Registri Predisposti:</span>
                  {[
                    { label: 'Acquisti', codes: ['A1', 'AS1', 'AI1', 'AR1'], tone: 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100', activeTone: 'bg-blue-600 text-white border-blue-600' },
                    { label: 'Vendite', codes: ['V1', 'V2', 'VS1'], tone: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100', activeTone: 'bg-emerald-600 text-white border-emerald-600' },
                    { label: 'Corrispettivi', codes: ['C1', 'CV1'], tone: 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100', activeTone: 'bg-purple-600 text-white border-purple-600' },
                    { label: 'Riepilogativo', codes: ['R1'], tone: 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200', activeTone: 'bg-slate-700 text-white border-slate-700' },
                  ].map((gruppo) => (
                    <div key={gruppo.label} className="inline-flex items-center gap-1 mr-2">
                      <span className="text-[10px] text-gray-400 font-medium">{gruppo.label}:</span>
                      {gruppo.codes.map((code) => {
                        const def = trovaRegistroIva(code)
                        const active = filtroRegistro === code
                        const count = datiContabili?.conteggiPerRegistro?.[code] ?? 0
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setFiltroRegistro(code)}
                            title={`${code} — ${def.nome}: ${def.descrizione}`}
                            className={`px-2 py-0.5 rounded border font-mono text-[11px] font-semibold transition-colors ${active ? gruppo.activeTone : gruppo.tone}`}
                          >
                            {code} <span className="opacity-75 font-normal">({count})</span>
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Controllo Automatico Protocolli sul Registro Selezionato */}
              {datiContabili?.diagnosticaProtocolli && !datiContabili.diagnosticaProtocolli.regolare && (
                <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">
                        Controllo Automatico Protocolli ({datiContabili.diagnosticaProtocolli.registroCodice}/{datiContabili.diagnosticaProtocolli.anno}):
                      </span>{' '}
                      {datiContabili.diagnosticaProtocolli.messaggi.join(' ')}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={apriModalModificaProtocolli}
                    className="h-7 text-[11px] bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0"
                  >
                    <RotateCcw className="h-3 w-3 mr-1" /> Correggi / Rinumera Ora
                  </Button>
                </div>
              )}

              {/* Bottoni Rapidi Scritture NO IVA (Contabilità Semplificata) */}
              <div className="flex flex-wrap items-center gap-2 pt-3">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                  <Zap className="h-3 w-3 text-amber-500" />
                  Scritture NO IVA (Causale 899 nel Registro Acquisti):
                </span>
                {TIPI_SCRITTURE_NO_IVA.map((s) => (
                  <button
                    key={s.causaleCodice}
                    type="button"
                    onClick={() => apriScritturaNoIva(s)}
                    className="text-[11px] px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-medium transition-colors"
                  >
                    + {s.causaleDescrizione.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/75 text-xs">
                      <TableHead className="font-semibold w-24">Protocollo</TableHead>
                      <TableHead className="font-semibold w-24">Data Reg.</TableHead>
                      <TableHead className="font-semibold w-32">N. Doc / Data</TableHead>
                      <TableHead className="font-semibold">Fornitore / Cliente / Soggetto</TableHead>
                      <TableHead className="font-semibold">Causale / Descrizione Operazione</TableHead>
                      <TableHead className="font-semibold w-20 text-center">Registro</TableHead>
                      <TableHead className="font-semibold text-right w-28">Imponibile/Dare</TableHead>
                      <TableHead className="font-semibold text-right w-28">Ricavo/Avere</TableHead>
                      <TableHead className="font-semibold text-center w-28">Aliquota / SDI</TableHead>
                      <TableHead className="font-semibold text-right w-24">Imposta IVA</TableHead>
                      <TableHead className="font-semibold text-center w-16">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-8 text-gray-500 text-xs">
                          Caricamento registrazioni IVA in corso...
                        </TableCell>
                      </TableRow>
                    ) : !datiContabili?.primaNota || datiContabili.primaNota.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-12">
                          <div className="max-w-md mx-auto text-center space-y-3">
                            <div className="h-12 w-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                              <FileSpreadsheet className="h-6 w-6" />
                            </div>
                            <h4 className="font-semibold text-gray-800">Nessuna registrazione nel registro {filtroRegistro} per il {filtroAnno}</h4>
                            <p className="text-xs text-gray-500">
                              Il registro è pronto per ricevere annotazioni, fatture elettroniche scaricate o scritture manuali.
                            </p>
                            <Button
                              size="sm"
                              onClick={() => apriNuovaRegistrazione()}
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                            >
                              <Plus className="h-4 w-4 mr-1" /> Aggiungi Registrazione
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      datiContabili.primaNota.map((entry: any) => (
                        <TableRow key={entry.id} className="hover:bg-gray-50/50 text-xs">
                          {/* Protocollo Progressivo Obbligatorio */}
                          <TableCell className="font-mono font-bold text-blue-800 whitespace-nowrap">
                            <span className="bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {entry.registroCodice || 'A1'}/{entry.protocollo != null ? entry.protocollo : '—'}
                            </span>
                          </TableCell>

                          {/* Data Registrazione */}
                          <TableCell className="font-medium whitespace-nowrap">
                            {formatData(entry.dataRegistrazione)}
                          </TableCell>

                          {/* Numero e Data Documento */}
                          <TableCell className="whitespace-nowrap text-gray-600">
                            {entry.numeroDocumento ? `Doc. ${entry.numeroDocumento}` : '—'}
                            {entry.dataDocumento && (
                              <span className="block text-[10px] text-gray-400">
                                del {formatData(entry.dataDocumento)}
                              </span>
                            )}
                          </TableCell>

                          {/* Soggetto / Fornitore / Anagrafica Fittizia */}
                          <TableCell className="font-medium text-gray-800">
                            <div>{entry.anagraficaSoggetto || '—'}</div>
                            {entry.isScritturaNoIva && (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[9px] px-1 py-0 font-mono">
                                NO IVA (Causale 899)
                              </Badge>
                            )}
                          </TableCell>

                          {/* Causale / Descrizione */}
                          <TableCell className="text-gray-900 max-w-xs">
                            <div className="truncate font-medium">{entry.descrizione}</div>
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {entry.causaleCodice && (
                                <Badge variant="outline" className="text-[9px] font-mono text-slate-700 border-slate-300 bg-slate-50 px-1 py-0">
                                  {entry.causaleCodice}
                                </Badge>
                              )}
                              {(entry.segnoIva === -1 || entry.registroCodice === 'NCA1' || entry.registroCodice === 'NCV1') && (
                                <Badge className="text-[9px] bg-rose-100 text-rose-800 border border-rose-300 px-1 py-0">
                                  STORNO NC (−)
                                </Badge>
                              )}
                              {entry.reverseCharge && (
                                <Badge variant="outline" className="text-[9px] text-purple-700 border-purple-300 bg-purple-50 px-1 py-0">
                                  Rev. Charge / Intra
                                </Badge>
                              )}
                              {entry.splitPayment && (
                                <Badge variant="outline" className="text-[9px] text-indigo-700 border-indigo-300 bg-indigo-50 px-1 py-0">
                                  Split Payment
                                </Badge>
                              )}
                              {entry.scritturaGemellaId && (
                                <Badge variant="outline" className="text-[9px] text-sky-700 border-sky-300 bg-sky-50 px-1 py-0">
                                  ⇄ Gemella collegata
                                </Badge>
                              )}
                            </div>
                          </TableCell>

                          {/* Codice Registro */}
                          <TableCell className="text-center">
                            <Badge variant="secondary" className="text-[10px] font-mono">
                              {entry.registroCodice || entry.tipoRegistro || 'A1'}
                            </Badge>
                          </TableCell>

                          {/* Dare / Costo */}
                          <TableCell className="text-right font-semibold text-gray-900">
                            {Number(entry.importoDare) > 0 ? formatEuro(entry.importoDare) : '—'}
                          </TableCell>

                          {/* Avere / Ricavo */}
                          <TableCell className="text-right font-semibold text-gray-900">
                            {Number(entry.importoAvere) > 0 ? formatEuro(entry.importoAvere) : '—'}
                          </TableCell>

                          {/* Aliquota / Codice CGN / Natura SDI */}
                          <TableCell className="text-center font-mono text-[11px]">
                            {entry.codiceIvaCgn ? (
                              <span className="font-bold text-indigo-700">{entry.codiceIvaCgn}</span>
                            ) : entry.aliquotaIva != null ? (
                              `${entry.aliquotaIva}%`
                            ) : entry.naturaSdi ? (
                              <span className="text-purple-600">{entry.naturaSdi}</span>
                            ) : (
                              '0%'
                            )}
                          </TableCell>

                          {/* Imposta IVA */}
                          <TableCell className="text-right font-semibold text-gray-800">
                            {Number(entry.impostaIva) > 0 ? formatEuro(entry.impostaIva) : '0,00 €'}
                          </TableCell>

                          {/* Azioni */}
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEliminaEntry(entry.id)}
                              className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                              title="Elimina registrazione"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 1-XML. TAB: IMPORTAZIONE FATTURE EMESSE DA XML + ANAGRAFICA CLIENTI DITTA */}
        <TabsContent value="fatture-xml-vendite" className="space-y-4">
          <ImportaFattureXmlVendite
            aziendaId={aziendaId}
            aziendaNome={aziendaNome}
            onContabilizzato={() => {
              caricaContabilita()
              onDatiAggiornati?.()
            }}
          />
        </TabsContent>

        {/* 1a. TAB: MASCHERA OPERATIVA REGISTRAZIONE IVA VENDITE */}
        <TabsContent value="maschera-vendite" className="space-y-4">
          <MascheraRegistrazioneVendite
            aziendaId={aziendaId}
            regimeContabile={regimeAttuale}
            prossimiProtocolli={datiContabili?.prossimiProtocolliPerRegistro}
            pianoConti={datiContabili?.pianoConti}
            ultimeVendite={(datiContabili?.libroGiornale || [])
              .filter(
                (e: any) =>
                  e.tipoRegistro === 'VENDITE' ||
                  e.registroCodice === 'V1' ||
                  e.registroCodice === 'V2' ||
                  e.registroCodice === 'NCV1'
              )
              .slice()
              .reverse()}
            onRegistrato={() => {
              caricaContabilita()
              onDatiAggiornati?.()
            }}
          />
        </TabsContent>

        {/* 1b. TAB: TABELLONE MENSILE CORRISPETTIVI (C1) */}
        <TabsContent value="corrispettivi" className="space-y-4">
          <TabelloneCorrispettiviView
            aziendaId={aziendaId}
            aziendaNome={aziendaNome}
            partitaIva={partitaIva}
            codiceAteco={codiceAteco || datiContabili?.azienda?.codiceAteco}
            regimeContabile={regimeAttuale}
            annoDefault={parseInt(filtroAnno || String(new Date().getFullYear()), 10)}
            onSalvato={caricaContabilita}
          />
        </TabsContent>

        {/* 1c. TAB: LIBRO GIORNALE CRONOLOGICO (Art. 2216 c.c.) */}
        <TabsContent value="libro-giornale" className="space-y-4">
          <LibroGiornaleView
            aziendaNome={aziendaNome}
            partitaIva={partitaIva}
            regimeContabile={regimeAttuale}
            anno={filtroAnno}
            scritture={datiContabili?.libroGiornale || []}
          />
        </TabsContent>

        {/* 2. TAB: LIQUIDAZIONE IVA PERIODICA & ANNUALE */}
        <TabsContent value="liquidazione-iva" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-rose-500">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  IVA a Debito (Vendite / Fatture Emesse)
                </p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  {formatEuro(datiContabili?.quadraturaIva?.totaleIvaDebito || 0)}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Su imponibile di {formatEuro(datiContabili?.quadraturaIva?.totaleImponibileVendite || 0)}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-emerald-500">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  IVA a Credito (Acquisti Detraibili)
                </p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  {formatEuro(datiContabili?.quadraturaIva?.totaleIvaCredito || 0)}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Su acquisti di {formatEuro(datiContabili?.quadraturaIva?.totaleImponibileAcquisti || 0)}
                </p>
              </CardContent>
            </Card>

            <Card className={`border-l-4 ${(datiContabili?.quadraturaIva?.saldoIva || 0) > 0 ? 'border-l-red-600 bg-red-50/20' : 'border-l-green-600 bg-green-50/20'}`}>
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Saldo Liquidazione Periodica
                </p>
                <p className={`text-2xl font-bold mt-1 ${(datiContabili?.quadraturaIva?.saldoIva || 0) > 0 ? 'text-red-700' : 'text-green-700'}`}>
                  {formatEuro(Math.abs(datiContabili?.quadraturaIva?.saldoIva || 0))}
                </p>
                <p className="text-xs font-semibold mt-1">
                  {(datiContabili?.quadraturaIva?.saldoIva || 0) > 0
                    ? '⚠️ IVA DA VERSARE (Modello F24)'
                    : (datiContabili?.quadraturaIva?.saldoIva || 0) < 0
                    ? '✅ CREDITO IVA DA RIPORTARE'
                    : 'PAREGGIO'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Regime &amp; Periodicità Studio
                </p>
                <p className="text-lg font-bold text-blue-900 mt-1">
                  {periodicitaAttuale === 'ESCLUSO' || periodicitaAttuale === 'FORFETTARIO'
                    ? 'Escluso (Forfettario)'
                    : periodicitaAttuale}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {regimeAttuale}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Dettaglio Storni Note di Credito (NCA1 / NCV1), Reverse Charge & Split Payment */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Card className="bg-rose-50/40 border-rose-200">
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-rose-800 uppercase">Storno NC Vendite (NCV1)</p>
                <p className="text-base font-bold text-rose-700 mt-0.5">
                  − {formatEuro(datiContabili?.quadraturaIva?.stornoIvaVendite || 0)} IVA
                </p>
                <p className="text-[11px] text-rose-700/80">
                  Imponibile stornato: {formatEuro(datiContabili?.quadraturaIva?.stornoImponibileVendite || 0)}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-amber-50/40 border-amber-200">
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-amber-800 uppercase">Storno NC Acquisti (NCA1)</p>
                <p className="text-base font-bold text-amber-700 mt-0.5">
                  − {formatEuro(datiContabili?.quadraturaIva?.stornoIvaAcquisti || 0)} IVA
                </p>
                <p className="text-[11px] text-amber-700/80">
                  Imponibile stornato: {formatEuro(datiContabili?.quadraturaIva?.stornoImponibileAcquisti || 0)}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-purple-50/40 border-purple-200">
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-purple-800 uppercase">Integrazioni RC / Intra-UE</p>
                <p className="text-base font-bold text-purple-700 mt-0.5">
                  {formatEuro(datiContabili?.quadraturaIva?.ivaReverseChargeDebito || 0)} IVA
                </p>
                <p className="text-[11px] text-purple-700/80">
                  Computata a debito e credito in liquidazione
                </p>
              </CardContent>
            </Card>

            <Card className="bg-indigo-50/40 border-indigo-200">
              <CardContent className="p-3.5">
                <p className="text-[11px] font-semibold text-indigo-800 uppercase">Split Payment Erario (Art. 17-ter)</p>
                <p className="text-base font-bold text-indigo-700 mt-0.5">
                  {formatEuro(datiContabili?.quadraturaIva?.ivaSplitPaymentErario || 0)} IVA
                </p>
                <p className="text-[11px] text-indigo-700/80">
                  IVA indetraibile acquisti: {formatEuro(datiContabili?.quadraturaIva?.totaleIvaIndetraibile || 0)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Raccordo Comunicazione LIPE (Quadro VP) */}
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="p-4">
              <div className="text-xs font-bold text-slate-900 mb-2">
                Raccordo Comunicazione Liquidazioni Periodiche IVA (LIPE — Quadro VP)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2 bg-white rounded border">
                  <span className="font-mono font-bold text-blue-800">VP2</span> Tot. Operazioni Attive
                  <div className="font-bold text-sm mt-0.5">{formatEuro(datiContabili?.quadraturaIva?.totaleImponibileVendite || 0)}</div>
                </div>
                <div className="p-2 bg-white rounded border">
                  <span className="font-mono font-bold text-blue-800">VP3</span> Tot. Operazioni Passive
                  <div className="font-bold text-sm mt-0.5">{formatEuro(datiContabili?.quadraturaIva?.totaleImponibileAcquisti || 0)}</div>
                </div>
                <div className="p-2 bg-white rounded border">
                  <span className="font-mono font-bold text-rose-700">VP4</span> IVA Esigibile (a debito)
                  <div className="font-bold text-sm mt-0.5 text-rose-700">{formatEuro(datiContabili?.quadraturaIva?.totaleIvaDebito || 0)}</div>
                </div>
                <div className="p-2 bg-white rounded border">
                  <span className="font-mono font-bold text-emerald-700">VP5</span> IVA Detratta (a credito)
                  <div className="font-bold text-sm mt-0.5 text-emerald-700">{formatEuro(datiContabili?.quadraturaIva?.totaleIvaCredito || 0)}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. TAB: PIANO DEI CONTI */}
        <TabsContent value="piano-conti" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    Piano dei Conti per il Cliente — {datiContabili?.pianoConti?.nome}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Struttura ad albero Mastro, Conto e Sottoconto pronta per il caricamento delle tabelle personalizzate del Dottore.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-semibold text-blue-700 border-blue-300">
                  {datiContabili?.pianoConti?.tipo || 'STANDARD'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {datiContabili?.pianoConti?.sezioni?.map((sez: any) => (
                  <div key={sez.codice} className="border rounded-lg p-3 bg-gray-50/50">
                    <div className="font-semibold text-sm text-gray-800 flex items-center gap-2 border-b pb-1.5 mb-2">
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                        {sez.codice}
                      </span>
                      {sez.nome}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {sez.conti?.map((c: any) => (
                        <div key={c.codice} className="p-2 rounded bg-white border text-xs flex items-center justify-between">
                          <span className="text-gray-700">{c.nome}</span>
                          <span className="font-mono text-[10px] text-gray-400 font-semibold">{c.codice}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. TAB: FLUSSI ADE & REVERSE CHARGE */}
        <TabsContent value="flussi-ade" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                Flussi Agenzia delle Entrate, Corrispettivi &amp; Reverse Charge
              </CardTitle>
              <CardDescription className="text-xs">
                Acquisizione automatica fatture elettroniche attive, passive e corrispettivi RT nello stesso database senza programmi esterni.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-900 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  Modulo Pronto per Integrazione Canale AdE / Hub Studio
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Tutti i documenti contabili del cliente ({aziendaNome}) confluiscono nello stesso database dello studio senza necessità di programmi o archivi esterni. Le fatture di acquisto con <strong>Reverse Charge</strong> o autofatture elettroniche (tipo TD16, TD17, TD18, TD19) vengono identificate automaticamente per l&apos;integrazione nei registri IVA e nella prima nota.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="border p-3 rounded-lg bg-gray-50">
                  <span className="font-semibold block text-gray-800">1. Fatture Emesse (Clienti)</span>
                  <span className="text-gray-500 mt-1 block">Scaricate in automatico e contabilizzate a ricavo (Merci / Servizi).</span>
                </div>
                <div className="border p-3 rounded-lg bg-gray-50">
                  <span className="font-semibold block text-gray-800">2. Fatture di Acquisto (Fornitori)</span>
                  <span className="text-gray-500 mt-1 block">Aggancio automatico ai conti del piano (es. Acquisti merci XY).</span>
                </div>
                <div className="border p-3 rounded-lg bg-gray-50">
                  <span className="font-semibold block text-gray-800">3. Corrispettivi Telematici RT</span>
                  <span className="text-gray-500 mt-1 block">Acquisizione giornaliera con scorporo IVA o ventilazione.</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. TAB: TABELLE IVA CGN & RACCORDO SDI (Tutte le 5 pagine) */}
        <TabsContent value="tabelle-cgn" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-indigo-600" />
                    Tavola di Raccordo Codifiche CGN Contabilità &amp; Natura SDI (DPR 633/1972)
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Guida operativa per la corretta associazione tra causali software CGN, tracciato XML Fattura Elettronica, quadri LIPE e Dichiarazione IVA annuale.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Cerca codice CGN, natura (es. N6.3) o norma..."
                    value={cgnRicerca}
                    onChange={(e) => setCgnRicerca(e.target.value)}
                    className="h-8 text-xs w-64 bg-white"
                  />
                </div>
              </div>

              {/* Filtro Ambito */}
              <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t">
                {[
                  { id: 'TUTTI', label: 'Tutti i Codici' },
                  { id: 'REVERSE_CHARGE', label: 'Reverse Charge (N6)' },
                  { id: 'NON_SOGGETTO', label: 'Non Soggetto (N2 / Forfettari)' },
                  { id: 'NON_IMPONIBILE', label: 'Non Imponibile (N3 / Intra)' },
                  { id: 'ESENTE', label: 'Esenti (N4)' },
                  { id: 'ESCLUSO', label: 'Escluso Art. 15 (N1)' },
                  { id: 'SPLIT_PAYMENT', label: 'Split Payment (PA)' },
                  { id: 'NO_IVA', label: 'Operazioni NO IVA' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCgnFiltroAmbito(f.id)}
                    className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${
                      cgnFiltroAmbito === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="border-t overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/75 text-xs">
                      <TableHead className="font-semibold w-28">Codice CGN</TableHead>
                      <TableHead className="font-semibold w-24">Natura SDI</TableHead>
                      <TableHead className="font-semibold w-24">Autofattura</TableHead>
                      <TableHead className="font-semibold w-40">Rif. Norma DPR 633</TableHead>
                      <TableHead className="font-semibold">Descrizione &amp; Ambito Fiscale</TableHead>
                      <TableHead className="font-semibold w-28 text-center">Causale PN</TableHead>
                      <TableHead className="font-semibold w-24 text-center">Azione</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {TABELLA_IVA_CGN
                      .filter((c) => {
                        if (cgnFiltroAmbito !== 'TUTTI' && c.ambito !== cgnFiltroAmbito) return false
                        if (cgnRicerca.trim()) {
                          const q = cgnRicerca.toLowerCase()
                          return (
                            c.codiceCgn.toLowerCase().includes(q) ||
                            (c.naturaSdi && c.naturaSdi.toLowerCase().includes(q)) ||
                            c.norma.toLowerCase().includes(q) ||
                            c.descrizione.toLowerCase().includes(q) ||
                            (c.tipoDocumentoAutofattura && c.tipoDocumentoAutofattura.toLowerCase().includes(q))
                          )
                        }
                        return true
                      })
                      .map((c) => (
                        <TableRow key={c.codiceCgn} className="hover:bg-indigo-50/30 text-xs">
                          <TableCell className="font-mono font-bold text-indigo-700">
                            {c.codiceCgn}
                          </TableCell>
                          <TableCell>
                            {c.naturaSdi ? (
                              <Badge variant="outline" className="font-mono bg-purple-50 text-purple-700 border-purple-200 text-[11px]">
                                {c.naturaSdi}
                              </Badge>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {c.tipoDocumentoAutofattura ? (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-300 font-mono text-[10px]">
                                {c.tipoDocumentoAutofattura}
                              </Badge>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </TableCell>
                          <TableCell className="font-medium text-gray-700">
                            {c.norma}
                          </TableCell>
                          <TableCell className="text-gray-600">
                            {c.descrizione}
                          </TableCell>
                          <TableCell className="text-center font-mono text-gray-600">
                            {c.causalePrimaNota || '—'}
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setFormPN((prev) => ({
                                  ...prev,
                                  descrizione: prev.descrizione || c.descrizione.split('(')[0].trim(),
                                  aliquotaIva: c.aliquotaPredefinita ? String(c.aliquotaPredefinita) : (c.naturaSdi ? '0' : '22'),
                                  reverseCharge: c.ambito === 'REVERSE_CHARGE',
                                  codiceIvaCgn: c.codiceCgn,
                                  naturaSdi: c.naturaSdi || '',
                                  note: `Cod. CGN: ${c.codiceCgn} | Natura SDI: ${c.naturaSdi || 'Ord'} | ${c.norma}`,
                                }))
                                setOpenModalNuova(true)
                              }}
                              className="text-[11px] h-7 px-2 text-indigo-700 hover:bg-indigo-100"
                            >
                              Usa in PN
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: MODIFICA & RINUMERAZIONE PROTOCOLLI DEL REGISTRO IVA
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openModalRinumera} onOpenChange={setOpenModalRinumera}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-900">
              <RotateCcw className="h-5 w-5 text-amber-600" />
              Modifica &amp; Rinumerazione Protocolli — Registro {rinumeraRegistro} ({filtroAnno})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Controllo automatico della sequenza progressiva dei protocolli (obbligatori per l&apos;ordinamento nella stampa dei registri IVA). Puoi rinumerare l&apos;intero registro per eliminare salti/duplicati oppure correggere un singolo protocollo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            {/* Selezione Registro, Anno e Numero di Partenza */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-amber-50/70 rounded-lg border border-amber-200">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-semibold text-amber-950">Registro IVA da Controllare / Rinumerare</Label>
                <Select value={rinumeraRegistro} onValueChange={setRinumeraRegistro}>
                  <SelectTrigger className="h-8 bg-white text-xs font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REGISTRI_IVA_STANDARD.map((r) => (
                      <SelectItem key={r.codice} value={r.codice}>
                        {r.codice} — {r.nome} ({datiContabili?.conteggiPerRegistro?.[r.codice] ?? 0})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-amber-950">Parti dal N.</Label>
                <Input
                  type="number"
                  min={1}
                  value={rinumeraPartenza}
                  onChange={(e) => setRinumeraPartenza(e.target.value)}
                  className="h-8 bg-white text-xs font-mono font-bold"
                />
              </div>
            </div>

            {/* Esito Controllo Automatico */}
            {datiContabili?.diagnosticaProtocolli && (
              <div
                className={`p-3 rounded-lg border space-y-1 ${
                  datiContabili.diagnosticaProtocolli.regolare
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <p className="font-bold flex items-center gap-1.5">
                  {datiContabili.diagnosticaProtocolli.regolare ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  )}
                  Controllo Automatico ({datiContabili.diagnosticaProtocolli.registroCodice}/{datiContabili.diagnosticaProtocolli.anno}):
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                  {datiContabili.diagnosticaProtocolli.messaggi.map((m: string, idx: number) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Correzione Rapida Singolo Protocollo */}
            {datiContabili?.primaNota && datiContabili.primaNota.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-700">Correzione Manuale Singoli Protocolli (opzionale)</span>
                  <span className="text-[10px] text-gray-400">Ordinati per protocollo crescente</span>
                </div>
                <div className="max-h-56 overflow-y-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50 text-[11px]">
                        <TableHead className="w-28">Protocollo</TableHead>
                        <TableHead className="w-24">Data Reg.</TableHead>
                        <TableHead>Descrizione</TableHead>
                        <TableHead className="w-24 text-right">Salva</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[...datiContabili.primaNota]
                        .filter((e: any) => (e.registroCodice || 'A1') === rinumeraRegistro)
                        .sort((a: any, b: any) => (a.protocollo ?? 999999) - (b.protocollo ?? 999999))
                        .map((entry: any) => (
                          <TableRow key={entry.id} className="text-[11px]">
                            <TableCell className="py-1.5">
                              <div className="flex items-center gap-1">
                                <span className="font-mono text-gray-400">{entry.registroCodice || 'A1'}/</span>
                                <Input
                                  type="number"
                                  min={1}
                                  value={protEdits[entry.id] ?? (entry.protocollo != null ? String(entry.protocollo) : '')}
                                  onChange={(e) => setProtEdits((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                                  className="h-7 w-16 text-xs font-mono font-bold px-1.5 bg-white"
                                />
                              </div>
                            </TableCell>
                            <TableCell className="py-1.5 whitespace-nowrap">{formatData(entry.dataRegistrazione)}</TableCell>
                            <TableCell className="py-1.5 max-w-[200px] truncate">{entry.descrizione}</TableCell>
                            <TableCell className="py-1.5 text-right">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={salvandoSingoloProt === entry.id}
                                onClick={() => handleModificaSingoloProtocollo(entry.id)}
                                className="h-7 px-2 text-[11px]"
                              >
                                {salvandoSingoloProt === entry.id ? '...' : 'Applica'}
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 justify-between">
            <Button variant="outline" size="sm" onClick={() => setOpenModalRinumera(false)}>
              Chiudi
            </Button>
            <Button
              onClick={handleRinumeraProtocolli}
              disabled={rinumerando}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              {rinumerando ? 'Rinumerazione in corso...' : `Rinumera Automaticamente ${rinumeraRegistro}/${filtroAnno} (da #${rinumeraPartenza || 1})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: NUOVA REGISTRAZIONE PRIMA NOTA & REGISTRI IVA
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openModalNuova} onOpenChange={setOpenModalNuova}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-blue-600" />
              Nuova Registrazione di Prima Nota &amp; IVA — {aziendaNome}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Assegnazione automatica del numero di protocollo progressivo sul registro selezionato.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm max-h-[74vh] overflow-y-auto pr-1">
            {/* Causale Contabile Studio (determina registro, protocollo, segno storno e scrittura gemella) */}
            <div className="p-3 bg-indigo-50/60 rounded-lg border border-indigo-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="pn-causaleCodice" className="text-xs font-bold text-indigo-950">
                  Causale Contabile IVA *
                </Label>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ['TUTTE', 'Tutte'],
                      ['ACQUISTI', 'Acquisti'],
                      ['VENDITE', 'Vendite'],
                      ['NOTE_CREDITO', 'Note Credito'],
                      ['CORRISPETTIVI', 'Corrisp.'],
                      ['SPECIALI_NO_IVA', 'Speciali/NO IVA'],
                      ['FINANZIARIE', 'Banche/Cassa'],
                      ['PERSONALE_PAGHE', 'Paghe/INPS'],
                      ['ASSESTAMENTO_CHIUSURA', 'Assest./Chius.'],
                    ] as Array<[CategoriaCausale | 'TUTTE', string]>
                  ).map(([cat, lbl]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFiltroCatCausale(cat)}
                      className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors ${
                        filtroCatCausale === cat
                          ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                          : 'bg-white text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <Select
                value={formPN.causaleCodice}
                onValueChange={(v) => applicaCausaleContabile(v)}
              >
                <SelectTrigger id="pn-causaleCodice" className="bg-white text-xs font-semibold">
                  <SelectValue placeholder="Seleziona causale contabile..." />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {CAUSALI_CONTABILI.filter(
                    (c) => filtroCatCausale === 'TUTTE' || c.categoria === filtroCatCausale
                  ).map((c) => (
                    <SelectItem key={c.codice} value={c.codice} className="text-xs">
                      <span className="font-mono font-bold text-indigo-800 mr-1.5">[{c.codice}]</span>
                      {c.descrizione}
                      <span className="ml-1.5 text-[10px] text-gray-500">→ {c.registroDefault}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {(() => {
                const cSel = trovaCausaleContabile(formPN.causaleCodice)
                if (!cSel) return null
                return (
                  <div className="text-[11px] space-y-1.5 pt-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] bg-white border-indigo-300 text-indigo-900">
                        Registro: {cSel.registroDefault}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] bg-white border-gray-300 text-gray-700">
                        Partita: {cSel.effettoPartita}
                      </Badge>
                      {cSel.segnoIva === -1 && (
                        <Badge className="text-[10px] bg-rose-600 text-white">
                          STORNO AUTOMATICO (−) — Inserire importi POSITIVI
                        </Badge>
                      )}
                      {cSel.registroGemello && (
                        <Badge className="text-[10px] bg-purple-600 text-white">
                          ⇄ DOPPIA REGISTRAZIONE AUTOMATICA ({cSel.registroDefault} + {cSel.registroGemello})
                        </Badge>
                      )}
                      {(cSel.meccanismo === 'REVERSE_CHARGE_SEMPL' || cSel.meccanismo === 'INTRA_UE_SEMPL') && (
                        <Badge className="text-[10px] bg-purple-100 text-purple-900 border border-purple-300">
                          Liquidazione IVA neutra automatica (Debito + Credito)
                        </Badge>
                      )}
                    </div>
                    <p className="text-indigo-950/90 leading-snug">{cSel.noteOperative}</p>
                    {cSel.registroGemello && (
                      <div className="p-2 rounded bg-purple-50 border border-purple-200 text-purple-950">
                        <strong>Automazione attiva:</strong> al salvataggio il gestionale registrerà sia la scrittura principale su{' '}
                        <span className="font-mono font-bold">{cSel.registroDefault}</span> sia la scrittura gemella di integrazione/storno su{' '}
                        <span className="font-mono font-bold">{cSel.registroGemello}</span> (conto transitorio{' '}
                        <span className="font-mono">{cSel.contoTransitorioCodice}</span> — {cSel.contoTransitorioNome}).
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>

            {/* Registro di Destinazione & Protocollo */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pn-registroCodice" className="text-xs font-semibold text-blue-900">
                  Registro IVA di Destinazione *
                </Label>
                <Select
                  value={formPN.registroCodice}
                  onValueChange={(v) => {
                    const reg = trovaRegistroIva(v)
                    const nextProt = datiContabili?.prossimiProtocolliPerRegistro?.[v] ?? 1
                    setFormPN({
                      ...formPN,
                      registroCodice: v,
                      tipoRegistro: reg.tipo,
                      protocollo: String(nextProt),
                    })
                  }}
                >
                  <SelectTrigger id="pn-registroCodice" className="bg-white text-xs font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REGISTRI_IVA_STANDARD.map((r) => (
                      <SelectItem key={r.codice} value={r.codice}>
                        {r.codice} — {r.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="pn-protocollo" className="text-xs font-semibold text-blue-900">
                    Protocollo N. *
                  </Label>
                  <span className="text-[10px] text-blue-700 font-semibold">
                    Auto: #{datiContabili?.prossimiProtocolliPerRegistro?.[formPN.registroCodice] ?? 1}
                  </span>
                </div>
                <Input
                  id="pn-protocollo"
                  type="number"
                  min={1}
                  required
                  placeholder={String(datiContabili?.prossimiProtocolliPerRegistro?.[formPN.registroCodice] ?? 1)}
                  value={formPN.protocollo}
                  onChange={(e) => setFormPN({ ...formPN, protocollo: e.target.value })}
                  className="bg-white text-xs font-mono font-bold"
                />
                <p className="text-[10px] text-blue-700/80">Obbligatorio per stampa progressiva registri IVA</p>
              </div>
            </div>

            {/* Date e Riferimento Documento */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pn-dataReg" className="text-xs font-semibold text-gray-700">
                  Data Registrazione *
                </Label>
                <Input
                  id="pn-dataReg"
                  type="date"
                  value={formPN.dataRegistrazione}
                  onChange={(e) => {
                    const dt = e.target.value
                    const an = dt ? new Date(dt).getFullYear().toString() : formPN.anno
                    setFormPN({ ...formPN, dataRegistrazione: dt, anno: an })
                  }}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pn-numDoc" className="text-xs font-semibold text-gray-700">
                  N. Documento / Fattura
                </Label>
                <Input
                  id="pn-numDoc"
                  placeholder="es. Fatt. 124"
                  value={formPN.numeroDocumento}
                  onChange={(e) => setFormPN({ ...formPN, numeroDocumento: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pn-dataDoc" className="text-xs font-semibold text-gray-700">
                  Data Documento
                </Label>
                <Input
                  id="pn-dataDoc"
                  type="date"
                  value={formPN.dataDocumento}
                  onChange={(e) => setFormPN({ ...formPN, dataDocumento: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            {/* Soggetto e Causale / Descrizione */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="pn-soggetto" className="text-xs font-semibold text-gray-700">
                  Fornitore / Cliente / Soggetto
                </Label>
                <Input
                  id="pn-soggetto"
                  placeholder="es. Fornitori Non IVA / Rossi Srl..."
                  value={formPN.anagraficaSoggetto}
                  onChange={(e) => setFormPN({ ...formPN, anagraficaSoggetto: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pn-desc" className="text-xs font-semibold text-gray-700">
                  Causale / Descrizione Operazione *
                </Label>
                <Input
                  id="pn-desc"
                  placeholder="es. Acquisto merci / Liquidazione stipendi (Causale 899)..."
                  value={formPN.descrizione}
                  onChange={(e) => setFormPN({ ...formPN, descrizione: e.target.value })}
                  className="text-xs font-medium"
                />
              </div>
            </div>

            {/* Codifica IVA e Raccordo SDI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2.5 bg-gray-50 rounded-lg border">
              <div className="space-y-1.5">
                <Label htmlFor="pn-cgn" className="text-xs font-semibold text-gray-700">
                  Codifica IVA / Prontuario Studio
                </Label>
                <Select
                  value={formPN.codiceIvaCgn}
                  onValueChange={(val) => {
                    const c = TABELLA_IVA_CGN.find(x => x.codiceCgn === val)
                    if (c) {
                      setFormPN(prev => ({
                        ...prev,
                        codiceIvaCgn: val,
                        naturaSdi: c.naturaSdi || '',
                        aliquotaIva: c.aliquotaPredefinita ? String(c.aliquotaPredefinita) : (c.naturaSdi ? '0' : '22'),
                        reverseCharge: c.ambito === 'REVERSE_CHARGE',
                        isScritturaNoIva: c.ambito === 'NO_IVA' || prev.isScritturaNoIva,
                        note: prev.note || `Cod. IVA: ${c.codiceCgn} | ${c.norma}`,
                      }))
                    }
                  }}
                >
                  <SelectTrigger id="pn-cgn" className="text-xs bg-white">
                    <SelectValue placeholder="Seleziona codifica IVA / Natura SDI..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NO_IVA">NO_IVA — Causale 899 (Paghe, INPS, INAIL)</SelectItem>
                    <SelectItem value="A1706A">A1706A — N6.3 Subappalto Edilizia (Rev. Charge TD16)</SelectItem>
                    <SelectItem value="A1706AT">A1706AT — N6.7 Pulizia/Impianti Edifici (Rev. Charge TD16)</SelectItem>
                    <SelectItem value="FORF">FORF — N2.2 Regime Forfettario (No IVA)</SelectItem>
                    <SelectItem value="A1503">A1503 — N1 Spese Anticipate Nome e Conto (Art. 15)</SelectItem>
                    <SelectItem value="D41">D41 — N3.2 Cessioni Intra UE (TD18)</SelectItem>
                    <SelectItem value="A07T">A07T — N2.1 Servizi Resi a Extra-UE (TD17)</SelectItem>
                    <SelectItem value="A1001">A1001 — N4 Servizi Finanziari / Esenti Art. 10</SelectItem>
                    <SelectItem value="A17T22">A17T22 — Split Payment Fatture PA (22%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pn-natura" className="text-xs font-semibold text-gray-700">
                  Natura SDI Agenzia delle Entrate
                </Label>
                <Input
                  id="pn-natura"
                  placeholder="es. N6.3 o N2.2"
                  value={formPN.naturaSdi}
                  onChange={(e) => setFormPN({ ...formPN, naturaSdi: e.target.value })}
                  className="text-xs bg-white font-mono"
                />
              </div>
            </div>

            {/* Sezione Dare / Avere */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2 bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                <Label className="font-semibold text-blue-900 text-xs">Sezione DARE (Costi / Uscite / Cassa)</Label>
                <div className="space-y-1.5">
                  <Input
                    placeholder="Conto Dare (es. Acquisti merci / Salari stipendi)"
                    value={formPN.contoDareNome}
                    onChange={(e) => setFormPN({ ...formPN, contoDareNome: e.target.value })}
                    className="text-xs bg-white"
                  />
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Importo Dare (€)"
                    value={formPN.importoDare}
                    onChange={(e) => setFormPN({ ...formPN, importoDare: e.target.value })}
                    className="text-xs bg-white font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-2 bg-emerald-50/50 p-3 rounded-lg border border-emerald-100">
                <Label className="font-semibold text-emerald-900 text-xs">Sezione AVERE (Ricavi / Entrate / Fornitori)</Label>
                <div className="space-y-1.5">
                  <Input
                    placeholder="Conto Avere (es. Debiti v/fornitori / Banca)"
                    value={formPN.contoAvereNome}
                    onChange={(e) => setFormPN({ ...formPN, contoAvereNome: e.target.value })}
                    className="text-xs bg-white"
                  />
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Importo Avere (€)"
                    value={formPN.importoAvere}
                    onChange={(e) => setFormPN({ ...formPN, importoAvere: e.target.value })}
                    className="text-xs bg-white font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Aliquota, Imposta e Spunte Speciali */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="pn-aliquota" className="text-xs">Aliquota IVA (%)</Label>
                <Input
                  id="pn-aliquota"
                  type="number"
                  placeholder="22"
                  value={formPN.aliquotaIva}
                  onChange={(e) => setFormPN({ ...formPN, aliquotaIva: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pn-iva" className="text-xs">Imposta IVA (€)</Label>
                <Input
                  id="pn-iva"
                  type="number"
                  step="0.01"
                  placeholder="es. 22.00"
                  value={formPN.impostaIva}
                  onChange={(e) => setFormPN({ ...formPN, impostaIva: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div className="flex flex-col justify-center space-y-1 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={formPN.reverseCharge}
                    onChange={(e) => setFormPN({ ...formPN, reverseCharge: e.target.checked })}
                    className="rounded text-blue-600 h-3.5 w-3.5"
                  />
                  <span>Reverse Charge (TD16)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={formPN.isScritturaNoIva}
                    onChange={(e) => {
                      const checked = e.target.checked
                      setFormPN((prev) => ({
                        ...prev,
                        isScritturaNoIva: checked,
                        ...(checked
                          ? {
                              aliquotaIva: '0',
                              impostaIva: '0',
                              codiceIvaCgn: prev.codiceIvaCgn || 'NO_IVA',
                              naturaSdi: prev.naturaSdi || 'Fuori campo',
                              anagraficaSoggetto: prev.anagraficaSoggetto || 'Fornitori Non IVA',
                            }
                          : {}),
                      }))
                    }}
                    className="rounded text-amber-600 h-3.5 w-3.5"
                  />
                  <span className="text-amber-800 font-medium">Scrittura NO IVA (Causale 899)</span>
                </label>
              </div>
            </div>

            {/* Assistente Rapido Scritture NO IVA (Regime Semplificato) */}
            {formPN.isScritturaNoIva && (
              <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 flex flex-wrap items-center gap-2 text-[11px] text-amber-950">
                <span className="font-semibold">Anagrafica Fittizia &amp; Codice IVA:</span>
                <button
                  type="button"
                  onClick={() => setFormPN((p) => ({ ...p, anagraficaSoggetto: 'Fornitori Non IVA', registroCodice: 'A1', tipoRegistro: 'ACQUISTI', codiceIvaCgn: 'NO_IVA', naturaSdi: 'Fuori campo', aliquotaIva: '0', impostaIva: '0' }))}
                  className="px-2 py-0.5 rounded bg-white border border-amber-300 hover:bg-amber-100 font-medium"
                >
                  Fornitori Non IVA (Reg. A1)
                </button>
                <button
                  type="button"
                  onClick={() => setFormPN((p) => ({ ...p, anagraficaSoggetto: 'Clienti Non IVA', registroCodice: 'V1', tipoRegistro: 'VENDITE', codiceIvaCgn: 'NO_IVA', naturaSdi: 'Fuori campo', aliquotaIva: '0', impostaIva: '0' }))}
                  className="px-2 py-0.5 rounded bg-white border border-amber-300 hover:bg-amber-100 font-medium"
                >
                  Clienti Non IVA (Reg. V1)
                </button>
                <button
                  type="button"
                  onClick={() => setFormPN((p) => ({ ...p, codiceIvaCgn: 'ESCL_IVA', naturaSdi: 'Fuori campo', aliquotaIva: '0', impostaIva: '0' }))}
                  className="px-2 py-0.5 rounded bg-white border border-amber-300 hover:bg-amber-100 font-medium"
                >
                  Codice: ESCL_IVA (Escludi IVA)
                </button>
              </div>
            )}

            {/* Riquadro Avviso Preventivo dell'Agente Mastro in Tempo Reale */}
            {inlineWarning && (
              <div
                className={`p-3 rounded-lg border flex items-start gap-2.5 text-xs ${
                  inlineWarning.tipo === 'ERRORE'
                    ? 'bg-red-50 border-red-300 text-red-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <div className="p-1.5 bg-white rounded-md border shadow-xs shrink-0">
                  <Bot className="h-4 w-4 text-indigo-700" />
                </div>
                <div className="space-y-0.5">
                  <span className="font-bold block flex items-center gap-1.5 text-xs">
                    <span>🤖 Avviso dell&apos;Agente Mastro:</span> {inlineWarning.titolo}
                  </span>
                  <p className="opacity-90 leading-relaxed text-[11px]">{inlineWarning.messaggio}</p>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpenModalNuova(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleSalvaPrimaNota}
              disabled={salvando}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              {salvando ? 'Salvataggio...' : 'Salva e Assegna Protocollo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: DIAGNOSTICA & AUDIT FISCALE/CONTABILE IA
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openModalAudit} onOpenChange={setOpenModalAudit}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-indigo-900 text-base">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              Diagnostica &amp; Audit Fiscale Intelligente — Studio Dott. Antonio Tuzio
            </DialogTitle>
            <DialogDescription className="text-xs">
              L&apos;Agente Mastro esamina la conformità delle registrazioni contabili, registri IVA, forfettari, reverse charge, squadrature e sequenzialità dei protocolli per {aziendaNome}.
            </DialogDescription>
          </DialogHeader>

          {auditCaricamento ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
              <p className="text-xs text-gray-500 font-medium">Scansione e verifica normativa delle registrazioni in corso...</p>
            </div>
          ) : auditDati ? (
            <div className="space-y-4 py-2">
              {/* Riepilogo dell'Audit */}
              <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                auditDati.totaleAnomalie === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                <div className="flex items-center gap-3">
                  {auditDati.totaleAnomalie === 0 ? (
                    <CheckCircle2 className="h-8 w-8 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="h-8 w-8 text-amber-600 flex-shrink-0" />
                  )}
                  <div>
                    <h4 className="font-bold text-sm">
                      {auditDati.totaleAnomalie === 0
                        ? '✅ Contabilità Perfettamente Conforme!'
                        : `Rilevate ${auditDati.totaleAnomalie} anomalie su ${auditDati.totaleControllate} registrazioni esaminate`}
                    </h4>
                    <p className="text-xs opacity-90 mt-0.5">
                      {auditDati.totaleAnomalie === 0
                        ? 'Nessuna squadratura, protocolli sequenziali e corretta applicazione delle regole IVA e forfettari.'
                        : `${auditDati.sintesi?.errori || 0} errori critici, ${auditDati.sintesi?.attenzioni || 0} avvertenze fiscali, ${auditDati.sintesi?.info || 0} note informative.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Badge variant="outline" className="bg-white">
                    {auditDati.totaleControllate} Movimenti
                  </Badge>
                  {auditDati.sintesi?.errori > 0 && (
                    <Badge className="bg-red-600 text-white">
                      {auditDati.sintesi.errori} Errori
                    </Badge>
                  )}
                </div>
              </div>

              {/* Elenco Anomalie Riscontrate */}
              {auditDati.anomalie && auditDati.anomalie.length > 0 ? (
                <div className="space-y-3">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Dettaglio Rilievi &amp; Suggerimenti di Correzione
                  </h5>

                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {auditDati.anomalie.map((ano: any) => (
                      <div
                        key={ano.id}
                        className={`p-3.5 rounded-lg border text-xs space-y-2 ${
                          ano.gravita === 'ERRORE'
                            ? 'bg-red-50/40 border-red-200'
                            : ano.gravita === 'ATTENZIONE'
                            ? 'bg-amber-50/40 border-amber-200'
                            : 'bg-blue-50/40 border-blue-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge
                              className={
                                ano.gravita === 'ERRORE'
                                  ? 'bg-red-600 text-white'
                                  : ano.gravita === 'ATTENZIONE'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-blue-600 text-white'
                              }
                            >
                              {ano.gravita}
                            </Badge>
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {ano.categoria}
                            </Badge>
                          </div>

                          {ano.entryData?.protocollo && (
                            <span className="text-[11px] font-mono font-medium text-gray-500">
                              Prot. #{ano.entryData.protocollo} ({ano.entryData.registroCodice || 'A1'})
                            </span>
                          )}
                        </div>

                        <div>
                          <p className="font-bold text-gray-900 text-xs">{ano.titolo}</p>
                          <p className="text-gray-600 mt-0.5 leading-relaxed">{ano.dettaglio}</p>
                        </div>

                        {ano.entryData && (
                          <div className="p-2 bg-white/80 rounded border text-[11px] text-gray-700 flex flex-wrap gap-x-4 gap-y-1">
                            <span><strong>Data:</strong> {formatData(ano.entryData.dataRegistrazione)}</span>
                            {ano.entryData.soggetto && <span><strong>Soggetto:</strong> {ano.entryData.soggetto}</span>}
                            <span><strong>Descrizione:</strong> {ano.entryData.descrizione}</span>
                            <span><strong>Dare:</strong> {formatEuro(ano.entryData.importoDare)}</span>
                            <span><strong>Avere:</strong> {formatEuro(ano.entryData.importoAvere)}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 border-t border-gray-200/60 text-[11px]">
                          <div className="text-gray-600">
                            <span className="font-semibold text-gray-800">📖 Normativa:</span> {ano.normativa}
                          </div>
                          <div className="text-indigo-900 font-medium">
                            <span className="font-semibold text-indigo-700">💡 Correzione:</span> {ano.suggerimento}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter className="flex flex-col sm:flex-row gap-2 justify-between items-center sm:items-center">
            {auditDati?.anomalie?.some((a: any) => a.categoria === 'PROTOCOLLO') && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOpenModalAudit(false)
                  setOpenModalRinumera(true)
                }}
                className="text-xs text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-300 mr-auto"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" /> Apri Rinumerazione Protocolli
              </Button>
            )}

            <Button
              variant="default"
              size="sm"
              onClick={() => setOpenModalAudit(false)}
              className="bg-gray-900 text-white text-xs px-4 ml-auto"
            >
              Chiudi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: RICLASSIFICAZIONE FISCALE AUTOMATICA (RG / LM / RE / RF + ISA)
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openModalRiclassifica} onOpenChange={setOpenModalRiclassifica}>
        <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg text-emerald-950">
              <Sparkles className="h-5 w-5 text-emerald-600" />
              Riclassificazione Fiscale Dichiarativi &amp; ISA — {aziendaNome} (Anno {filtroAnno})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Rielaborazione automatica dal Conto Economico Civilistico ai righi del Modello Redditi (Quadro RG / LM / RE / RF) e Prospetto ISA, con raccordo al Notebook IA dello Studio (istruzioni Agenzia delle Entrate).
            </DialogDescription>
          </DialogHeader>

          {caricandoRiclassifica ? (
            <div className="py-12 text-center text-sm text-gray-500">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" />
              Elaborazione Conto Economico, righi dichiarativi e ricerca istruzioni nel Notebook IA...
            </div>
          ) : datiRiclassifica?.riclassifica ? (
            <div className="space-y-4 text-xs">
              {/* Sintesi Conto Economico Civilistico */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Card className="border-l-4 border-l-emerald-500">
                  <CardContent className="p-3">
                    <p className="text-[11px] text-gray-500 uppercase font-semibold">Totale Ricavi / Compensi</p>
                    <p className="text-lg font-bold text-emerald-700">
                      {formatEuro(datiRiclassifica.riclassifica.contoEconomico.totaleRicavi)}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-l-4 border-l-amber-500">
                  <CardContent className="p-3">
                    <p className="text-[11px] text-gray-500 uppercase font-semibold">Totale Costi Contabili</p>
                    <p className="text-lg font-bold text-amber-700">
                      {formatEuro(datiRiclassifica.riclassifica.contoEconomico.totaleCosti)}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-l-4 border-l-blue-600">
                  <CardContent className="p-3">
                    <p className="text-[11px] text-gray-500 uppercase font-semibold">Risultato Civilistico</p>
                    <p className="text-lg font-bold text-blue-900">
                      {formatEuro(datiRiclassifica.riclassifica.contoEconomico.risultatoCivilistico)}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Tabella Quadro Dichiarativo Principale (RG / LM / RE / RF) */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-blue-50 px-3 py-2 border-b font-bold text-blue-950 flex items-center justify-between">
                  <span>{datiRiclassifica.riclassifica.titoloQuadroPrincipale}</span>
                  <Badge className="bg-blue-700 text-white text-[10px]">
                    Quadro {datiRiclassifica.riclassifica.quadroPrincipale}
                  </Badge>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 text-[11px]">
                      <TableHead className="w-24">Rigo</TableHead>
                      <TableHead>Descrizione &amp; Conti Sorgente</TableHead>
                      <TableHead className="text-right w-32">Importo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datiRiclassifica.riclassifica.righiDichiarativi.map((r: any) => (
                      <TableRow key={r.rigo} className={r.evidenzia ? 'bg-indigo-50/60 font-semibold' : ''}>
                        <TableCell className="font-mono font-bold text-blue-800">{r.rigo}</TableCell>
                        <TableCell>
                          <div className="text-gray-900">{r.descrizione}</div>
                          {r.contiCollegati?.length > 0 && (
                            <div className="text-[10px] text-gray-500 mt-0.5">
                              {r.contiCollegati.join(' • ')}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold">
                          {r.rigo === 'LM21' ? `${r.importo}%` : formatEuro(r.importo)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Tabella Prospetto Contabile ISA (Quadro F / Quadro G) */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-emerald-50 px-3 py-2 border-b font-bold text-emerald-950 flex items-center justify-between">
                  <span>{datiRiclassifica.riclassifica.titoloQuadroIsa}</span>
                  <Badge className="bg-emerald-700 text-white text-[10px]">
                    ISA {datiRiclassifica.riclassifica.quadroIsa}
                  </Badge>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 text-[11px]">
                      <TableHead className="w-24">Rigo ISA</TableHead>
                      <TableHead>Descrizione &amp; Conti Sorgente</TableHead>
                      <TableHead className="text-right w-32">Importo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datiRiclassifica.riclassifica.righiIsa.map((r: any) => (
                      <TableRow key={r.rigo} className={r.evidenzia ? 'bg-emerald-50/50 font-semibold' : ''}>
                        <TableCell className="font-mono font-bold text-emerald-800">{r.rigo}</TableCell>
                        <TableCell>
                          <div className="text-gray-900">{r.descrizione}</div>
                          {r.contiCollegati?.length > 0 && (
                            <div className="text-[10px] text-gray-500 mt-0.5">
                              {r.contiCollegati.join(' • ')}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold">
                          {r.rigo === 'ISA-ESCL' ? 'Escluso' : formatEuro(r.importo)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Avvisi di Verifica Fiscale */}
              {datiRiclassifica.riclassifica.avvisiFiscali?.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-amber-600" /> Punti di Verifica per il Commercialista
                  </div>
                  <ul className="list-disc pl-5 text-amber-950 space-y-1">
                    {datiRiclassifica.riclassifica.avvisiFiscali.map((av: string, idx: number) => (
                      <li key={idx}>{av}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Estratti dal Notebook IA dello Studio (Istruzioni AdE caricate) */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Bot className="h-4 w-4 text-indigo-600" /> Riferimenti dal Notebook IA dello Studio
                  </span>
                  <span className="text-[10px] font-normal text-slate-500">
                    {datiRiclassifica.totaleDocumentiNotebook || 0} documenti indicizzati in locale
                  </span>
                </div>
                {datiRiclassifica.riferimentiNotebook?.length > 0 ? (
                  <div className="space-y-1.5">
                    {datiRiclassifica.riferimentiNotebook.map((ref: any, idx: number) => (
                      <div key={idx} className="p-2 bg-white rounded border text-[11px]">
                        <span className="font-semibold text-indigo-900">{ref.titolo}</span>{' '}
                        <span className="text-gray-400">({ref.fonte})</span>:
                        <p className="text-gray-700 mt-0.5 italic">«...{ref.estratto}...»</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-600 text-[11px]">
                    Carica i PDF ufficiali delle <strong>Istruzioni Modello Redditi PF / ISA</strong> nella sezione <strong>Agenti IA → Documentazione Studio</strong>: il Notebook IA li incrocerà automaticamente qui per ogni riclassificazione.
                  </p>
                )}
              </div>
            </div>
          ) : null}

          <DialogFooter className="flex flex-wrap gap-2 justify-between items-center pt-2">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                onClick={stampaProspettoRiclassifica}
                disabled={!datiRiclassifica?.riclassifica}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
              >
                <Printer className="h-3.5 w-3.5 mr-1.5" /> Stampa Prospetto A4 (Quadro + ISA)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={esportaJsonRiclassifica}
                disabled={!datiRiclassifica?.riclassifica}
                className="text-xs"
              >
                <FileText className="h-3.5 w-3.5 mr-1.5" /> Esporta JSON Dichiarativo
              </Button>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setOpenModalRiclassifica(false)}
              className="bg-gray-900 text-white text-xs px-4"
            >
              Chiudi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
