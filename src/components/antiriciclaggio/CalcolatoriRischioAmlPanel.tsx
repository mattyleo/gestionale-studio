'use client'
// src/components/antiriciclaggio/CalcolatoriRischioAmlPanel.tsx
// Suite operativa Antiriciclaggio Studio Tuzio:
// 1) Calcolatore Valutazione Rischio Cliente (Art. 17 D.Lgs. 231/2007 — da Excel RT n. 2) con salvataggio sul cliente & stampa A4
// 2) Calcolatore Autovalutazione Rischio Studio (Artt. 15 e 16-ter — da Excel RT n. 1 / AV.0) con matrice cromatica & stampa A4
// 3) Generatore delle 4 Lettere di Incarico Studio Tuzio (Ordinaria, Semplificata, Forfetario, Paghe) pre-compilate (PDF A4 & Word .doc)

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  Calculator,
  Building2,
  FileText,
  Printer,
  Download,
  Save,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import {
  PRESTAZIONI_TABELLA_1,
  PRESTAZIONI_TABELLA_2,
  calcolaRischioClienteArt17,
  calcolaAutovalutazioneStudioArt15,
} from '@/lib/aml-risk-calculator'
import {
  METADATA_LETTERE,
  suggerisciTipoLettera,
  generaHtmlLetteraIncarico,
  type TipoLetteraIncarico,
} from '@/lib/lettere-incarico-studio'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  initialTab?: 'cliente' | 'studio' | 'lettere'
  aziende: any[]
  onSaved?: () => void
}

const FASCIA_COLORS: Record<string, string> = {
  'NON SIGNIFICATIVO': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  'POCO SIGNIFICATIVO': 'bg-lime-100 text-lime-900 border-lime-300',
  'ABBASTANZA SIGNIFICATIVO': 'bg-amber-100 text-amber-900 border-amber-300',
  'MOLTO SIGNIFICATIVO': 'bg-red-100 text-red-900 border-red-300',
}

const LIVELLO_OPTIONS = [
  { v: 1, l: '1 — Non significativo' },
  { v: 2, l: '2 — Poco significativo' },
  { v: 3, l: '3 — Abbastanza significativo' },
  { v: 4, l: '4 — Molto significativo' },
]

