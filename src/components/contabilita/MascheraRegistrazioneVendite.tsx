// src/components/contabilita/MascheraRegistrazioneVendite.tsx
// Maschera Operativa Registrazione Operazioni IVA Vendite (Fatture Emesse, Note di Credito NCV1, Fatture con Ritenuta)
// Struttura in 3 sezioni: 1) Testata Documento, 2) Castelletto IVA multi-aliquota, 3) Prima Nota Partita Doppia + Quadratura

'use client'

import * as React from 'react'
import {
  Check,
  Plus,
  Trash2,
  RefreshCw,
  FileText,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { formatEuro, formatData } from '@/lib/utils'

type TipoOperazioneVendita = 'FATTURA' | 'NOTA_CREDITO' | 'FATTURA_RITENUTA'

interface RigoCastelletto {
  id: string
  codiceIva: string
  aliquota: number
  naturaSdi: string
  imponibile: string
  esigibilitaPerc: string
  splitPayment?: boolean
}

interface RigaContabile {
  id: string
  ruolo: 'CLIENTE' | 'CONTROPARTITA' | 'IVA' | 'RITENUTA' | 'ALTRO'
  contoCodice: string
  contoNome: string
  descrizione: string
  dare: string
  avere: string
}

const CODICI_IVA_VENDITE = [
  { codice: 'IVA22', label: '22 - Aliquota ordinaria 22%', aliquota: 22, naturaSdi: '' },
  { codice: 'IVA10', label: '10 - Aliquota ridotta 10%', aliquota: 10, naturaSdi: '' },
  { codice: 'IVA05', label: '5 - Aliquota ridotta 5%', aliquota: 5, naturaSdi: '' },
  { codice: 'IVA04', label: '4 - Aliquota minima 4%', aliquota: 4, naturaSdi: '' },
  { codice: 'FORF', label: 'FORF - Regime Forfettario 0% (N2.2)', aliquota: 0, naturaSdi: 'N2.2' },
  { codice: 'INTRA41', label: 'D41 - Cessione Intra-UE 0% (N3.2)', aliquota: 0, naturaSdi: 'N3.2' },
  { codice: 'EXP8', label: 'EXP8 - Esportazione Art. 8 0% (N3.1)', aliquota: 0, naturaSdi: 'N3.1' },
  { codice: 'ES10', label: 'ES10 - Esente Art. 10 0% (N4)', aliquota: 0, naturaSdi: 'N4' },
  { codice: 'RC_EDIL', label: 'RC - Reverse Charge Interno 0% (N6.3)', aliquota: 0, naturaSdi: 'N6.3' },
  { codice: 'SPLIT22', label: 'SPLIT22 - Split Payment PA 22% (Art. 17-ter)', aliquota: 22, naturaSdi: 'S', splitPayment: true },
]

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function MascheraRegistrazioneVendite({
  aziendaId,
  regimeContabile,
  prossimiProtocolli,
  pianoConti,
  ultimeVendite,
  onRegistrato,
}: {
  aziendaId: string
  regimeContabile?: string | null
  prossimiProtocolli?: Record<string, number>
  pianoConti?: any
  ultimeVendite: any[]
  onRegistrato: () => void
}) {
  const { toast } = useToast()
  const isForfettario = (regimeContabile || '').toUpperCase() === 'FORFETTARIO'
  const oggi = new Date().toISOString().split('T')[0]

  // Sezione 1 — Testata Documento
  const [tipoOp, setTipoOp] = React.useState<TipoOperazioneVendita>('FATTURA')
  const [dataReg, setDataReg] = React.useState(oggi)
  const [dataDoc, setDataDoc] = React.useState(oggi)
  const [registroCodice, setRegistroCodice] = React.useState('V1')
  const [numeroDoc, setNumeroDoc] = React.useState('')
  const [clienteNome, setClienteNome] = React.useState('')
  const [totaleDocumento, setTotaleDocumento] = React.useState('')
  const [aliquotaRitenuta, setAliquotaRitenuta] = React.useState('20')

  // Sezione 2 — Castelletto IVA
  const [righiIva, setRighiIva] = React.useState<RigoCastelletto[]>([
    {
      id: 'iva-1',
      codiceIva: isForfettario ? 'FORF' : 'IVA22',
      aliquota: isForfettario ? 0 : 22,
      naturaSdi: isForfettario ? 'N2.2' : '',
      imponibile: '',
      esigibilitaPerc: '100',
    },
  ])

  // Sezione 3 — Prima Nota Partita Doppia
  const [sincronizzaAuto, setSincronizzaAuto] = React.useState(true)
  const [righeContabili, setRigheContabili] = React.useState<RigaContabile[]>([])
  const [salvando, setSalvando] = React.useState(false)

  // Conti Ricavi dal Piano dei Conti reale dell'azienda
  const contiRicavi = React.useMemo(() => {
    const out: Array<{ codice: string; nome: string }> = []
    for (const sez of pianoConti?.sezioni || []) {
      for (const c of sez.conti || []) {
        if (
          c.sezione === 'Avere' ||
          (c.nome || '').toLowerCase().includes('ricav') ||
          (c.nome || '').toLowerCase().includes('vendit') ||
          (c.nome || '').toLowerCase().includes('compensi')
        ) {
          out.push({ codice: c.codice, nome: c.nome })
        }
      }
    }
    if (out.length === 0) {
      out.push(
        { codice: '40.01.001', nome: 'Ricavi vendite prodotti finiti / merci' },
        { codice: '40.01.002', nome: 'Ricavi prestazioni di servizi' },
        { codice: '40.09.001', nome: 'Resi, abbuoni e rettifiche su vendite' }
      )
    }
    return out
  }, [pianoConti])

  const [contoRicavoScelto, setContoRicavoScelto] = React.useState(contiRicavi[0]?.codice || '40.01.001')

  // Cambio Tipo Operazione -> aggiorna registro (V1 vs NCV1)
  const cambiaTipoOperazione = (nuovo: TipoOperazioneVendita) => {
    setTipoOp(nuovo)
    if (nuovo === 'NOTA_CREDITO') {
      setRegistroCodice('NCV1')
    } else if (registroCodice === 'NCV1') {
      setRegistroCodice('V1')
    }
  }

  // Calcoli Castelletto IVA
  const castelletto = React.useMemo(() => {
    let totImponibile = 0
    let totIva = 0
    let totIvaSplit = 0
    const dettagli = righiIva.map((r) => {
      const imp = parseFloat(r.imponibile) || 0
      const iva = round2((imp * r.aliquota) / 100)
      const totRigo = round2(imp + iva)
      totImponibile = round2(totImponibile + imp)
      totIva = round2(totIva + iva)
      if (r.splitPayment) totIvaSplit = round2(totIvaSplit + iva)
      return { ...r, impNum: imp, ivaNum: iva, totRigo }
    })
    const totaleCastelletto = round2(totImponibile + totIva)
    const ritenuta =
      tipoOp === 'FATTURA_RITENUTA'
        ? round2((totImponibile * (parseFloat(aliquotaRitenuta) || 0)) / 100)
        : 0
    return { dettagli, totImponibile, totIva, totIvaSplit, totaleCastelletto, ritenuta }
  }, [righiIva, tipoOp, aliquotaRitenuta])

  const totDocNum = parseFloat(totaleDocumento) || 0
  const diffCastelletto = round2(totDocNum - castelletto.totaleCastelletto)

  // Sincronizzazione automatica Sezione 3 (Prima Nota Partita Doppia)
  React.useEffect(() => {
    if (!sincronizzaAuto) return
    const isNC = tipoOp === 'NOTA_CREDITO'
    const totLordo = castelletto.totaleCastelletto
    const imp = castelletto.totImponibile
    const iva = castelletto.totIva
    const rit = castelletto.ritenuta
    const nettoCliente = round2(Math.max(0, totLordo - rit - castelletto.totIvaSplit))
    const ricObj = contiRicavi.find((c) => c.codice === contoRicavoScelto) || contiRicavi[0]

    const nuove: RigaContabile[] = [
      {
        id: 'pn-cli',
        ruolo: 'CLIENTE',
        contoCodice: '11.01.001',
        contoNome: clienteNome.trim() || 'Clienti Italia (inserire nominativo)',
        descrizione: isNC
          ? `Nota di credito emessa ${numeroDoc || ''}`.trim()
          : `Fattura di vendita emessa ${numeroDoc || ''}`.trim(),
        dare: !isNC && nettoCliente > 0 ? nettoCliente.toFixed(2) : '',
        avere: isNC && nettoCliente > 0 ? nettoCliente.toFixed(2) : '',
      },
      {
        id: 'pn-ric',
        ruolo: 'CONTROPARTITA',
        contoCodice: isNC ? '40.09.001' : ricObj.codice,
        contoNome: isNC ? 'Resi, abbuoni e rettifiche su vendite' : ricObj.nome,
        descrizione: isNC ? 'Storno ricavi da nota di credito' : 'Ricavi vendita / prestazione servizi',
        dare: isNC && imp > 0 ? imp.toFixed(2) : '',
        avere: !isNC && imp > 0 ? imp.toFixed(2) : '',
      },
    ]

    if (iva > 0) {
      nuove.push({
        id: 'pn-iva',
        ruolo: 'IVA',
        contoCodice: '22.05.001',
        contoNome: castelletto.totIvaSplit > 0 ? 'Erario c/IVA Split Payment (stornata PA)' : 'Erario c/IVA su vendite (IVA a debito)',
        descrizione: isNC ? 'Storno IVA su vendite (NCV1)' : 'IVA su vendite emessa',
        dare: isNC ? iva.toFixed(2) : '',
        avere: !isNC ? iva.toFixed(2) : '',
      })
      if (castelletto.totIvaSplit > 0) {
        nuove.push({
          id: 'pn-sp',
          ruolo: 'ALTRO',
          contoCodice: '22.05.009',
          contoNome: 'Storno IVA Split Payment art. 17-ter',
          descrizione: 'Neutralizzazione IVA versata direttamente dalla PA',
          dare: !isNC ? castelletto.totIvaSplit.toFixed(2) : '',
          avere: isNC ? castelletto.totIvaSplit.toFixed(2) : '',
        })
      }
    }

    if (rit > 0) {
      nuove.push({
        id: 'pn-rit',
        ruolo: 'RITENUTA',
        contoCodice: '11.05.001',
        contoNome: `Erario c/Ritenute subite (${aliquotaRitenuta}%)`,
        descrizione: 'Ritenuta d\'acconto subita su fattura emessa',
        dare: !isNC ? rit.toFixed(2) : '',
        avere: isNC ? rit.toFixed(2) : '',
      })
    }

    setRigheContabili(nuove)
  }, [sincronizzaAuto, tipoOp, castelletto, clienteNome, numeroDoc, contoRicavoScelto, contiRicavi, aliquotaRitenuta])

  const totDare = round2(righeContabili.reduce((s, r) => s + (parseFloat(r.dare) || 0), 0))
  const totAvere = round2(righeContabili.reduce((s, r) => s + (parseFloat(r.avere) || 0), 0))
  const sbilancio = round2(Math.abs(totDare - totAvere))
  const quadrato = totDare > 0 && sbilancio < 0.01

  const nextProtocollo = prossimiProtocolli?.[registroCodice] ?? 1

  const handleRegistra = async () => {
    if (!numeroDoc.trim()) {
      toast({ title: 'Inserisci il Numero Fattura / Documento', variant: 'destructive' })
      return
    }
    if (!quadrato) {
      toast({ title: 'La Prima Nota non è quadrata (Dare ≠ Avere)', variant: 'destructive' })
      return
    }
    if (dataReg < dataDoc) {
      toast({
        title: 'Data Registrazione anteriore alla Data Documento',
        description: 'Per conformità art. 23 DPR 633/72 la data registrazione deve essere >= data documento.',
        variant: 'destructive',
      })
      return
    }

    setSalvando(true)
    try {
      const causaleCodice =
        tipoOp === 'NOTA_CREDITO'
          ? 'NC-VEN'
          : tipoOp === 'FATTURA_RITENUTA'
          ? 'VEN-RIT'
          : registroCodice === 'V2'
          ? 'VEN-INTRA'
          : 'VEN-ORD'

      const rigoPrincipale = castelletto.dettagli[0]
      const ricObj = contiRicavi.find((c) => c.codice === contoRicavoScelto) || contiRicavi[0]
      const isNC = tipoOp === 'NOTA_CREDITO'

      const res = await fetch(`/api/aziende/${aziendaId}/contabilita`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataRegistrazione: dataReg,
          dataCompetenza: dataDoc,
          dataDocumento: dataDoc,
          numeroDocumento: numeroDoc.trim(),
          descrizione: isNC
            ? `Nota di Credito n. ${numeroDoc.trim()} — ${clienteNome.trim() || 'Cliente'}`
            : `Fattura vendita n. ${numeroDoc.trim()} — ${clienteNome.trim() || 'Cliente'}`,
          anagraficaSoggetto: clienteNome.trim() || 'Cliente',
          registroCodice,
          tipoRegistro: 'VENDITE',
          anno: new Date(dataReg).getFullYear(),
          causaleCodice,
          segnoIva: isNC ? -1 : 1,
          contoDareCodice: isNC ? '40.09.001' : '11.01.001',
          contoDareNome: isNC ? 'Resi e abbuoni su vendite' : clienteNome.trim() || 'Crediti verso Clienti',
          contoAvereCodice: isNC ? '11.01.001' : ricObj.codice,
          contoAvereNome: isNC ? clienteNome.trim() || 'Crediti verso Clienti' : ricObj.nome,
          importoDare: castelletto.totImponibile,
          importoAvere: castelletto.totImponibile,
          aliquotaIva: rigoPrincipale?.aliquota ?? 22,
          impostaIva: castelletto.totIva,
          naturaSdi: rigoPrincipale?.naturaSdi || null,
          splitPayment: castelletto.totIvaSplit > 0,
          note:
            castelletto.dettagli.length > 1
              ? `Castelletto multi-aliquota (${castelletto.dettagli.length} righe) | Totale doc. € ${castelletto.totaleCastelletto.toFixed(2)}`
              : castelletto.ritenuta > 0
              ? `Ritenuta d'acconto ${aliquotaRitenuta}%: € ${castelletto.ritenuta.toFixed(2)}`
              : null,
        }),
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json.error)

      toast({ title: '✅ Operazione Vendita contabilizzata', description: json.messaggio })
      setNumeroDoc('')
      setTotaleDocumento('')
      setRighiIva([
        {
          id: `iva-${Date.now()}`,
          codiceIva: isForfettario ? 'FORF' : 'IVA22',
          aliquota: isForfettario ? 0 : 22,
          naturaSdi: isForfettario ? 'N2.2' : '',
          imponibile: '',
          esigibilitaPerc: '100',
        },
      ])
      onRegistrato()
    } catch (e: any) {
      toast({ title: 'Errore registrazione vendita', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-5 bg-slate-50/60 p-4 rounded-xl border border-slate-200">
      {/* ═══ 1. TESTATA DOCUMENTO ═══ */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-6 w-6 rounded bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
            1
          </span>
          <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">Testata Documento</h3>
          <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
            •{' '}
            {tipoOp === 'NOTA_CREDITO'
              ? 'NOTA DI CREDITO EMESSA (STORNO NCV1)'
              : tipoOp === 'FATTURA_RITENUTA'
              ? 'FATTURA DI VENDITA CON RITENUTA'
              : 'FATTURA DI VENDITA ORDINARIA'}
          </Badge>
        </div>

        {/* Selettore Tipo Operazione (3 Card Radio) */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Tipo Operazione (Selezionare una tipologia documento)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(
              [
                {
                  key: 'FATTURA' as TipoOperazioneVendita,
                  title: 'Fattura',
                  desc: 'Documento attivo standard (Dare Cliente)',
                },
                {
                  key: 'NOTA_CREDITO' as TipoOperazioneVendita,
                  title: 'Nota di Credito',
                  desc: 'Storno vendita (Registro NCV1, inversione Dare/Avere)',
                },
                {
                  key: 'FATTURA_RITENUTA' as TipoOperazioneVendita,
                  title: 'Fattura con Ritenuta',
                  desc: 'Con calcolo ritenuta d\'acconto subita',
                },
              ] as const
            ).map((opt) => {
              const sel = tipoOp === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => cambiaTipoOperazione(opt.key)}
                  className={`p-3 rounded-lg border-2 text-left transition-all flex items-start gap-2.5 ${
                    sel
                      ? 'border-blue-600 bg-blue-50/60 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                      sel ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {sel && <Check className="h-3 w-3" />}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Campi Testata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Data di registrazione *</Label>
            <Input type="date" value={dataReg} onChange={(e) => setDataReg(e.target.value)} className="h-9 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Data del documento *</Label>
            <Input type="date" value={dataDoc} onChange={(e) => setDataDoc(e.target.value)} className="h-9 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Registro IVA *</Label>
            <Select value={registroCodice} onValueChange={setRegistroCodice}>
              <SelectTrigger className="h-9 text-xs font-semibold bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="V1">Registro IVA Vendite — Sez. V1 (Fatture Emesse)</SelectItem>
                <SelectItem value="V2">Registro Vendite Intra-UE — Sez. V2</SelectItem>
                <SelectItem value="NCV1">Registro Note di Credito Vendite — Sez. NCV1</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Numero fattura emessa *</Label>
            <Input
              placeholder="es. 124/2026"
              value={numeroDoc}
              onChange={(e) => setNumeroDoc(e.target.value)}
              className="h-9 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Protocollo IVA</Label>
            <div className="h-9 px-3 rounded-md border bg-slate-50 flex items-center justify-between">
              <span className="font-mono font-bold text-blue-700 text-sm">
                {registroCodice}/{nextProtocollo}
              </span>
              <Badge variant="outline" className="text-[10px] bg-white text-slate-600">
                AUTO
              </Badge>
            </div>
          </div>
        </div>

        {/* Cliente + Totale Documento */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center bg-white p-3.5 rounded-xl border border-slate-200">
          <div className="lg:col-span-6 space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Cliente / Cessionario (Anagrafica)</Label>
            <Input
              placeholder="es. Alfa Meccanica S.r.l. (P.IVA 02345670151)"
              value={clienteNome}
              onChange={(e) => setClienteNome(e.target.value)}
              className="h-9 text-xs"
            />
            <p className="text-[11px] text-slate-500">
              Inserisci il <strong>Totale Documento</strong> lordo in fattura: verrà verificato rispetto al castelletto IVA e riportato sul mastro Cliente.
            </p>
          </div>
          {tipoOp === 'FATTURA_RITENUTA' && (
            <div className="lg:col-span-2 space-y-1">
              <Label className="text-xs font-semibold text-amber-800">Ritenuta (%)</Label>
              <Input
                type="number"
                step="0.5"
                value={aliquotaRitenuta}
                onChange={(e) => setAliquotaRitenuta(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
          )}
          <div className={`${tipoOp === 'FATTURA_RITENUTA' ? 'lg:col-span-4' : 'lg:col-span-6'} flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2`}>
            <div className="flex-1 max-w-xs">
              <Label className="text-[11px] font-bold text-slate-700 uppercase">Totale Documento (€):</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0,00"
                value={totaleDocumento}
                onChange={(e) => setTotaleDocumento(e.target.value)}
                className="h-10 text-right font-mono text-base font-bold bg-slate-50"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTotaleDocumento(castelletto.totaleCastelletto.toFixed(2))}
              className="h-9 text-xs text-blue-700 border-blue-200 hover:bg-blue-50 sm:mt-5"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1" /> Allinea a Castelletto IVA
            </Button>
          </div>
        </div>
      </div>

      {/* ═══ 2. CORPO REGISTRAZIONE — CASTELLETTO IVA ═══ */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
              2
            </span>
            <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
              Corpo Registrazione — Castelletto IVA
            </h3>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              setRighiIva((prev) => [
                ...prev,
                {
                  id: `iva-${Date.now()}`,
                  codiceIva: isForfettario ? 'FORF' : 'IVA22',
                  aliquota: isForfettario ? 0 : 22,
                  naturaSdi: isForfettario ? 'N2.2' : '',
                  imponibile: '',
                  esigibilitaPerc: '100',
                },
              ])
            }
            className="h-8 text-xs bg-slate-900 hover:bg-slate-800 text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Aggiungi Rigo IVA
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="text-[11px] uppercase text-slate-500">
                <TableHead className="w-10">#</TableHead>
                <TableHead>Codice IVA / Natura Operazione</TableHead>
                <TableHead className="text-right w-40">Imponibile (€)</TableHead>
                <TableHead className="text-right w-32">Imposta IVA (€)</TableHead>
                <TableHead className="text-center w-28">% Esig.</TableHead>
                <TableHead className="text-right w-32">Totale Rigo (€)</TableHead>
                <TableHead className="w-12 text-center">Azioni</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {castelletto.dettagli.map((r, idx) => (
                <TableRow key={r.id} className="text-xs">
                  <TableCell className="font-mono text-slate-500">{idx + 1}</TableCell>
                  <TableCell>
                    <Select
                      value={r.codiceIva}
                      onValueChange={(cod) => {
                        const found = CODICI_IVA_VENDITE.find((x) => x.codice === cod)
                        if (!found) return
                        setRighiIva((prev) =>
                          prev.map((item) =>
                            item.id === r.id
                              ? {
                                  ...item,
                                  codiceIva: found.codice,
                                  aliquota: found.aliquota,
                                  naturaSdi: found.naturaSdi,
                                  splitPayment: Boolean((found as any).splitPayment),
                                }
                              : item
                          )
                        )
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CODICI_IVA_VENDITE.map((c) => (
                          <SelectItem key={c.codice} value={c.codice} className="text-xs">
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={r.imponibile}
                      onChange={(e) =>
                        setRighiIva((prev) =>
                          prev.map((item) => (item.id === r.id ? { ...item, imponibile: e.target.value } : item))
                        )
                      }
                      className="h-8 text-right font-mono text-xs bg-white"
                    />
                  </TableCell>
                  <TableCell className="text-right font-mono text-blue-700 font-semibold">
                    {r.ivaNum.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-slate-600">{r.esigibilitaPerc}%</TableCell>
                  <TableCell className="text-right font-mono font-bold text-slate-900">
                    {r.totRigo.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-center">
                    <button
                      type="button"
                      disabled={righiIva.length <= 1}
                      onClick={() => setRighiIva((prev) => prev.filter((item) => item.id !== r.id))}
                      className="text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-slate-50 font-bold text-xs">
                <TableCell colSpan={2}>RIEPILOGO CASTELLETTO IVA</TableCell>
                <TableCell className="text-right font-mono">{castelletto.totImponibile.toFixed(2)}</TableCell>
                <TableCell className="text-right font-mono text-blue-700">{castelletto.totIva.toFixed(2)}</TableCell>
                <TableCell className="text-center">—</TableCell>
                <TableCell className="text-right font-mono">{castelletto.totaleCastelletto.toFixed(2)}</TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>

          <div className="px-4 py-2 bg-slate-50/70 border-t flex items-center justify-between text-xs">
            <span className="text-slate-600">Controllo coerenza Castelletto IVA rispetto a Totale Documento Testata:</span>
            {totDocNum === 0 && castelletto.totaleCastelletto === 0 ? (
              <span className="font-mono text-slate-500">In attesa di inserimento importi...</span>
            ) : Math.abs(diffCastelletto) < 0.01 ? (
              <span className="font-semibold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Coerente (€ {castelletto.totaleCastelletto.toFixed(2)})
              </span>
            ) : (
              <span className="font-semibold text-amber-700 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" /> Scostamento di € {Math.abs(diffCastelletto).toFixed(2)} (clicca &quot;Allinea a Castelletto IVA&quot;)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ═══ 3. REGISTRAZIONE CONTABILE (PRIMA NOTA PARTITA DOPPIA) ═══ */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
              3
            </span>
            <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
              Registrazione Contabile (Prima Nota Partita Doppia)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border cursor-pointer">
              <input
                type="checkbox"
                checked={sincronizzaAuto}
                onChange={(e) => setSincronizzaAuto(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Sincronizza importi da Testata/IVA
            </label>
            <Select value={contoRicavoScelto} onValueChange={setContoRicavoScelto}>
              <SelectTrigger className="h-8 w-56 text-xs bg-white">
                <SelectValue placeholder="Conto Ricavi..." />
              </SelectTrigger>
              <SelectContent>
                {contiRicavi.map((c) => (
                  <SelectItem key={c.codice} value={c.codice} className="text-xs">
                    {c.codice} — {c.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSincronizzaAuto(false)
                setRigheContabili((prev) => [
                  ...prev,
                  {
                    id: `pn-${Date.now()}`,
                    ruolo: 'ALTRO',
                    contoCodice: '',
                    contoNome: '',
                    descrizione: '',
                    dare: '',
                    avere: '',
                  },
                ])
              }}
              className="h-8 text-xs bg-slate-900 hover:bg-slate-800 text-white"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Aggiungi riga contabile
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="text-[11px] uppercase text-slate-500">
                <TableHead className="w-28">Ruolo Rigo</TableHead>
                <TableHead>Conto Piano dei Conti / Anagrafica Cliente</TableHead>
                <TableHead>Descrizione Operazione</TableHead>
                <TableHead className="text-right w-32">Dare (€)</TableHead>
                <TableHead className="text-right w-32 bg-emerald-50/40">Avere (€)</TableHead>
                <TableHead className="w-12 text-center">Azioni</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {righeContabili.map((r) => {
                const badgeStyle =
                  r.ruolo === 'CLIENTE'
                    ? 'bg-blue-100 text-blue-800'
                    : r.ruolo === 'CONTROPARTITA'
                    ? 'bg-emerald-100 text-emerald-800'
                    : r.ruolo === 'IVA'
                    ? 'bg-purple-100 text-purple-800'
                    : r.ruolo === 'RITENUTA'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
                return (
                  <TableRow key={r.id} className="text-xs">
                    <TableCell>
                      <Badge className={`text-[10px] font-semibold ${badgeStyle}`}>
                        {r.ruolo === 'CLIENTE'
                          ? 'Cliente'
                          : r.ruolo === 'CONTROPARTITA'
                          ? 'Contropartita'
                          : r.ruolo === 'IVA'
                          ? 'IVA Vendite'
                          : r.ruolo === 'RITENUTA'
                          ? 'Ritenuta'
                          : 'Altro'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium text-slate-800">
                      <span className="font-mono text-slate-500 mr-1.5">{r.contoCodice}</span>
                      {r.contoNome}
                    </TableCell>
                    <TableCell>
                      <Input
                        value={r.descrizione}
                        onChange={(e) =>
                          setRigheContabili((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, descrizione: e.target.value } : x))
                          )
                        }
                        className="h-7 text-xs bg-white"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={r.dare}
                        onChange={(e) => {
                          setSincronizzaAuto(false)
                          setRigheContabili((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, dare: e.target.value } : x))
                          )
                        }}
                        className="h-7 text-right font-mono text-xs bg-white"
                      />
                    </TableCell>
                    <TableCell className="bg-emerald-50/30">
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={r.avere}
                        onChange={(e) => {
                          setSincronizzaAuto(false)
                          setRigheContabili((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, avere: e.target.value } : x))
                          )
                        }}
                        className="h-7 text-right font-mono text-xs bg-white"
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSincronizzaAuto(false)
                          setRigheContabili((prev) => prev.filter((x) => x.id !== r.id))
                        }}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* ═══ ULTIME REGISTRAZIONI CONTABILIZZATE (GIORNALE IVA VENDITE) ═══ */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase">
          <FileText className="h-4 w-4 text-slate-500" />
          Ultime Registrazioni Contabilizzate (Giornale IVA Vendite)
          <Badge variant="secondary" className="text-[10px]">
            {ultimeVendite.length} registrazioni
          </Badge>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="text-[11px] uppercase text-slate-500">
                <TableHead>Prot. IVA</TableHead>
                <TableHead>Data Reg.</TableHead>
                <TableHead>Tipo Doc.</TableHead>
                <TableHead>N. Doc.</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Imponibile</TableHead>
                <TableHead className="text-right">IVA</TableHead>
                <TableHead className="text-right">Totale Doc.</TableHead>
                <TableHead className="text-center">Stato</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ultimeVendite.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-6 text-xs text-slate-400">
                    Nessuna fattura di vendita ancora contabilizzata in quest&apos;esercizio.
                  </TableCell>
                </TableRow>
              ) : (
                ultimeVendite.slice(0, 8).map((v: any) => {
                  const imp = Number(v.importoAvere || v.importoDare || 0)
                  const iva = Number(v.impostaIva || 0)
                  const isNC = v.registroCodice === 'NCV1' || v.segnoIva === -1
                  return (
                    <TableRow key={v.id} className="text-xs">
                      <TableCell className="font-mono font-bold text-blue-700">
                        #{v.registroCodice}/{v.protocollo}
                      </TableCell>
                      <TableCell>{formatData(v.dataRegistrazione)}</TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] ${isNC ? 'bg-rose-100 text-rose-800' : 'bg-blue-50 text-blue-700'}`}>
                          {isNC ? 'Nota Credito' : 'Fattura'}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono">{v.numeroDocumento || '—'}</TableCell>
                      <TableCell className="font-medium text-slate-800">{v.anagraficaSoggetto || v.descrizione}</TableCell>
                      <TableCell className="text-right font-mono">{formatEuro(imp)}</TableCell>
                      <TableCell className="text-right font-mono">{formatEuro(iva)}</TableCell>
                      <TableCell className="text-right font-mono font-bold">{formatEuro(imp + iva)}</TableCell>
                      <TableCell className="text-center">
                        <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">
                          ✓ Contabilizzata
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* ═══ FOOTER QUADRATURA PARTITA DOPPIA ═══ */}
      <div className="bg-white p-3.5 rounded-xl border-2 border-slate-200 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Totale Dare</div>
            <div className="text-base font-mono font-bold text-slate-900">{formatEuro(totDare)}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Totale Avere</div>
            <div className="text-base font-mono font-bold text-emerald-700">{formatEuro(totAvere)}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Sbilancio</div>
            <div className={`text-base font-mono font-bold ${sbilancio > 0.01 ? 'text-red-600' : 'text-slate-700'}`}>
              {formatEuro(sbilancio)}
            </div>
          </div>
          <Badge
            className={`text-xs px-3 py-1 ${
              quadrato
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : sbilancio > 0.01
                ? 'bg-red-100 text-red-800 border border-red-300'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {quadrato
              ? '● PARTITA DOPPIA QUADRATA'
              : sbilancio > 0.01
              ? `● SBILANCIO DI ${formatEuro(sbilancio)}`
              : '● INSERIRE IMPORTI DOCUMENTO'}
          </Badge>
        </div>

        <Button
          type="button"
          onClick={handleRegistra}
          disabled={!quadrato || salvando}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 h-10 text-xs shadow-sm disabled:opacity-50"
        >
          <Check className="h-4 w-4 mr-1.5" />
          {salvando ? 'Contabilizzazione...' : 'Registra e Contabilizza'}
        </Button>
      </div>
    </div>
  )
}
