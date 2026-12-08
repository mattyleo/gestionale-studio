'use client'
// src/app/(dashboard)/fatture/[id]/page.tsx
// Dettaglio fattura con anteprima righe, emissione, download PDF/XML e registrazione pagamento

import * as React from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, FileText, Download, Send, CheckCircle2,
  AlertTriangle, Clock, CreditCard, Printer, Ban, Euro,
  Pencil, Hash, Calendar, Plus, Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatEuro, formatData, statoInvoiceLabel, statoInvoiceBadgeColor, cn } from '@/lib/utils'
import { CODICI_IVA, getDescrizioneNatura } from '@/lib/codici-iva'
import { useToast } from '@/hooks/use-toast'
import { InviaEmailModal } from '@/components/fatture/InviaEmailModal'

export default function FatturaDettaglioPage() {
  const router = useRouter()
  const routeParams = useParams()
  const fatturaId = routeParams?.id as string
  const { toast } = useToast()
  const [fattura, setFattura] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const [emettiDialog, setEmettiDialog] = React.useState(false)
  const [pagamentoDialog, setPagamentoDialog] = React.useState(false)
  const [annullaDialog, setAnnullaDialog] = React.useState(false)
  const [salvataggio, setSalvataggio] = React.useState(false)
  const [importoPagamento, setImportoPagamento] = React.useState('')
  const [dataPagamento, setDataPagamento] = React.useState(new Date().toISOString().split('T')[0])
  const [metodoPagamento, setMetodoPagamento] = React.useState('bonifico')
  const [riferimentoPagamento, setRiferimentoPagamento] = React.useState('')
  const [numeroPersonalizzato, setNumeroPersonalizzato] = React.useState('')
  const [dataEmissione, setDataEmissione] = React.useState(new Date().toISOString().split('T')[0])
  const [prossimoNumeroInfo, setProssimoNumeroInfo] = React.useState('')
  const [incassataAllEmissione, setIncassataAllEmissione] = React.useState(true)
  const [inviaEmailAllEmissione, setInviaEmailAllEmissione] = React.useState(true)
  const [metodoEmissione, setMetodoEmissione] = React.useState('bonifico')
  const [riferimentoEmissione, setRiferimentoEmissione] = React.useState('')
  const [scadenzaEmissione, setScadenzaEmissione] = React.useState('')
  const [senzaScadenzaEmissione, setSenzaScadenzaEmissione] = React.useState(false)

  // Modifica scadenza e condizioni pagamento
  const [scadenzaDialog, setScadenzaDialog] = React.useState(false)
  const [senzaScadenza, setSenzaScadenza] = React.useState(false)
  const [dataScadenzaEdit, setDataScadenzaEdit] = React.useState('')
  const [modalitaPagamentoEdit, setModalitaPagamentoEdit] = React.useState('MP05')
  const [terminiEdit, setTerminiEdit] = React.useState<number>(30)
  const [salvandoScadenza, setSalvandoScadenza] = React.useState(false)

  // Modifica numero fattura emessa
  const [modificaNumeroDialog, setModificaNumeroDialog] = React.useState(false)
  const [nuovoNumeroFattura, setNuovoNumeroFattura] = React.useState('')
  const [nuovaDataFattura, setNuovaDataFattura] = React.useState('')
  const [nuovaScadenzaFattura, setNuovaScadenzaFattura] = React.useState('')
  const [senzaScadenzaNumero, setSenzaScadenzaNumero] = React.useState(false)
  const [salvandoNumero, setSalvandoNumero] = React.useState(false)

  // Modifica ed aggiunta righe fattura (stile Aruba Foto 2)
  const [openModificaRiga, setOpenModificaRiga] = React.useState(false)
  const [openAggiungiRiga, setOpenAggiungiRiga] = React.useState(false)
  const [salvandoRiga, setSalvandoRiga] = React.useState(false)
  const [formRiga, setFormRiga] = React.useState<{
    id?: string
    descrizione: string
    quantita: string
    prezzoUnitario: string
    naturaIva: string
  }>({
    descrizione: '',
    quantita: '1',
    prezzoUnitario: '',
    naturaIva: 'N2.2',
  })

  const apriModificaRiga = (riga: any) => {
    const isBollo =
      riga.descrizione?.toLowerCase().includes('bolli') ||
      riga.descrizione?.toLowerCase().includes('bollo')
    const desc = isBollo ? 'addebito bolli' : riga.descrizione
    setFormRiga({
      id: riga.id,
      descrizione: desc,
      quantita: String(Number(riga.quantita || 1)),
      prezzoUnitario: String(Number(riga.prezzoUnitario || 0)),
      naturaIva: riga.naturaIva || 'N2.2',
    })
    setOpenModificaRiga(true)
  }

  const apriNuovaRiga = () => {
    setFormRiga({
      descrizione: '',
      quantita: '1',
      prezzoUnitario: '',
      naturaIva: 'N2.2',
    })
    setOpenAggiungiRiga(true)
  }

  const handleSalvaModificaRiga = async () => {
    if (!formRiga.descrizione.trim()) {
      toast({ title: 'Descrizione obbligatoria', variant: 'destructive' })
      return
    }
    const q = parseFloat(formRiga.quantita) || 1
    const p = parseFloat(formRiga.prezzoUnitario) || 0
    setSalvandoRiga(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}/righe`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: formRiga.id,
          descrizione: formRiga.descrizione.trim(),
          quantita: q,
          prezzoUnitario: p,
          naturaIva: formRiga.naturaIva,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Errore salvataggio riga')
      toast({ title: '✅ Riga aggiornata con successo' })
      setOpenModificaRiga(false)
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoRiga(false)
    }
  }

  const handleCreaNuovaRiga = async () => {
    if (!formRiga.descrizione.trim()) {
      toast({ title: 'Descrizione obbligatoria', variant: 'destructive' })
      return
    }
    const q = parseFloat(formRiga.quantita) || 1
    const p = parseFloat(formRiga.prezzoUnitario) || 0
    setSalvandoRiga(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}/righe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          descrizione: formRiga.descrizione.trim(),
          quantita: q,
          prezzoUnitario: p,
          naturaIva: formRiga.naturaIva,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Errore creazione riga')
      toast({ title: '✅ Nuova riga aggiunta alla bozza' })
      setOpenAggiungiRiga(false)
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoRiga(false)
    }
  }

  const handleEliminaRiga = async (riga: any) => {
    if (!confirm(`Sei sicuro di voler eliminare la riga "${riga.descrizione}"?`)) return
    try {
      const res = await fetch(`/api/fatture/${fatturaId}/righe?lineId=${riga.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Errore eliminazione riga')
      toast({ title: '✅ Riga eliminata' })
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    }
  }

  const caricaFattura = React.useCallback(async () => {
    if (!fatturaId) return
    try {
      const res = await fetch(`/api/fatture/${fatturaId}`)
      if (!res.ok) throw new Error('Fattura non trovata')
      const dati = await res.json()
      setFattura(dati)
    } catch (e) {
      toast({ title: 'Errore', description: 'Impossibile caricare la fattura', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [fatturaId, toast])

  React.useEffect(() => { caricaFattura() }, [caricaFattura])

  const apriDialogEmissione = async () => {
    try {
      const res = await fetch('/api/impostazioni/numerazione')
      const dati = await res.json()
      if (dati?.corrente) {
        setProssimoNumeroInfo(dati.corrente.prossimoNumeroCompleto)
        setNumeroPersonalizzato(String(dati.corrente.prossimoNumero))
      }
    } catch {
      // fallback
    }
    if (fattura?.dataScadenza) {
      setScadenzaEmissione(new Date(fattura.dataScadenza).toISOString().split('T')[0])
      setSenzaScadenzaEmissione(false)
    } else {
      setScadenzaEmissione('')
      setSenzaScadenzaEmissione(true)
    }
    setEmettiDialog(true)
  }

  const handleEmetti = async () => {
    setSalvataggio(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}/emetti`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          numeroPersonalizzato: numeroPersonalizzato ? parseInt(numeroPersonalizzato) : undefined,
          dataDocumento: dataEmissione,
          incassataContestualmente: incassataAllEmissione,
          inviaEmail: inviaEmailAllEmissione,
          metodoPagamento: metodoEmissione,
          riferimentoPagamento: riferimentoEmissione,
          senzaScadenza: senzaScadenzaEmissione,
          dataScadenza: senzaScadenzaEmissione ? null : (scadenzaEmissione || null),
        }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({
        title: incassataAllEmissione ? '✅ Fattura emessa e saldata!' : '✅ Fattura emessa',
        description: dati.messaggio,
        variant: 'default',
      })
      setEmettiDialog(false)
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    } finally {
      setSalvataggio(false)
    }
  }

  const apriDialogScadenza = () => {
    if (fattura?.dataScadenza) {
      setDataScadenzaEdit(new Date(fattura.dataScadenza).toISOString().split('T')[0])
      setSenzaScadenza(false)
    } else {
      setDataScadenzaEdit('')
      setSenzaScadenza(true)
    }
    setModalitaPagamentoEdit(fattura?.modalitaPagamento || 'MP05')
    setTerminiEdit(fattura?.terminiPagamento ?? 30)
    setScadenzaDialog(true)
  }

  const handleSalvaScadenza = async () => {
    setSalvandoScadenza(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataScadenza: senzaScadenza ? null : (dataScadenzaEdit || null),
          modalitaPagamento: modalitaPagamentoEdit,
          terminiPagamento: senzaScadenza ? 0 : terminiEdit,
        }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({
        title: senzaScadenza ? '✅ Impostato: Nessuna scadenza (A vista)' : '✅ Scadenza aggiornata!',
        description: senzaScadenza
          ? 'Il documento riporterà "A vista" e non avrà scadenza.'
          : `Nuova data di scadenza: ${formatData(dataScadenzaEdit)}`,
      })
      setScadenzaDialog(false)
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio scadenza', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoScadenza(false)
    }
  }

  const applicaPresetScadenza = (giorni: number) => {
    setSenzaScadenza(false)
    const base = fattura?.dataDocumento ? new Date(fattura.dataDocumento) : new Date()
    const target = new Date(base.getTime() + giorni * 24 * 60 * 60 * 1000)
    setDataScadenzaEdit(target.toISOString().split('T')[0])
    setTerminiEdit(giorni)
  }

  const applicaFineMeseScadenza = () => {
    setSenzaScadenza(false)
    const base = fattura?.dataDocumento ? new Date(fattura.dataDocumento) : new Date()
    const fineMese = new Date(base.getFullYear(), base.getMonth() + 1, 0)
    setDataScadenzaEdit(fineMese.toISOString().split('T')[0])
  }

  const apriDialogModificaNumero = () => {
    setNuovoNumeroFattura(fattura.numero ? String(fattura.numero) : '')
    setNuovaDataFattura(fattura.dataDocumento ? new Date(fattura.dataDocumento).toISOString().split('T')[0] : new Date().toISOString().split('T')[0])
    if (fattura.dataScadenza) {
      setNuovaScadenzaFattura(new Date(fattura.dataScadenza).toISOString().split('T')[0])
      setSenzaScadenzaNumero(false)
    } else {
      setNuovaScadenzaFattura('')
      setSenzaScadenzaNumero(true)
    }
    setModificaNumeroDialog(true)
  }

  const handleSalvaModificaNumero = async () => {
    const num = parseInt(nuovoNumeroFattura)
    if (isNaN(num) || num <= 0) {
      toast({ title: 'Numero non valido', description: 'Inserisci un numero intero positivo maggiore di zero', variant: 'destructive' })
      return
    }
    setSalvandoNumero(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}/numero`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          numero: num,
          sezionale: fattura.sezionale || 'FT',
          dataDocumento: nuovaDataFattura || undefined,
          dataScadenza: senzaScadenzaNumero ? null : (nuovaScadenzaFattura || null),
        }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: '✅ Numero fattura aggiornato', description: dati.messaggio })
      setModificaNumeroDialog(false)
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore modifica numero', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoNumero(false)
    }
  }

  const handleAnnulla = async () => {
    setSalvataggio(true)
    try {
      const url = isEmessa ? `/api/fatture/${fatturaId}?forza=true` : `/api/fatture/${fatturaId}`
      const res = await fetch(url, { method: 'DELETE' })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: isEmessa ? 'Fattura annullata' : 'Bozza annullata', description: dati.messaggio })
      setAnnullaDialog(false)
      router.push('/fatture/bozze')
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    } finally {
      setSalvataggio(false)
    }
  }

  const handleRiportaInBozza = async () => {
    if (!confirm('Vuoi riportare questa fattura in Bozza per correggere righe, bollo o importi? Potrai poi riemetterla con lo stesso numero.')) return
    setSalvataggio(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'riporta-in-bozza' }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: '✅ Fattura riportata in Bozza', description: dati.messaggio })
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    } finally {
      setSalvataggio(false)
    }
  }

  const handleToggleBollo = async () => {
    const attuale = Number(fattura?.bollo || 0) > 0
    setSalvataggio(true)
    try {
      const res = await fetch(`/api/fatture/${fatturaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle-bollo', applicaBollo: !attuale }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: !attuale ? '✅ Bollo € 2,00 applicato' : '✅ Bollo € 2,00 rimosso', description: dati.messaggio })
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore aggiornamento bollo', description: e.message, variant: 'destructive' })
    } finally {
      setSalvataggio(false)
    }
  }

  const handleRegistraPagamento = async () => {
    if (!importoPagamento || parseFloat(importoPagamento) <= 0) {
      toast({ title: 'Importo non valido', description: 'Inserisci un importo maggiore di zero', variant: 'destructive' })
      return
    }
    setSalvataggio(true)
    try {
      const res = await fetch('/api/pagamenti', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: fatturaId,
          importo: parseFloat(importoPagamento),
          dataValuta: dataPagamento,
          dataIncasso: dataPagamento,
          metodo: metodoPagamento,
          riferimento: riferimentoPagamento,
        }),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({
        title: dati.pagataCompletamente ? '✅ Fattura saldata' : '✅ Pagamento registrato',
        description: dati.messaggio,
        variant: 'default',
      })
      setPagamentoDialog(false)
      setImportoPagamento('')
      caricaFattura()
    } catch (e: any) {
      toast({ title: 'Errore', description: e.message, variant: 'destructive' })
    } finally {
      setSalvataggio(false)
    }
  }

  const scaricaPDF = () => {
    window.open(`/api/fatture/${fatturaId}/pdf`, '_blank')
  }

  const scaricaXML = () => {
    window.open(`/api/fatture/${fatturaId}/xml`, '_blank')
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (!fattura) {
    return (
      <div className="p-6">
        <p className="text-red-600">Fattura non trovata.</p>
        <Link href="/fatture/bozze" className="text-blue-600 underline text-sm mt-2 block">
          ← Torna alle bozze
        </Link>
      </div>
    )
  }

  const isBozza = ['BOZZA', 'DA_APPROVARE', 'PRONTA_EMISSIONE'].includes(fattura.stato)
  const isEmessa = fattura.stato === 'EMESSA'
  const residuo = fattura.residuo ?? 0

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Indietro
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              {fattura.numeroCompleto ?? `BOZZA — ${fattura.id.slice(0, 8)}`}
            </h1>
            <Badge className={statoInvoiceBadgeColor(fattura.stato)}>
              {statoInvoiceLabel(fattura.stato)}
            </Badge>
            {isEmessa && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                onClick={apriDialogModificaNumero}
                title="Modifica o rettifica il numero progressivo della fattura"
              >
                <Pencil className="h-3 w-3 mr-1" /> Modifica numero
              </Button>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            {fattura.company?.ragioneSociale} · {fattura.periodoDal ? `${formatData(fattura.periodoDal)} – ${formatData(fattura.periodoAl)}` : ''}
          </p>
        </div>

        {/* Azioni */}
        <div className="flex gap-2 flex-wrap justify-end">
          {isBozza && (
            <>
              <InviaEmailModal fatturaId={fatturaId} />
              <Button
                variant="outline"
                onClick={handleToggleBollo}
                disabled={salvataggio}
                className={Number(fattura?.bollo || 0) > 0 ? 'border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100' : 'border-gray-300 text-gray-700'}
                title="Limite legale bollo € 2,00: dovuto solo su importi senza IVA superiori a € 77,47"
              >
                {Number(fattura?.bollo || 0) > 0 ? 'Rimuovi Bollo € 2,00' : '+ Applica Bollo € 2,00'}
              </Button>
              <Button variant="outline" onClick={scaricaPDF} title="Scarica o stampa l'avviso di parcella da inviare al cliente per il pagamento">
                <Printer className="h-4 w-4 mr-2 text-blue-600" /> Stampa Avviso di Parcella
              </Button>
              <Button onClick={apriDialogEmissione} className="bg-green-600 hover:bg-green-700">
                <Send className="h-4 w-4 mr-2" /> Emetti fattura fiscale
              </Button>
              <Button variant="outline" onClick={() => setAnnullaDialog(true)} className="text-red-600 border-red-200 hover:bg-red-50">
                <Ban className="h-4 w-4 mr-2" /> Annulla bozza
              </Button>
            </>
          )}
          {isEmessa && (
            <>
              <InviaEmailModal fatturaId={fatturaId} />
              <Button variant="outline" onClick={scaricaPDF}>
                <Printer className="h-4 w-4 mr-2" /> PDF
              </Button>
              <Button variant="outline" onClick={scaricaXML} title="Scarica il file XML ufficiale da inviare allo SdI tramite Aruba o Agenzia delle Entrate">
                <FileText className="h-4 w-4 mr-2" /> XML Fattura Elettronica
              </Button>
              {Number(fattura.incassato || 0) === 0 && (
                <>
                  <Button
                    variant="outline"
                    onClick={handleToggleBollo}
                    disabled={salvataggio}
                    className="border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100"
                    title="Aggiungi o rimuovi rapidamente il bollo da € 2,00"
                  >
                    {Number(fattura?.bollo || 0) > 0 ? 'Togli Bollo € 2' : '+ Bollo € 2'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleRiportaInBozza}
                    disabled={salvataggio}
                    className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                    title="Riporta in Bozza per modificare righe, importi o bollo e riemettere"
                  >
                    <Pencil className="h-4 w-4 mr-1.5" /> Riporta in Bozza
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setAnnullaDialog(true)}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                    title="Annulla questa fattura e libera le attività per rifarla"
                  >
                    <Ban className="h-4 w-4 mr-1.5" /> Annulla Fattura
                  </Button>
                </>
              )}
              {residuo > 0 && (
                <Button onClick={() => setPagamentoDialog(true)} className="bg-blue-600 hover:bg-blue-700">
                  <CreditCard className="h-4 w-4 mr-2" /> Registra pagamento
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Banner bozza */}
      {isBozza && (
        <div className="flex items-center gap-3 p-4 rounded-lg border border-amber-200 bg-amber-50">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-800">
            <strong>Bozza — non emessa.</strong> Questa bozza è esclusa dal fatturato emesso e dagli insoluti.
            Verifica importi, dati anagrafici e trattamento fiscale prima di emettere.
          </p>
        </div>
      )}

      {/* Importi principali */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500">Imponibile</p>
            <p className="text-lg font-bold text-gray-900">{formatEuro(fattura.imponibile)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500">Totale documento</p>
            <p className="text-lg font-bold text-blue-600">{formatEuro(fattura.totaleDocumento)}</p>
          </CardContent>
        </Card>
        {isEmessa && (
          <>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500">Incassato</p>
                <p className="text-lg font-bold text-green-600">{formatEuro(fattura.incassato ?? 0)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500">Residuo</p>
                <p className={`text-lg font-bold ${residuo > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  {formatEuro(residuo)}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Condizioni di Pagamento & Scadenza */}
      <Card className="bg-slate-50/70 border-slate-200">
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs flex-1">
              <div>
                <span className="text-gray-500 block">Data Documento</span>
                <span className="font-semibold text-gray-900 text-sm">
                  {formatData(fattura.dataDocumento || fattura.createdAt)}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Scadenza Pagamento</span>
                {fattura.dataScadenza ? (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="font-bold text-sm text-gray-900">
                      {formatData(fattura.dataScadenza)}
                    </span>
                    {residuo > 0 && new Date(fattura.dataScadenza) < new Date() && (
                      <Badge variant="destructive" className="text-[10px] py-0 px-1.5">Scaduta</Badge>
                    )}
                  </div>
                ) : (
                  <Badge variant="outline" className="mt-0.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border-emerald-300">
                    A VISTA (Nessuna scadenza)
                  </Badge>
                )}
              </div>
              <div>
                <span className="text-gray-500 block">Modalità Pagamento</span>
                <span className="font-medium text-gray-800 text-sm">
                  {fattura.modalitaPagamento === 'MP05' ? 'Bonifico (MP05)' : (fattura.modalitaPagamento || 'Bonifico')}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Termini</span>
                <span className="font-medium text-gray-800 text-sm">
                  {fattura.dataScadenza ? `${fattura.terminiPagamento ?? 30} giorni` : 'Rimessa diretta a vista'}
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={apriDialogScadenza}
              className="text-blue-700 border-blue-200 hover:bg-blue-50 hover:text-blue-900 self-start sm:self-center font-medium"
            >
              <Calendar className="h-3.5 w-3.5 mr-1.5 text-blue-600" />
              Modifica Scadenza / Pagamento
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Sezione PRODOTTI E SERVIZI (Righe fattura) — layout conforme ad Aruba e Dott. Tuzio (Foto 2) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-bold text-gray-900 uppercase tracking-wide">
              Prodotti e Servizi
            </CardTitle>
            <CardDescription className="text-xs">
              Dettaglio delle prestazioni professionali, spese anticipate ed eventuali bolli
            </CardDescription>
          </div>
          {isBozza && (
            <Button
              size="sm"
              variant="outline"
              onClick={apriNuovaRiga}
              className="text-blue-700 border-blue-200 hover:bg-blue-50 text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5 mr-1 text-blue-600" />
              Aggiungi Riga
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-100">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 text-center font-bold text-gray-800 text-xs">NR</TableHead>
                  <TableHead className="font-bold text-gray-800 text-xs">DESCRIZIONE</TableHead>
                  <TableHead className="text-right w-28 font-bold text-gray-800 text-xs">QUANTITA&apos;</TableHead>
                  <TableHead className="text-right w-36 font-bold text-gray-800 text-xs">PREZZO (IVA INCLUSA)</TableHead>
                  <TableHead className="text-right w-36 font-bold text-gray-800 text-xs">IMPORTO (IVA INCLUSA)</TableHead>
                  <TableHead className="text-center w-16 font-bold text-gray-800 text-xs">IVA</TableHead>
                  <TableHead className="text-center w-24 font-bold text-gray-800 text-xs">NATURA IVA</TableHead>
                  {isBozza && <TableHead className="w-20 text-right font-bold text-gray-800 text-xs">AZIONI</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {fattura.lines?.map((riga: any, idx: number) => {
                  const isArt15 =
                    riga.naturaIva === 'N1' ||
                    riga.descrizione?.toLowerCase().includes('art. 15') ||
                    riga.descrizione?.toLowerCase().includes('art.15') ||
                    riga.descrizione?.toLowerCase().includes('spese vive')
                  const isBolli =
                    riga.descrizione?.toLowerCase().includes('bolli') ||
                    riga.descrizione?.toLowerCase().includes('bollo')
                  const descVisualizzata = isBolli ? 'addebito bolli' : riga.descrizione
                  const partiDesc = String(descVisualizzata || '').split('\n').filter(Boolean)
                  const primaRiga = partiDesc[0] || 'Prestazione'
                  const righeDettaglio = partiDesc.slice(1)
                  const nat = isArt15 ? 'N1' : (riga.naturaIva || 'N2.2')
                  const qtyStr = isBolli
                    ? '1,0'
                    : `${Number(riga.quantita || 1).toFixed(1).replace('.', ',')} NR`

                  return (
                    <TableRow key={riga.id} className={cn('hover:bg-slate-50/70', isArt15 && 'bg-amber-50/30')}>
                      <TableCell className="text-center text-xs font-medium text-gray-600">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900 text-sm">{primaRiga}</span>
                          {righeDettaglio.map((rd, rIdx) => (
                            <span key={rIdx} className="text-xs text-gray-600 font-mono mt-0.5">
                              {rd}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono text-gray-800">
                        {qtyStr}
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono text-gray-800">
                        {formatEuro(riga.prezzoUnitario)}
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono font-bold text-gray-900">
                        {formatEuro(riga.importo)}
                      </TableCell>
                      <TableCell className="text-center text-xs font-mono text-gray-700">
                        0 %
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={cn(
                          'inline-flex items-center justify-center font-mono font-bold text-xs px-2 py-0.5 rounded',
                          isArt15
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-slate-100 text-slate-800 border border-slate-300'
                        )}>
                          {nat}
                        </span>
                      </TableCell>
                      {isBozza && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                              onClick={() => apriModificaRiga(riga)}
                              title="Modifica descrizione, importo o natura"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {!isBolli && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => handleEliminaRiga(riga)}
                                title="Elimina riga dalla bozza"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* Riepilogo */}
          {(() => {
            const totArt15 = (fattura.lines || []).reduce((acc: number, l: any) => {
              const isArt15 =
                l.naturaIva === 'N1' ||
                l.descrizione?.toLowerCase().includes('art. 15') ||
                l.descrizione?.toLowerCase().includes('spese vive') ||
                l.descrizione?.toLowerCase().trim() === 'bolli' ||
                l.descrizione?.toLowerCase().includes('sanzione amministrativa non dovuta')
              return isArt15 ? acc + Number(l.importo || 0) : acc
            }, 0)
            const ricaviCompensi = (fattura.lines || [])
              .filter((l: any) => l.naturaIva !== 'N1' && l.descrizione?.toLowerCase().trim() !== 'bolli')
              .reduce((acc: number, l: any) => acc + Number(l.importo || 0), 0) || Number(fattura.imponibile || 0)

            const isSoloArt15 = (fattura.lines || []).length > 0 && (fattura.lines || []).every((l: any) =>
              l.naturaIva === 'N1' ||
              l.descrizione?.toLowerCase().includes('art. 15') ||
              l.descrizione?.toLowerCase().includes('art.15') ||
              l.descrizione?.toLowerCase().includes('spese vive')
            )

            return (
              <div className="mt-4 border-t pt-4 space-y-1.5 ml-auto max-w-xs text-sm">
                {isSoloArt15 && (
                  <div className="text-xs text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 font-medium mb-2">
                    Fattura Spese Art. 15 — Esente Bollo (ex art. 5 Tab. B DPR 642/72)
                  </div>
                )}
                {Number(fattura.imponibile) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Imponibile prestazioni</span>
                    <span>{formatEuro(fattura.imponibile)}</span>
                  </div>
                )}
                {totArt15 > 0 && (
                  <div className="flex justify-between text-xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <span>Spese anticipate Art. 15:</span>
                    <span className="font-mono font-bold">{formatEuro(totArt15)}</span>
                  </div>
                )}
                {!isSoloArt15 && totArt15 > 0 && (
                  <div className="flex justify-between text-xs text-indigo-900 bg-indigo-50/70 px-2 py-0.5 rounded border border-indigo-200">
                    <span>Ricavi compensi netti:</span>
                    <span className="font-mono font-bold">{formatEuro(ricaviCompensi)}</span>
                  </div>
                )}
                {Number(fattura.totaleCassa) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Cassa CNPADC 4%</span>
                    <span>{formatEuro(fattura.totaleCassa)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">IVA (0% - {isSoloArt15 ? 'N1' : 'N2.2'})</span>
                  <span className="text-gray-400">0,00 €</span>
                </div>
                {Number(fattura.bollo) > 0 && (
                  <div className="flex justify-between text-xs text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    <span>Bolli (2€ - Natura N2):</span>
                    <span className="font-mono font-bold">{formatEuro(fattura.bollo)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-base">
                  <span>Totale documento</span>
                  <span className="text-blue-600">{formatEuro(fattura.totaleDocumento)}</span>
                </div>
              </div>
            )
          })()}
        </CardContent>
      </Card>

      {/* Pagamenti */}
      {isEmessa && fattura.payments?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Storico pagamenti</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Metodo</TableHead>
                  <TableHead>Riferimento</TableHead>
                  <TableHead className="text-right">Importo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fattura.payments.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatData(p.dataIncasso)}</TableCell>
                    <TableCell className="capitalize">{p.metodo}</TableCell>
                    <TableCell className="text-gray-500">{p.riferimento || '—'}</TableCell>
                    <TableCell className="text-right font-medium text-green-600">{formatEuro(p.importo)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Dialog Emissione */}
      <Dialog open={emettiDialog} onOpenChange={setEmettiDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Conferma emissione fattura</DialogTitle>
            <DialogDescription>
              Operazione irreversibile. Verifica i dati prima di procedere.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm py-2">
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Cliente</span>
              <span className="font-medium text-right truncate max-w-[280px]">{fattura.company?.ragioneSociale}</span>
            </div>

            {/* Configurazione numero e data fattura */}
            <div className="bg-blue-50/80 p-3.5 rounded-lg border border-blue-200 space-y-2.5">
              <div className="flex items-center gap-1.5 text-blue-900 font-semibold text-xs">
                <Hash className="h-4 w-4 text-blue-600" />
                Numero Fattura & Data Emissione
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label htmlFor="numFattura" className="text-xs font-semibold text-gray-700">
                    N° Fattura *
                  </Label>
                  <div className="flex items-center mt-1">
                    <span className="inline-flex items-center px-2.5 h-8 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-xs font-mono font-bold">
                      FT
                    </span>
                    <Input
                      id="numFattura"
                      type="number"
                      min="1"
                      className="h-8 rounded-l-none text-sm bg-white font-mono font-bold text-blue-900"
                      placeholder="Auto"
                      value={numeroPersonalizzato}
                      onChange={(e) => setNumeroPersonalizzato(e.target.value)}
                    />
                  </div>
                  {prossimoNumeroInfo && (
                    <span className="text-[10px] text-gray-500 block mt-0.5">Proposto: {prossimoNumeroInfo}</span>
                  )}
                </div>
                <div>
                  <Label htmlFor="dataDoc" className="text-xs font-semibold text-gray-700">
                    Data Emissione *
                  </Label>
                  <Input
                    id="dataDoc"
                    type="date"
                    className="h-8 text-sm bg-white mt-1"
                    value={dataEmissione}
                    onChange={(e) => setDataEmissione(e.target.value)}
                  />
                  <span className="text-[10px] text-gray-500 block mt-0.5">Anno: {dataEmissione ? new Date(dataEmissione).getFullYear() : new Date().getFullYear()}</span>
                </div>
              </div>
              <div className="px-2.5 py-1.5 bg-white rounded border border-blue-100 text-xs flex items-center justify-between">
                <span className="text-gray-500">Documento finale che verrà generato:</span>
                <span className="font-mono font-bold text-blue-700">
                  FT {numeroPersonalizzato || '—'} / {dataEmissione ? new Date(dataEmissione).getFullYear() : new Date().getFullYear()}
                </span>
              </div>

              {/* Scadenza Pagamento all'Emissione */}
              <div className="pt-2 border-t border-blue-200">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-gray-700">
                    Scadenza del Pagamento
                  </Label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-blue-800 font-medium">
                    <input
                      type="checkbox"
                      checked={senzaScadenzaEmissione}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setSenzaScadenzaEmissione(checked)
                        if (checked) setScadenzaEmissione('')
                        else {
                          const base = dataEmissione ? new Date(dataEmissione) : new Date()
                          setScadenzaEmissione(new Date(base.getTime() + 30 * 86400000).toISOString().split('T')[0])
                        }
                      }}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    A vista (nessuna scadenza)
                  </label>
                </div>

                {!senzaScadenzaEmissione && (
                  <Input
                    type="date"
                    className="h-8 text-xs bg-white mt-1.5"
                    value={scadenzaEmissione}
                    onChange={(e) => setScadenzaEmissione(e.target.value)}
                  />
                )}
                <span className="text-[10px] text-gray-500 block mt-0.5">
                  {senzaScadenzaEmissione
                    ? 'Il documento riporterà "A vista" come scadenza.'
                    : `Scadenza documento: ${scadenzaEmissione ? formatData(scadenzaEmissione) : '30 giorni'}`}
                </span>
              </div>
            </div>

            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Imponibile prestazioni</span>
              <span>{formatEuro(fattura.imponibile)}</span>
            </div>
            {Number(fattura.totaleCassa) > 0 && (
              <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">Cassa CNPADC 4%</span>
                <span>{formatEuro(fattura.totaleCassa)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base">
              <span>Totale documento</span>
              <span className="text-blue-600">{formatEuro(fattura.totaleDocumento)}</span>
            </div>

            {/* Opzione incasso contestuale */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incassataAllEmissione}
                  onChange={(e) => setIncassataAllEmissione(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <div>
                  <span className="text-xs font-bold text-green-950 block">
                    Registra contestualmente come già incassata (saldo totale di {formatEuro(fattura.totaleDocumento)})
                  </span>
                  <span className="text-[11px] text-green-800">
                    Spunta questa opzione se il cliente ha già saldato l&apos;avviso di parcella con bonifico e stai emettendo la fattura definitiva per quietanza.
                  </span>
                </div>
              </label>

              {incassataAllEmissione && (
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-green-200 text-xs">
                  <div>
                    <Label className="text-[11px] text-green-900 font-semibold">Metodo di pagamento</Label>
                    <select
                      className="w-full h-8 border border-green-300 rounded px-2 text-xs bg-white mt-0.5"
                      value={metodoEmissione}
                      onChange={(e) => setMetodoEmissione(e.target.value)}
                    >
                      <option value="bonifico">Bonifico bancario</option>
                      <option value="contanti">Contanti</option>
                      <option value="assegno">Assegno</option>
                      <option value="altro">Altro</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-[11px] text-green-900 font-semibold">Riferimento (opzionale)</Label>
                    <Input
                      className="h-8 text-xs bg-white border-green-300 mt-0.5"
                      placeholder="es. CRO bonifico..."
                      value={riferimentoEmissione}
                      onChange={(e) => setRiferimentoEmissione(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Opzione Invio Email Immediato al Cliente */}
            {(fattura.company?.emailAmministrativa || fattura.company?.pec) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inviaEmailAllEmissione}
                    onChange={(e) => setInviaEmailAllEmissione(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-blue-950 block">
                      Invia subito copia fattura via email a: {fattura.company?.emailAmministrativa || fattura.company?.pec}
                    </span>
                    <span className="text-[11px] text-blue-800">
                      Invia automaticamente la copia di cortesia in PDF con riepilogo importi al cliente all'emissione.
                    </span>
                  </div>
                </label>
              </div>
            )}
          </div>
          <div className="rounded-md bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800">
            ⚠️ Assegna il numero ufficiale e genera l&apos;XML per lo SdI. Dopo l&apos;emissione il documento è definitivo.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmettiDialog(false)}>Annulla</Button>
            <Button onClick={handleEmetti} disabled={salvataggio} className="bg-green-600 hover:bg-green-700">
              {salvataggio ? 'Emissione…' : '✓ Conferma emissione'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Pagamento */}
      <Dialog open={pagamentoDialog} onOpenChange={setPagamentoDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Registra pagamento</DialogTitle>
            <DialogDescription>
              Residuo da incassare: <strong>{formatEuro(residuo)}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="importo">Importo pagato (€)</Label>
              <Input
                id="importo"
                type="number"
                step="0.01"
                min="0.01"
                max={residuo}
                placeholder={`Max ${residuo.toFixed(2)}`}
                value={importoPagamento}
                onChange={e => setImportoPagamento(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="data">Data incasso</Label>
              <Input
                id="data"
                type="date"
                value={dataPagamento}
                onChange={e => setDataPagamento(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="metodo">Metodo</Label>
              <select
                id="metodo"
                className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm"
                value={metodoPagamento}
                onChange={e => setMetodoPagamento(e.target.value)}
              >
                <option value="bonifico">Bonifico bancario</option>
                <option value="contanti">Contanti</option>
                <option value="assegno">Assegno</option>
                <option value="rid">RID/SDD</option>
                <option value="altro">Altro</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="riferimento">Riferimento (opzionale)</Label>
              <Input
                id="riferimento"
                placeholder="N° bonifico, ricevuta…"
                value={riferimentoPagamento}
                onChange={e => setRiferimentoPagamento(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPagamentoDialog(false)}>Annulla</Button>
            <Button onClick={handleRegistraPagamento} disabled={salvataggio}>
              {salvataggio ? 'Salvataggio…' : 'Registra pagamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Annulla */}
      <Dialog open={annullaDialog} onOpenChange={setAnnullaDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Annullare la bozza?</DialogTitle>
            <DialogDescription>
              Le attività collegate verranno liberate e potranno essere incluse in una nuova fattura.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnnullaDialog(false)}>No, torna indietro</Button>
            <Button variant="destructive" onClick={handleAnnulla} disabled={salvataggio}>
              {salvataggio ? 'Annullamento…' : 'Sì, annulla bozza'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifica Numero Fattura Emessa */}
      <Dialog open={modificaNumeroDialog} onOpenChange={setModificaNumeroDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-blue-600" />
              Modifica Numero Fattura
            </DialogTitle>
            <DialogDescription>
              Rettifica il numero progressivo o la data documento per la fattura emessa.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
              ⚠️ Modificando il numero, verrà aggiornato l&apos;XML FatturaPA e il PDF. Se imposti un numero maggiore dell&apos;attuale, il contatore studio avanzerà automaticamente per le prossime fatture.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mod-num" className="text-xs font-bold text-gray-700">
                  Numero Progressivo *
                </Label>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-2.5 h-9 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-xs font-mono font-bold">
                    {fattura?.sezionale || 'FT'}
                  </span>
                  <Input
                    id="mod-num"
                    type="number"
                    min="1"
                    className="h-9 rounded-l-none font-mono font-bold text-base text-blue-900"
                    value={nuovoNumeroFattura}
                    onChange={(e) => setNuovoNumeroFattura(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-data" className="text-xs font-bold text-gray-700">
                  Data Documento
                </Label>
                <Input
                  id="mod-data"
                  type="date"
                  className="h-9 text-sm"
                  value={nuovaDataFattura}
                  onChange={(e) => setNuovaDataFattura(e.target.value)}
                />
              </div>
            </div>

            {/* Modifica Scadenza in rettifica */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-gray-700">
                  Data Scadenza Pagamento
                </Label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-blue-800 font-medium">
                  <input
                    type="checkbox"
                    checked={senzaScadenzaNumero}
                    onChange={(e) => {
                      const checked = e.target.checked
                      setSenzaScadenzaNumero(checked)
                      if (checked) setNuovaScadenzaFattura('')
                      else {
                        const base = nuovaDataFattura ? new Date(nuovaDataFattura) : new Date()
                        setNuovaScadenzaFattura(new Date(base.getTime() + 30 * 86400000).toISOString().split('T')[0])
                      }
                    }}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  A vista (nessuna scadenza)
                </label>
              </div>
              {!senzaScadenzaNumero && (
                <Input
                  type="date"
                  className="h-8 text-xs bg-white"
                  value={nuovaScadenzaFattura}
                  onChange={(e) => setNuovaScadenzaFattura(e.target.value)}
                />
              )}
            </div>

            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs flex items-center justify-between">
              <span className="text-gray-500">Nuova dicitura completa:</span>
              <span className="font-mono font-bold text-base text-green-700">
                {fattura?.sezionale || 'FT'} {nuovoNumeroFattura || '—'} / {nuovaDataFattura ? new Date(nuovaDataFattura).getFullYear() : fattura?.anno}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModificaNumeroDialog(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleSalvaModificaNumero}
              disabled={salvandoNumero || !nuovoNumeroFattura}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {salvandoNumero ? 'Salvataggio...' : 'Conferma Nuovo Numero'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifica Scadenza e Condizioni di Pagamento */}
      <Dialog open={scadenzaDialog} onOpenChange={setScadenzaDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Modifica Scadenza di Pagamento
            </DialogTitle>
            <DialogDescription>
              Imposta una data di scadenza specifica oppure rimuovila per pagamento a vista.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Opzione Nessuna Scadenza (A VISTA) */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={senzaScadenza}
                  onChange={(e) => {
                    const checked = e.target.checked
                    setSenzaScadenza(checked)
                    if (checked) {
                      setDataScadenzaEdit('')
                    } else {
                      const base = fattura?.dataDocumento ? new Date(fattura.dataDocumento) : new Date()
                      const defaultTarget = new Date(base.getTime() + 30 * 86400000)
                      setDataScadenzaEdit(defaultTarget.toISOString().split('T')[0])
                    }
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <div>
                  <span className="font-bold text-gray-900 block text-xs">
                    Nessuna scadenza (Pagamento A VISTA / Rimessa diretta)
                  </span>
                  <span className="text-[11px] text-gray-600 block mt-0.5">
                    Spunta per non indicare alcuna scadenza. Sull&apos;avviso di parcella e sul documento comparirà &ldquo;A vista&rdquo; al posto della data.
                  </span>
                </div>
              </label>
            </div>

            {/* Scelta Data di Scadenza se attiva */}
            {!senzaScadenza && (
              <div className="space-y-2 border border-blue-100 bg-blue-50/40 rounded-lg p-3">
                <Label htmlFor="data-scad" className="text-xs font-bold text-gray-800">
                  Data Scadenza Pagamento *
                </Label>
                <Input
                  id="data-scad"
                  type="date"
                  className="h-9 text-sm bg-white"
                  value={dataScadenzaEdit}
                  onChange={(e) => setDataScadenzaEdit(e.target.value)}
                />

                {/* Scorciatoie / Preset rapidi */}
                <div className="pt-1.5">
                  <span className="text-[11px] text-gray-500 block mb-1 font-medium">Scorciatoie rapide:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applicaPresetScadenza(0)}
                      className="px-2 py-1 rounded bg-white hover:bg-gray-100 border text-[11px] text-gray-700"
                    >
                      Oggi
                    </button>
                    <button
                      type="button"
                      onClick={() => applicaPresetScadenza(15)}
                      className="px-2 py-1 rounded bg-white hover:bg-gray-100 border text-[11px] text-gray-700"
                    >
                      +15 gg
                    </button>
                    <button
                      type="button"
                      onClick={() => applicaPresetScadenza(30)}
                      className="px-2 py-1 rounded bg-white hover:bg-gray-100 border text-[11px] text-gray-700"
                    >
                      +30 gg
                    </button>
                    <button
                      type="button"
                      onClick={() => applicaPresetScadenza(60)}
                      className="px-2 py-1 rounded bg-white hover:bg-gray-100 border text-[11px] text-gray-700"
                    >
                      +60 gg
                    </button>
                    <button
                      type="button"
                      onClick={applicaFineMeseScadenza}
                      className="px-2 py-1 rounded bg-white hover:bg-gray-100 border text-[11px] text-gray-700"
                    >
                      Fine mese
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Modalità di pagamento */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-gray-700">Modalità Pagamento</Label>
                <select
                  className="w-full h-8 border border-gray-300 rounded px-2 text-xs bg-white"
                  value={modalitaPagamentoEdit}
                  onChange={(e) => setModalitaPagamentoEdit(e.target.value)}
                >
                  <option value="MP05">Bonifico bancario (MP05)</option>
                  <option value="MP01">Contanti (MP01)</option>
                  <option value="MP02">Assegno (MP02)</option>
                  <option value="MP08">Carta di pagamento (MP08)</option>
                  <option value="MP12">RIBA / RID (MP12)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-gray-700">Termini indicativi (gg)</Label>
                <Input
                  type="number"
                  min="0"
                  disabled={senzaScadenza}
                  className="h-8 text-xs bg-white"
                  value={senzaScadenza ? 0 : terminiEdit}
                  onChange={(e) => setTerminiEdit(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            {/* Dicitura risultante */}
            <div className="p-2.5 bg-gray-50 rounded border text-xs flex justify-between items-center">
              <span className="text-gray-500">Risultato sul PDF e nei calcoli:</span>
              <span className="font-bold text-blue-700">
                {senzaScadenza ? 'A VISTA (Nessuna scadenza)' : (dataScadenzaEdit ? formatData(dataScadenzaEdit) : '—')}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setScadenzaDialog(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleSalvaScadenza}
              disabled={salvandoScadenza}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {salvandoScadenza ? 'Salvataggio…' : 'Salva Scadenza'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifica Riga Documento (Stile Aruba Foto 2) */}
      <Dialog open={openModificaRiga} onOpenChange={setOpenModificaRiga}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifica Riga Documento</DialogTitle>
            <DialogDescription>
              Personalizza la descrizione, quantità, prezzo o natura IVA della prestazione (supporta testi su più righe come Cod.tipo/Cod.valore).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="mod-riga-desc">Descrizione *</Label>
              <textarea
                id="mod-riga-desc"
                rows={3}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
                placeholder="es. Unico PF 2026 Forfetari gestione annuale 2025&#10;Cod.tipo: 6D, Cod.valore: 6D"
                value={formRiga.descrizione}
                onChange={(e) => setFormRiga({ ...formRiga, descrizione: e.target.value })}
              />
              <span className="text-[11px] text-gray-500">
                Puoi andare a capo per inserire codici di gestione, dettagli o note aggiuntive.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mod-riga-qty">Quantità *</Label>
                <Input
                  id="mod-riga-qty"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={formRiga.quantita}
                  onChange={(e) => setFormRiga({ ...formRiga, quantita: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-riga-prezzo">Prezzo Unitario (€) *</Label>
                <Input
                  id="mod-riga-prezzo"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formRiga.prezzoUnitario}
                  onChange={(e) => setFormRiga({ ...formRiga, prezzoUnitario: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mod-riga-natura">Natura IVA / Trattamento Fiscale</Label>
              <Select
                value={formRiga.naturaIva}
                onValueChange={(v) => setFormRiga({ ...formRiga, naturaIva: v })}
              >
                <SelectTrigger id="mod-riga-natura" className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  <SelectItem value="N2.2">N2.2 - Non soggette (Regime Forfettario L. 190/2014)</SelectItem>
                  <SelectItem value="N1">N1 - Escluso ex Art. 15 DPR 633/72 (Spese anticipate)</SelectItem>
                  <SelectItem value="N2.1">N2.1 - Non soggette ad IVA (artt. Da 7 a 7-septies)</SelectItem>
                  <SelectItem value="N3.1">N3.1 - Non imponibili (esportazioni)</SelectItem>
                  <SelectItem value="N4">N4 - Operazioni Esenti ex art. 10</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Anteprima calcolo riga */}
            {parseFloat(formRiga.quantita) > 0 && parseFloat(formRiga.prezzoUnitario) >= 0 && (
              <div className="p-2.5 bg-slate-50 border rounded text-xs flex justify-between items-center">
                <span className="text-gray-600">Importo totale riga calcolato:</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {formatEuro((parseFloat(formRiga.quantita) || 0) * (parseFloat(formRiga.prezzoUnitario) || 0))}
                </span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenModificaRiga(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleSalvaModificaRiga}
              disabled={salvandoRiga}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {salvandoRiga ? 'Salvataggio…' : 'Salva Modifiche'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Aggiungi Riga Documento */}
      <Dialog open={openAggiungiRiga} onOpenChange={setOpenAggiungiRiga}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Aggiungi Nuova Riga al Documento</DialogTitle>
            <DialogDescription>
              Inserisci una prestazione, compenso o anticipazione spese direttamente nella bozza.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-riga-desc">Descrizione *</Label>
              <textarea
                id="new-riga-desc"
                rows={3}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
                placeholder="es. Pratica dilazione - rateazione UNIRISCOSSIONE"
                value={formRiga.descrizione}
                onChange={(e) => setFormRiga({ ...formRiga, descrizione: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-riga-qty">Quantità *</Label>
                <Input
                  id="new-riga-qty"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={formRiga.quantita}
                  onChange={(e) => setFormRiga({ ...formRiga, quantita: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-riga-prezzo">Prezzo Unitario (€) *</Label>
                <Input
                  id="new-riga-prezzo"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={formRiga.prezzoUnitario}
                  onChange={(e) => setFormRiga({ ...formRiga, prezzoUnitario: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-riga-natura">Natura IVA / Trattamento Fiscale</Label>
              <Select
                value={formRiga.naturaIva}
                onValueChange={(v) => setFormRiga({ ...formRiga, naturaIva: v })}
              >
                <SelectTrigger id="new-riga-natura" className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  <SelectItem value="N2.2">N2.2 - Non soggette (Regime Forfettario L. 190/2014)</SelectItem>
                  <SelectItem value="N1">N1 - Escluso ex Art. 15 DPR 633/72 (Spese anticipate)</SelectItem>
                  <SelectItem value="N2.1">N2.1 - Non soggette ad IVA (artt. Da 7 a 7-septies)</SelectItem>
                  <SelectItem value="N3.1">N3.1 - Non imponibili (esportazioni)</SelectItem>
                  <SelectItem value="N4">N4 - Operazioni Esenti ex art. 10</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Anteprima calcolo riga */}
            {parseFloat(formRiga.quantita) > 0 && parseFloat(formRiga.prezzoUnitario) >= 0 && (
              <div className="p-2.5 bg-slate-50 border rounded text-xs flex justify-between items-center">
                <span className="text-gray-600">Importo totale riga calcolato:</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {formatEuro((parseFloat(formRiga.quantita) || 0) * (parseFloat(formRiga.prezzoUnitario) || 0))}
                </span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenAggiungiRiga(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleCreaNuovaRiga}
              disabled={salvandoRiga}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {salvandoRiga ? 'Aggiunta…' : 'Aggiungi Riga'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