export function CalcolatoriRischioAmlPanel({
  open,
  onOpenChange,
  initialTab = 'cliente',
  aziende,
  onSaved,
}: Props) {
  const { toast } = useToast()
  const [tab, setTab] = React.useState<'cliente' | 'studio' | 'lettere'>(initialTab)
  const [emittente, setEmittente] = React.useState<any>(null)

  React.useEffect(() => {
    setTab(initialTab)
  }, [initialTab, open])

  React.useEffect(() => {
    if (!open) return
    fetch('/api/impostazioni')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setEmittente(d?.issuer || d || null))
      .catch(() => {})
  }, [open])

  // ── TAB 1: Scheda Valutazione Rischio Cliente (Art. 17 — Excel Dottore) ──
  const [clienteId, setClienteId] = React.useState<string>('')
  const [tabellaScelta, setTabellaScelta] = React.useState<'TAB1' | 'TAB2'>('TAB2')
  const [prestazioneCodice, setPrestazioneCodice] = React.useState<string>('T2_06')
  const [esoneroTabellaB, setEsoneroTabellaB] = React.useState<boolean>(true)
  const [isPep, setIsPep] = React.useState<boolean>(false)
  const [a1, setA1] = React.useState(1)
  const [a2, setA2] = React.useState(1)
  const [a3, setA3] = React.useState(1)
  const [a4, setA4] = React.useState(1)
  const [b1, setB1] = React.useState(1)
  const [b2, setB2] = React.useState(1)
  const [b3, setB3] = React.useState(1)
  const [b4, setB4] = React.useState(1)
  const [b5, setB5] = React.useState(1)
  const [b6, setB6] = React.useState(1)
  const [salvandoCliente, setSalvandoCliente] = React.useState(false)

  const clienteSelezionato = React.useMemo(
    () => aziende.find((a) => a.id === clienteId) || null,
    [aziende, clienteId]
  )

  const resCliente = React.useMemo(
    () =>
      calcolaRischioClienteArt17({
        tabella: tabellaScelta,
        prestazioneCodice,
        esoneroTabellaB,
        isPep,
        a1NaturaGiuridica: a1,
        a2AttivitaSvolta: a2,
        a3Comportamento: a3,
        a4AreaGeografica: a4,
        b1Tipologia: b1,
        b2Modalita: b2,
        b3Ammontare: b3,
        b4FrequenzaDurata: b4,
        b5Ragionevolezza: b5,
        b6AreaDestinazione: b6,
      }),
    [tabellaScelta, prestazioneCodice, esoneroTabellaB, isPep, a1, a2, a3, a4, b1, b2, b3, b4, b5, b6]
  )

  const onSelezionaClienteArt17 = (id: string) => {
    setClienteId(id)
    const az = aziende.find((a) => a.id === id)
    if (!az) return
    setIsPep(Boolean(az.antiriciclaggioPep))
    const isSoc =
      az.tipoSoggetto === 'PERSONA_GIURIDICA' ||
      /\b(SRL|S\.R\.L|SPA|S\.P\.A|SNC|SAS|COOP)\b/i.test(az.ragioneSociale || '')
    setA1(isSoc ? 2 : 1)
    if (az.settoreAttivita === 'CAF' || (!az.partitaIva && az.tipoSoggetto === 'PERSONA_FISICA')) {
      setTabellaScelta('TAB1')
      setPrestazioneCodice('T1_12')
    } else {
      setTabellaScelta('TAB2')
      setPrestazioneCodice('T2_06')
      setEsoneroTabellaB(true)
    }
  }

  const salvaValutazioneSuCliente = async () => {
    if (!clienteSelezionato) {
      toast({ title: 'Seleziona prima un cliente', variant: 'destructive' })
      return
    }
    setSalvandoCliente(true)
    try {
      const oggi = new Date()
      const scadenza = new Date(oggi)
      scadenza.setMonth(scadenza.getMonth() + resCliente.mesiControlloCostante)

      const res = await fetch(`/api/aziende/${clienteSelezionato.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          antiriciclaggioRischio: resCliente.classeRischioDb,
          antiriciclaggioPunteggio: resCliente.punteggio100,
          antiriciclaggioPep: isPep,
          antiriciclaggioPrestazione: resCliente.prestazioneDescrizione,
          antiriciclaggioDataVerifica: oggi.toISOString().split('T')[0],
          antiriciclaggioDataScadenza: scadenza.toISOString().split('T')[0],
          antiriciclaggioStato: 'REGOLARE',
          antiriciclaggioNote: `Scheda Art. 17 RT2: RI=${resCliente.rischioInerente} (30%), RS=${resCliente.rischioSpecifico} (70%${esoneroTabellaB ? ', Esonero Tab.B' : ''}) => RE=${resCliente.rischioEffettivo} (${resCliente.fascia}) — AVC ${resCliente.misuraAvc} (${resCliente.mesiControlloCostante} mesi).`,
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Errore salvataggio valutazione')
      }
      toast({
        title: '✅ Valutazione Art. 17 salvata sul fascicolo cliente',
        description: `${clienteSelezionato.ragioneSociale} — RE ${resCliente.rischioEffettivo.toFixed(2)} (${resCliente.misuraAvc}, controllo ogni ${resCliente.mesiControlloCostante} mesi).`,
      })
      onSaved?.()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoCliente(false)
    }
  }

  const stampaSchedaArt17 = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const oggi = new Date().toLocaleDateString('it-IT')
    const studioNome = emittente?.denominazione || 'Studio Dott. Antonio Tuzio'
    w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8" />
      <title>Scheda Valutazione Rischio Art. 17 — ${clienteSelezionato?.ragioneSociale || 'Cliente'}</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; color: #0f172a; margin: 20px; }
        h1 { font-size: 14px; color: #1e3a8a; border-bottom: 2px solid #1e3a8a; padding-bottom: 4px; margin-bottom: 8px; }
        h2 { font-size: 11px; background: #1e3a8a; color: #fff; padding: 4px 8px; margin: 10px 0 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
        th, td { border: 1px solid #94a3b8; padding: 4px 6px; }
        th { background: #f1f5f9; text-align: left; }
        .res { border: 2px solid #1e3a8a; padding: 8px 12px; background: #eff6ff; font-size: 12px; margin-top: 10px; }
      </style></head><body>
      <h1>SCHEDA VALUTAZIONE DEL RISCHIO DEL CLIENTE — ART. 17 D.LGS. 231/2007 (RT n. 2 CNDCEC)</h1>
      <div><strong>Studio:</strong> ${studioNome} &nbsp;|&nbsp; <strong>Data:</strong> ${oggi}</div>
      <div><strong>Cliente:</strong> ${clienteSelezionato?.ragioneSociale || '________________________'} &nbsp;|&nbsp; <strong>C.F./P.IVA:</strong> ${clienteSelezionato?.codiceFiscale || clienteSelezionato?.partitaIva || '________________'}</div>
      <div><strong>Prestazione:</strong> ${resCliente.prestazioneDescrizione} (${tabellaScelta === 'TAB1' ? 'Tabella 1' : 'Tabella 2'})</div>
      ${
        tabellaScelta === 'TAB1' && resCliente.regolaCondotta
          ? `<div class="res"><strong>RISCHIO INERENTE:</strong> 1,00 — NON SIGNIFICATIVO<br/><strong>REGOLA DI CONDOTTA N. ${resCliente.regolaCondotta.regolaCondottaNumero}:</strong> ${resCliente.regolaCondotta.regolaCondottaTesto}</div>`
          : `<h2>1.0 RISCHIO INERENTE (30%) &amp; 2.0 RISCHIO SPECIFICO (70%)</h2>
             <table>
               <tr><th>Componente</th><th>Dettaglio / Formula</th><th style="text-align:right">Valore</th></tr>
               <tr><td>Rischio Inerente (RI)</td><td>Grado Tabella 2 × 0,30</td><td style="text-align:right">${resCliente.rischioInerente.toFixed(2)} → <strong>${resCliente.riPonderato30.toFixed(2)}</strong></td></tr>
               <tr><td>Tabella A (A.1=${a1}, A.2=${a2}, A.3=${a3}, A.4=${a4})</td><td>Tot. A = ${resCliente.totaleA} / 16 (Media ${resCliente.mediaA.toFixed(2)})</td><td style="text-align:right">${resCliente.totaleA}</td></tr>
               <tr><td>Tabella B (Prestazione)</td><td>${esoneroTabellaB ? 'ESONERATA ai sensi RT n. 2 CNDCEC 16/01/2025 (RS = Tot. A : 4)' : `B.1=${b1}, B.2=${b2}, B.3=${b3}, B.4=${b4}, B.5=${b5}, B.6=${b6} (Tot. B = ${resCliente.totaleB})`}</td><td style="text-align:right">${esoneroTabellaB ? 'ESONERO' : resCliente.totaleB}</td></tr>
               <tr><td>Rischio Specifico (RS)</td><td>${esoneroTabellaB ? 'Tot. A : 4' : '(Tot. A + Tot. B) : 10'} × 0,70</td><td style="text-align:right">${resCliente.rischioSpecifico.toFixed(2)} → <strong>${resCliente.rsPonderato70.toFixed(2)}</strong></td></tr>
             </table>
             <div class="res">
               <strong>RISCHIO EFFETTIVO PONDERATO (RE = RI×30% + RS×70%):</strong> ${resCliente.rischioEffettivo.toFixed(2)} / 4,00 — <strong>${resCliente.fascia}</strong><br/>
               <strong>MISURA DI ADEGUATA VERIFICA APPLICABILE:</strong> ${resCliente.misuraAvc} (Controllo costante AV.7 ogni ${resCliente.mesiControlloCostante} mesi)${isPep ? ' — <strong>SOGGETTO PPE (RAFFORZATA OBBLIGATORIA)</strong>' : ''}
             </div>`
      }
      <p style="margin-top:26px;">Luogo e data: _________________________, lì ${oggi} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Firma del Professionista: ___________________________________</p>
      <script>window.print();</script></body></html>`)
    w.document.close()
  }

  // ── TAB 2: Autovalutazione Rischio Studio (Artt. 15 e 16-ter — Excel Dottore / AV.0) ──
  const [stClientela, setStClientela] = React.useState(2)
  const [stGeografia, setStGeografia] = React.useState(1)
  const [stCanali, setStCanali] = React.useState(1)
  const [stServizi, setStServizi] = React.useState(2)
  const [stFormazione, setStFormazione] = React.useState(1)
  const [stAvc, setStAvc] = React.useState(1)
  const [stConservazione, setStConservazione] = React.useState(1)
  const [stSosMef, setStSosMef] = React.useState(1)

  const resStudio = React.useMemo(
    () =>
      calcolaAutovalutazioneStudioArt15({
        tipologiaClientela: stClientela,
        areaGeografica: stGeografia,
        canaliDistributivi: stCanali,
        serviziOfferti: stServizi,
        formazione: stFormazione,
        adeguataVerifica: stAvc,
        conservazione: stConservazione,
        sosComunicazioneMef: stSosMef,
      }),
    [stClientela, stGeografia, stCanali, stServizi, stFormazione, stAvc, stConservazione, stSosMef]
  )

  const stampaSchedaArt15 = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const oggi = new Date().toLocaleDateString('it-IT')
    const studioNome = emittente?.denominazione || 'Studio Dott. Antonio Tuzio'
    w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8" />
      <title>Autovalutazione Rischio Studio Art. 15 — ${studioNome}</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; color: #0f172a; margin: 20px; }
        h1 { font-size: 14px; color: #1e3a8a; border-bottom: 2px solid #1e3a8a; padding-bottom: 4px; }
        h2 { font-size: 11px; background: #1e3a8a; color: #fff; padding: 4px 8px; margin: 10px 0 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
        th, td { border: 1px solid #94a3b8; padding: 4px 6px; }
        th { background: #f1f5f9; text-align: left; }
        .res { border: 2px solid #1e3a8a; padding: 10px 12px; background: #eff6ff; font-size: 12px; margin-top: 10px; }
      </style></head><body>
      <h1>AUTOVALUTAZIONE DEL RISCHIO STUDIO — ARTT. 15 E 16-TER D.LGS. 231/2007 (RT n. 1 CNDCEC — MOD. AV.0)</h1>
      <div><strong>Studio Professionale:</strong> ${studioNome} &nbsp;|&nbsp; <strong>Data Autovalutazione:</strong> ${oggi}</div>
      <h2>1.0 RILEVAZIONE LIVELLO DI RISCHIO INERENTE (PESO 40%)</h2>
      <table>
        <tr><th>Fattore di Rischio Inerente</th><th style="text-align:right">Livello (1–4)</th></tr>
        <tr><td>Tipologia clientela assistita</td><td style="text-align:right">${stClientela}</td></tr>
        <tr><td>Area geografica di operatività dello studio</td><td style="text-align:right">${stGeografia}</td></tr>
        <tr><td>Canali distributivi / modalità offerta servizi</td><td style="text-align:right">${stCanali}</td></tr>
        <tr><td>Servizi professionali offerti</td><td style="text-align:right">${stServizi}</td></tr>
        <tr><td><strong>Valutazione Media Rischio Inerente × 0,40</strong></td><td style="text-align:right"><strong>${resStudio.mediaRischioInerente.toFixed(2)} × 0,40 = ${resStudio.riPonderato40.toFixed(2)}</strong></td></tr>
      </table>
      <h2>2.0 RILEVAZIONE LIVELLO DI VULNERABILITÀ (PESO 60%)</h2>
      <table>
        <tr><th>Presidio Organizzativo di Studio</th><th style="text-align:right">Rilevanza (1–4)</th></tr>
        <tr><td>Formazione</td><td style="text-align:right">${stFormazione}</td></tr>
        <tr><td>Aspetti organizzativi connessi all'Adeguata Verifica</td><td style="text-align:right">${stAvc}</td></tr>
        <tr><td>Aspetti organizzativi connessi alla Conservazione</td><td style="text-align:right">${stConservazione}</td></tr>
        <tr><td>Aspetti organizzativi connessi a SOS e Comunicazioni MEF (uso contante)</td><td style="text-align:right">${stSosMef}</td></tr>
        <tr><td><strong>Valutazione Media Vulnerabilità × 0,60</strong></td><td style="text-align:right"><strong>${resStudio.mediaVulnerabilita.toFixed(2)} × 0,60 = ${resStudio.vulnPonderata60.toFixed(2)}</strong></td></tr>
      </table>
      <div class="res">
        <strong>3.0 LIVELLO DI RISCHIO RESIDUO PONDERATO (40% RI + 60% VULN):</strong> ${resStudio.rischioResiduo.toFixed(2)} / 4,00 — <strong>${resStudio.fascia}</strong><br/>
        <strong>Valutazione Presidi:</strong> ${resStudio.azionePresidi}
      </div>
      <p style="margin-top:26px;">Luogo e data: _________________________, lì ${oggi} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Firma del Titolare dello Studio: ___________________________________</p>
      <script>window.print();</script></body></html>`)
    w.document.close()
  }

  // ── TAB 3: Lettere di Incarico Studio Tuzio (4 Modelli Pre-compilati) ──
  const [letteraClienteId, setLetteraClienteId] = React.useState<string>('')
  const [tipoLettera, setTipoLettera] = React.useState<TipoLetteraIncarico>('SEMPLIFICATA')
  const [compensoCustom, setCompensoCustom] = React.useState<string>('')
  const [dataLettera, setDataLettera] = React.useState<string>(new Date().toISOString().split('T')[0])

  const clienteLettera = React.useMemo(
    () => aziende.find((a) => a.id === letteraClienteId) || null,
    [aziende, letteraClienteId]
  )

  const onSelezionaClienteLettera = (id: string) => {
    setLetteraClienteId(id)
    const az = aziende.find((a) => a.id === id)
    if (az) {
      const t = suggerisciTipoLettera(az)
      setTipoLettera(t)
      setCompensoCustom(METADATA_LETTERE[t].compensoDefault)
    }
  }

  const generaLettera = (modalita: 'STAMPA' | 'WORD') => {
    if (!clienteLettera) {
      toast({ title: 'Seleziona prima un cliente per pre-compilare la Lettera di Incarico', variant: 'destructive' })
      return
    }
    const html = generaHtmlLetteraIncarico({
      tipo: tipoLettera,
      azienda: clienteLettera,
      compensoPersonalizzato: compensoCustom,
      dataLettera,
      emittente,
    })

    if (modalita === 'STAMPA') {
      const w = window.open('', '_blank')
      if (!w) return
      w.document.write(html + '<script>window.print();</script>')
      w.document.close()
    } else {
      const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const safeName = (clienteLettera.ragioneSociale || 'Cliente').replace(/[^a-zA-Z0-9]+/g, '_')
      a.href = url
      a.download = `Lettera_Incarico_${tipoLettera}_${safeName}.doc`
      a.click()
      URL.revokeObjectURL(url)
      toast({ title: '✅ Lettera di Incarico scaricata in formato Word / LibreOffice (.doc)' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base text-indigo-950">
            <ShieldCheck className="h-5 w-5 text-indigo-700" />
            Calcolatori Rischio Antiriciclaggio (Art. 15 &amp; Art. 17) &amp; Lettere di Incarico Studio
          </DialogTitle>
          <DialogDescription className="text-xs">
            Modelli integrati dalle Schede Excel ufficiali CNDCEC (RT n. 1 e RT n. 2 del 16/01/2025) e dalle 4 Lettere di Incarico dello Studio pre-compilate con i dati cliente.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="cliente" className="text-xs flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5" /> Rischio Cliente (Art. 17)
            </TabsTrigger>
            <TabsTrigger value="studio" className="text-xs flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Autovalutazione Studio (Art. 15)
            </TabsTrigger>
            <TabsTrigger value="lettere" className="text-xs flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" /> 4 Lettere di Incarico
            </TabsTrigger>
          </TabsList>

          {/* ── TAB 1: RISCHIO CLIENTE ART. 17 ── */}
          <TabsContent value="cliente" className="space-y-4 mt-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Cliente da Valutare</Label>
                <Select value={clienteId} onValueChange={onSelezionaClienteArt17}>
                  <SelectTrigger className="h-8 text-xs bg-white">
                    <SelectValue placeholder="Seleziona cliente..." />
                  </SelectTrigger>
                  <SelectContent>
                    {aziende.map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">
                        {a.ragioneSociale} {a.codiceFiscale ? `(${a.codiceFiscale})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Tabella RT n. 2 CNDCEC</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={tabellaScelta === 'TAB2' ? 'default' : 'outline'}
                    className="h-8 flex-1 text-xs"
                    onClick={() => {
                      setTabellaScelta('TAB2')
                      setPrestazioneCodice('T2_06')
                      setEsoneroTabellaB(true)
                    }}
                  >
                    Tabella 2 (AVC — Gradi 2/3/4)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={tabellaScelta === 'TAB1' ? 'default' : 'outline'}
                    className="h-8 flex-1 text-xs"
                    onClick={() => {
                      setTabellaScelta('TAB1')
                      setPrestazioneCodice('T1_12')
                    }}
                  >
                    Tabella 1 (Regole Condotta — Grado 1)
                  </Button>
                </div>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-bold">Prestazione Professionale Richiesta</Label>
                {tabellaScelta === 'TAB1' ? (
                  <Select value={prestazioneCodice} onValueChange={setPrestazioneCodice}>
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRESTAZIONI_TABELLA_1.map((p) => (
                        <SelectItem key={p.codice} value={p.codice} className="text-xs">
                          [Regola {p.regolaCondottaNumero}] {p.descrizione}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Select
                    value={prestazioneCodice}
                    onValueChange={(v) => {
                      setPrestazioneCodice(v)
                      const found = PRESTAZIONI_TABELLA_2.find((x) => x.codice === v)
                      if (found) setEsoneroTabellaB(found.esoneroTabellaB)
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRESTAZIONI_TABELLA_2.map((p) => (
                        <SelectItem key={p.codice} value={p.codice} className="text-xs">
                          [RI = {p.livello}] {p.descrizione}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {tabellaScelta === 'TAB1' && resCliente.regolaCondotta ? (
              <div className="p-4 rounded-lg border-2 border-emerald-300 bg-emerald-50 space-y-1.5">
                <div className="font-bold text-emerald-950 text-sm">
                  Rischio Inerente = 1,00 (Non significativo) — Regola di Condotta n. {resCliente.regolaCondotta.regolaCondottaNumero}
                </div>
                <p className="text-xs text-emerald-900">{resCliente.regolaCondotta.regolaCondottaTesto}</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-blue-950">
                    <input
                      type="checkbox"
                      checked={esoneroTabellaB}
                      onChange={(e) => setEsoneroTabellaB(e.target.checked)}
                    />
                    Esonero compilazione Tabella B (RT 16/01/2025: contabilità, bilancio, revisione, forf. continuativo → RS = Tot. A : 4)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-red-800">
                    <input type="checkbox" checked={isPep} onChange={(e) => setIsPep(e.target.checked)} />
                    Cliente / TE è PPE (Rafforzata obbligatoria)
                  </label>
                </div>

                {/* Tabella A */}
                <div className="p-3 rounded-lg border space-y-2">
                  <div className="font-bold text-indigo-950 uppercase text-[11px]">
                    Tabella A — Aspetti connessi al Cliente (Tot. {resCliente.totaleA}/16 • Media {resCliente.mediaA.toFixed(2)})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      ['A.1 Natura giuridica', a1, setA1],
                      ['A.2 Prevalente attività svolta', a2, setA2],
                      ['A.3 Comportamento al conferimento', a3, setA3],
                      ['A.4 Area geografica residenza/sede', a4, setA4],
                    ].map(([lbl, val, setter]: any) => (
                      <div key={lbl} className="space-y-1">
                        <Label className="text-[11px]">{lbl}</Label>
                        <Select value={String(val)} onValueChange={(v) => setter(Number(v))}>
                          <SelectTrigger className="h-8 text-xs bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {LIVELLO_OPTIONS.map((o) => (
                              <SelectItem key={o.v} value={String(o.v)} className="text-xs">
                                {o.l}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tabella B (solo se non esonerata) */}
                {!esoneroTabellaB && (
                  <div className="p-3 rounded-lg border space-y-2 bg-amber-50/30">
                    <div className="font-bold text-amber-950 uppercase text-[11px]">
                      Tabella B — Aspetti connessi alla Prestazione (Tot. {resCliente.totaleB}/24 • Media {resCliente.mediaB.toFixed(2)})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {[
                        ['B.1 Tipologia prestazione', b1, setB1],
                        ['B.2 Modalità di svolgimento', b2, setB2],
                        ['B.3 Ammontare operazione', b3, setB3],
                        ['B.4 Frequenza / volume / durata', b4, setB4],
                        ['B.5 Ragionevolezza', b5, setB5],
                        ['B.6 Area geogr. destinazione', b6, setB6],
                      ].map(([lbl, val, setter]: any) => (
                        <div key={lbl} className="space-y-1">
                          <Label className="text-[11px]">{lbl}</Label>
                          <Select value={String(val)} onValueChange={(v) => setter(Number(v))}>
                            <SelectTrigger className="h-8 text-xs bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {LIVELLO_OPTIONS.map((o) => (
                                <SelectItem key={o.v} value={String(o.v)} className="text-xs">
                                  {o.l}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Risultato Ponderato RE */}
                <div className={`p-3.5 rounded-lg border-2 flex flex-wrap items-center justify-between gap-3 ${FASCIA_COLORS[resCliente.fascia]}`}>
                  <div className="space-y-0.5">
                    <div className="font-bold text-sm">
                      RISCHIO EFFETTIVO (RE): {resCliente.rischioEffettivo.toFixed(2)} / 4,00 — {resCliente.fascia}
                    </div>
                    <div className="text-[11px]">
                      RI ({resCliente.rischioInerente} × 30% = <strong>{resCliente.riPonderato30.toFixed(2)}</strong>) + RS ({resCliente.rischioSpecifico.toFixed(2)} × 70% = <strong>{resCliente.rsPonderato70.toFixed(2)}</strong>)
                    </div>
                    <div className="text-xs font-bold">
                      Misura AVC: {resCliente.misuraAvc} • Controllo Costante AV.7 ogni {resCliente.mesiControlloCostante} mesi
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-white font-mono text-sm font-bold px-3 py-1">
                    {resCliente.punteggio100} / 100
                  </Badge>
                </div>
              </>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" size="sm" onClick={stampaSchedaArt17} className="text-xs">
                <Printer className="h-4 w-4 mr-1.5" /> Stampa Scheda Art. 17 (A4)
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={salvaValutazioneSuCliente}
                disabled={salvandoCliente || !clienteSelezionato}
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <Save className="h-4 w-4 mr-1.5" /> {salvandoCliente ? 'Salvataggio...' : 'Salva Valutazione sul Cliente'}
              </Button>
            </div>
          </TabsContent>

          {/* ── TAB 2: AUTOVALUTAZIONE STUDIO ART. 15 / AV.0 ── */}
          <TabsContent value="studio" className="space-y-4 mt-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 rounded-lg border space-y-2.5 bg-slate-50/60">
                <div className="font-bold text-indigo-950 uppercase text-[11px]">
                  1.0 Rischio Inerente Studio (Peso 40%) — Media: {resStudio.mediaRischioInerente.toFixed(2)}
                </div>
                {[
                  ['Tipologia clientela assistita', stClientela, setStClientela],
                  ['Area geografica di operatività', stGeografia, setStGeografia],
                  ['Canali distributivi / modalità offerta', stCanali, setStCanali],
                  ['Servizi professionali offerti', stServizi, setStServizi],
                ].map(([lbl, val, setter]: any) => (
                  <div key={lbl} className="space-y-1">
                    <Label className="text-[11px]">{lbl}</Label>
                    <Select value={String(val)} onValueChange={(v) => setter(Number(v))}>
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LIVELLO_OPTIONS.map((o) => (
                          <SelectItem key={o.v} value={String(o.v)} className="text-xs">
                            {o.l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg border space-y-2.5 bg-slate-50/60">
                <div className="font-bold text-indigo-950 uppercase text-[11px]">
                  2.0 Livello di Vulnerabilità Studio (Peso 60%) — Media: {resStudio.mediaVulnerabilita.toFixed(2)}
                </div>
                {[
                  ['Formazione del personale/titolare', stFormazione, setStFormazione],
                  ['Presidi organizzativi Adeguata Verifica', stAvc, setStAvc],
                  ['Presidi organizzativi Conservazione', stConservazione, setStConservazione],
                  ['Presidi SOS e Comunicazioni MEF (contante)', stSosMef, setStSosMef],
                ].map(([lbl, val, setter]: any) => (
                  <div key={lbl} className="space-y-1">
                    <Label className="text-[11px]">{lbl}</Label>
                    <Select value={String(val)} onValueChange={(v) => setter(Number(v))}>
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1" className="text-xs">1 — Non significativa (presidi completi e strutturati)</SelectItem>
                        <SelectItem value="2" className="text-xs">2 — Poco significativa (presidi ordinari)</SelectItem>
                        <SelectItem value="3" className="text-xs">3 — Abbastanza significativa (presidi lacunosi)</SelectItem>
                        <SelectItem value="4" className="text-xs">4 — Molto significativa (presidi insufficienti)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-4 rounded-lg border-2 space-y-1 ${FASCIA_COLORS[resStudio.fascia]}`}>
              <div className="font-bold text-sm flex items-center gap-2">
                {resStudio.rischioResiduo >= 2.6 ? <AlertTriangle className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                3.0 RISCHIO RESIDUO STUDIO: {resStudio.rischioResiduo.toFixed(2)} / 4,00 — {resStudio.fascia}
              </div>
              <div className="text-[11px]">
                RI ({resStudio.mediaRischioInerente.toFixed(2)} × 40% = <strong>{resStudio.riPonderato40.toFixed(2)}</strong>) + Vulnerabilità ({resStudio.mediaVulnerabilita.toFixed(2)} × 60% = <strong>{resStudio.vulnPonderata60.toFixed(2)}</strong>)
              </div>
              <div className="text-xs font-medium">{resStudio.azionePresidi}</div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <Button type="button" size="sm" onClick={stampaSchedaArt15} className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                <Printer className="h-4 w-4 mr-1.5" /> Stampa Scheda Autovalutazione Studio (Art. 15 / AV.0)
              </Button>
            </div>
          </TabsContent>

          {/* ── TAB 3: 4 LETTERE DI INCARICO STUDIO TUZIO ── */}
          <TabsContent value="lettere" className="space-y-4 mt-3 text-xs">
            <div className="p-3.5 rounded-lg bg-indigo-50/60 border border-indigo-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Seleziona Cliente (pre-compila tutti i dati)</Label>
                  <Select value={letteraClienteId} onValueChange={onSelezionaClienteLettera}>
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="Seleziona cliente..." />
                    </SelectTrigger>
                    <SelectContent>
                      {aziende.map((a) => (
                        <SelectItem key={a.id} value={a.id} className="text-xs">
                          {a.ragioneSociale} {a.regimeContabile ? `[${a.regimeContabile}]` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Modello Lettera di Incarico Studio Tuzio</Label>
                  <Select
                    value={tipoLettera}
                    onValueChange={(v) => {
                      const t = v as TipoLetteraIncarico
                      setTipoLettera(t)
                      setCompensoCustom(METADATA_LETTERE[t].compensoDefault)
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white font-semibold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ORDINARIA" className="text-xs">1. Contabilità Ordinaria, Bilancio e Fiscale</SelectItem>
                      <SelectItem value="SEMPLIFICATA" className="text-xs">2. Contabilità Semplificata e Fiscale</SelectItem>
                      <SelectItem value="FORFETARIO" className="text-xs">3. Regime Forfetario (RF19)</SelectItem>
                      <SelectItem value="PAGHE_LAVORO" className="text-xs">4. Paghe, Amministrazione Personale &amp; Lavoro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1 sm:col-span-3">
                  <Label className="text-xs font-semibold">Compenso / Tariffario indicato in lettera (modificabile)</Label>
                  <Input
                    value={compensoCustom}
                    onChange={(e) => setCompensoCustom(e.target.value)}
                    placeholder={METADATA_LETTERE[tipoLettera].compensoDefault}
                    className="h-8 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Data Lettera</Label>
                  <Input
                    type="date"
                    value={dataLettera}
                    onChange={(e) => setDataLettera(e.target.value)}
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </div>

              {clienteLettera && (
                <div className="p-2.5 rounded bg-white border text-[11px] text-slate-700 space-y-0.5">
                  <div><strong>Dati pronti per la compilazione automatica:</strong> {clienteLettera.ragioneSociale}</div>
                  <div>
                    Sede: {[clienteLettera.indirizzo, clienteLettera.cap, clienteLettera.comune, clienteLettera.provincia].filter(Boolean).join(' ') || '—'} •
                    C.F./P.IVA: <span className="font-mono">{clienteLettera.codiceFiscale || clienteLettera.partitaIva || '—'}</span> •
                    IBAN F24: <span className="font-mono">{clienteLettera.ibanRiferimento || 'Non inserito'}</span>
                  </div>
                  <div className="text-emerald-700 font-semibold">
                    ✓ Include automaticamente Art. X Antiriciclaggio D.Lgs. 231/2007 + Art. Y Privacy GDPR (senza consenso) + Autorizzazione F24 Entratel
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" size="sm" onClick={() => generaLettera('WORD')} disabled={!clienteLettera} className="text-xs">
                <Download className="h-4 w-4 mr-1.5" /> Scarica Word / LibreOffice (.doc)
              </Button>
              <Button type="button" size="sm" onClick={() => generaLettera('STAMPA')} disabled={!clienteLettera} className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                <Printer className="h-4 w-4 mr-1.5" /> Stampa Lettera di Incarico (PDF A4)
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
