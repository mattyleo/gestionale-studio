'use client'
// src/app/(dashboard)/aziende/[id]/page.tsx — con dati reali da API

import * as React from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Loader2, RefreshCw, FileText, CheckCircle2, Clock, AlertCircle, Plus, Pencil, Trash2, ShieldCheck, FileDown, AlertTriangle, Sparkles, Printer, BookOpen, Bot, Users } from 'lucide-react'
import { AntiriciclaggioDettaglioModal } from '@/components/antiriciclaggio/AntiriciclaggioDettaglioModal'
import { AziendaContabilitaTab } from '@/components/contabilita/AziendaContabilitaTab'
import { AziendaPagheTab } from '@/components/paghe/AziendaPagheTab'
import { analizzaFiscaleCliente, LISTA_ATECO_COMUNI } from '@/lib/fiscal-intelligence'
import sediInpsData from '@/data/sedi-inps.json'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatEuro, formatData, statoInvoiceLabel, statoInvoiceBadgeColor, statoWorkEntryLabel } from '@/lib/utils'
import { DocumentiAzienda } from '@/components/documenti/DocumentiAzienda'
import { useToast } from '@/hooks/use-toast'
import { validaCodiceFiscale, validaPartitaIva, validaCodiceSdi } from '@/lib/fiscal-validators'

export default function AziendaDettaglioPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { toast } = useToast()

  const aziendaId = params.id as string
  const tabDefault = searchParams.get('tab') ?? 'anagrafica'
  const [tab, setTab] = React.useState(tabDefault)

  const [loading, setLoading] = React.useState(true)
  const [salvando, setSalvando] = React.useState(false)
  const [azienda, setAzienda] = React.useState<any>(null)
  const [attivita, setAttivita] = React.useState<any[]>([])
  const [fatture, setFatture] = React.useState<any[]>([])

  // Autocomplete Codici ATECO da PDF Studio
  const [atecoRisultati, setAtecoRisultati] = React.useState<any[]>([])
  const [atecoTotale, setAtecoTotale] = React.useState<number>(0)
  const [atecoDropdownOpen, setAtecoDropdownOpen] = React.useState(false)
  const [caricandoPdfAteco, setCaricandoPdfAteco] = React.useState(false)
  const atecoFileInputRef = React.useRef<HTMLInputElement | null>(null)

  // Autocomplete Comuni Italiani ANPR (auto-compila Provincia)
  const [comuniRisultati, setComuniRisultati] = React.useState<any[]>([])
  const [comuniDropdownOpen, setComuniDropdownOpen] = React.useState(false)
  const [storicoResidenze, setStoricoResidenze] = React.useState<any[]>([])
  const [nuovoStorico, setNuovoStorico] = React.useState({
    dal: '',
    al: '',
    comune: '',
    provincia: '',
    regione: '',
    codiceRegioneF24: '',
    codiceCatastaleComune: '',
  })

  const cercaComuniAnpr = React.useCallback(async (query: string) => {
    try {
      const res = await fetch(`/api/comuni?cerca=${encodeURIComponent(query)}`)
      const json = await res.json()
      if (res.ok) setComuniRisultati(json.comuni || [])
    } catch {
      // ignore
    }
  }, [])

  const cercaCodiciAteco = React.useCallback(async (query: string) => {
    try {
      const res = await fetch(`/api/ateco?cerca=${encodeURIComponent(query)}`)
      const json = await res.json()
      if (res.ok) {
        setAtecoRisultati(json.codici || [])
        setAtecoTotale(json.totaleInArchivio || 0)
      }
    } catch {
      // ignora
    }
  }, [])

  const handleCaricaPdfAteco = async (file: File | null) => {
    if (!file) return
    setCaricandoPdfAteco(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/ateco', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast({
        title: `✅ ${json.importati} Codici ATECO importati dal PDF!`,
        description: `Archivio ATECO dello studio aggiornato (${json.totaleInArchivio} voci totali). Ora puoi cercarli direttamente nel campo Codice ATECO.`,
      })
      cercaCodiciAteco(form.codiceAteco || '')
      setAtecoDropdownOpen(true)
    } catch (e: any) {
      toast({ title: 'Errore caricamento PDF ATECO', description: e.message, variant: 'destructive' })
    } finally {
      setCaricandoPdfAteco(false)
      if (atecoFileInputRef.current) atecoFileInputRef.current.value = ''
    }
  }

  // Tariffe concordate per il cliente
  const [serviziDisponibili, setServiziDisponibili] = React.useState<any[]>([])
  const [openTariffaModal, setOpenTariffaModal] = React.useState(false)
  const [openAntiriciclaggioModal, setOpenAntiriciclaggioModal] = React.useState(false)
  const [salvandoTariffa, setSalvandoTariffa] = React.useState(false)
  const [tariffaInModifica, setTariffaInModifica] = React.useState<any | null>(null)
  const [formTariffa, setFormTariffa] = React.useState({
    serviceId: '',
    prezzoUnitario: '',
    validaDal: '2025-01-01',
    validaAl: '',
    note: '',
  })

  // Form stato anagrafica
  const [form, setForm] = React.useState({
    ragioneSociale: '',
    tipoSoggetto: 'PERSONA_GIURIDICA',
    partitaIva: '',
    codiceFiscale: '',
    indirizzo: '',
    cap: '',
    comune: '',
    provincia: '',
    regione: '',
    codiceRegioneF24: '',
    codiceCatastaleComune: '',
    comuneDomicilio1Gennaio: '',
    dataVariazioneResidenza: '',
    paese: 'IT',
    emailAmministrativa: '',
    telefono: '',
    pec: '',
    codiceDestinatarioSdi: '0000000',
    referente: '',
    note: '',
    modalitaPagamento: 'MP05',
    terminiPagamento: 30,
    ibanRiferimento: '',
    frequenzaFatturazione: 'MENSILE',
    // Antiriciclaggio & Privacy
    settoreAttivita: 'CONTABILITA',
    legaleRappresentante: '',
    cfRappresentante: '',
    dataNascitaRappr: '',
    luogoNascitaRappr: '',
    documentoTipo: 'CARTA_IDENTITA',
    documentoNumero: '',
    documentoRilasciatoDa: '',
    documentoDataRilascio: '',
    documentoScadenza: '',
    antiriciclaggioObbligo: true,
    antiriciclaggioRischio: 'BASSO',
    antiriciclaggioPunteggio: 15,
    antiriciclaggioTitolareEffettivo: '',
    antiriciclaggioCfTitolareEffettivo: '',
    antiriciclaggioPep: false,
    antiriciclaggioPrestazione: 'Tenuta contabilità e adempimenti fiscali periodici',
    privacyFirmata: false,
    privacyData: '',
    // Inquadramento Fiscale & Contabilità Studio
    dataInizioAttivita: '',
    periodicitaIva: 'TRIMESTRALE',
    codiceAteco: '',
    descrizioneAteco: '',
    regimeContabile: 'SEMPLIFICATO',
    gruppoAmmortamenti: '',
    registriIva: { vendite: true, acquisti: true, corrispettivi: false, reverseCharge: false } as Record<string, boolean>,
    // Codici Previdenziali & Assicurativi (INPS / INAIL per automatismo F24)
    codiceSedeInps: '',
    sedeInpsDescrizione: '',
    matricolaInps: '',
    codiceSedeInail: '',
    codiceDittaInail: '',
    numeroRiferimentoInail: '',
  })
  const [mostraSediInps, setMostraSediInps] = React.useState(false)

  const caricaTutto = React.useCallback(async () => {
    if (!aziendaId) return
    setLoading(true)
    try {
      const [resAz, resAtt, resFat, resServ] = await Promise.all([
        fetch(`/api/aziende/${aziendaId}?t=${Date.now()}`, { cache: 'no-store' }),
        fetch(`/api/attivita?companyId=${aziendaId}&perPagina=100`, { cache: 'no-store' }),
        fetch(`/api/fatture?companyId=${aziendaId}&perPagina=100`, { cache: 'no-store' }),
        fetch('/api/servizi?soloAttivi=true', { cache: 'no-store' }),
      ])

      const datiAz = await resAz.json()
      const datiAtt = await resAtt.json()
      const datiFat = await resFat.json()
      const datiServ = await resServ.json()

      if (!resAz.ok) throw new Error(datiAz.error)

      setAzienda(datiAz)
      setAttivita(datiAtt.attivita ?? [])
      setFatture(datiFat.fatture ?? [])
      setServiziDisponibili(datiServ.servizi ?? [])

      setForm({
        ragioneSociale: datiAz.ragioneSociale || '',
        tipoSoggetto: datiAz.tipoSoggetto || 'PERSONA_GIURIDICA',
        partitaIva: datiAz.partitaIva || '',
        codiceFiscale: datiAz.codiceFiscale || '',
        indirizzo: datiAz.indirizzo || '',
        cap: datiAz.cap || '',
        comune: datiAz.comune || '',
        provincia: datiAz.provincia || '',
        regione: datiAz.regione || '',
        codiceRegioneF24: datiAz.codiceRegioneF24 || '',
        codiceCatastaleComune: datiAz.codiceCatastaleComune || '',
        comuneDomicilio1Gennaio: datiAz.comuneDomicilio1Gennaio || '',
        dataVariazioneResidenza: datiAz.dataVariazioneResidenza
          ? new Date(datiAz.dataVariazioneResidenza).toISOString().split('T')[0]
          : '',
        paese: datiAz.paese || 'IT',
        emailAmministrativa: datiAz.emailAmministrativa || '',
        telefono: datiAz.telefono || '',
        pec: datiAz.pec || '',
        codiceDestinatarioSdi: datiAz.codiceDestinatarioSdi || '0000000',
        referente: datiAz.referente || '',
        note: datiAz.note || '',
        modalitaPagamento: datiAz.modalitaPagamento || 'MP05',
        terminiPagamento: datiAz.terminiPagamento ?? 30,
        ibanRiferimento: datiAz.ibanRiferimento || '',
        frequenzaFatturazione: datiAz.frequenzaFatturazione || 'MENSILE',
        // Antiriciclaggio & Privacy
        settoreAttivita: datiAz.settoreAttivita || (datiAz.partitaIva ? 'CONTABILITA' : 'CAF'),
        legaleRappresentante: datiAz.legaleRappresentante || '',
        cfRappresentante: datiAz.cfRappresentante || '',
        dataNascitaRappr: datiAz.dataNascitaRappr ? new Date(datiAz.dataNascitaRappr).toISOString().split('T')[0] : '',
        luogoNascitaRappr: datiAz.luogoNascitaRappr || '',
        documentoTipo: (datiAz.documentoTipo || 'CARTA_IDENTITA').toUpperCase(),
        documentoNumero: datiAz.documentoNumero || '',
        documentoRilasciatoDa: datiAz.documentoRilasciatoDa || '',
        documentoDataRilascio: datiAz.documentoDataRilascio ? new Date(datiAz.documentoDataRilascio).toISOString().split('T')[0] : '',
        documentoScadenza: datiAz.documentoScadenza ? new Date(datiAz.documentoScadenza).toISOString().split('T')[0] : '',
        antiriciclaggioObbligo: datiAz.antiriciclaggioObbligo ?? Boolean(datiAz.partitaIva),
        antiriciclaggioRischio: datiAz.antiriciclaggioRischio || 'BASSO',
        antiriciclaggioPunteggio: datiAz.antiriciclaggioPunteggio ?? 15,
        antiriciclaggioTitolareEffettivo: datiAz.antiriciclaggioTitolareEffettivo || '',
        antiriciclaggioCfTitolareEffettivo: datiAz.antiriciclaggioCfTitolareEffettivo || '',
        antiriciclaggioPep: datiAz.antiriciclaggioPep ?? false,
        antiriciclaggioPrestazione: datiAz.antiriciclaggioPrestazione || 'Tenuta contabilità e adempimenti fiscali periodici',
        privacyFirmata: datiAz.privacyFirmata ?? false,
        privacyData: datiAz.privacyData ? new Date(datiAz.privacyData).toISOString().split('T')[0] : '',
        // Inquadramento Fiscale & Contabilità Studio
        dataInizioAttivita: datiAz.dataInizioAttivita ? new Date(datiAz.dataInizioAttivita).toISOString().split('T')[0] : '',
        periodicitaIva: datiAz.periodicitaIva || 'TRIMESTRALE',
        codiceAteco: datiAz.codiceAteco || '',
        descrizioneAteco: datiAz.descrizioneAteco || '',
        regimeContabile: datiAz.regimeContabile || 'SEMPLIFICATO',
        gruppoAmmortamenti: datiAz.gruppoAmmortamenti || '',
        registriIva: (typeof datiAz.registriIva === 'object' && datiAz.registriIva !== null)
          ? datiAz.registriIva
          : { vendite: true, acquisti: true, corrispettivi: false, reverseCharge: false },
        codiceSedeInps: datiAz.codiceSedeInps || '',
        sedeInpsDescrizione: datiAz.sedeInpsDescrizione || '',
        matricolaInps: datiAz.matricolaInps || '',
        codiceSedeInail: datiAz.codiceSedeInail || '',
        codiceDittaInail: datiAz.codiceDittaInail || '',
        numeroRiferimentoInail: datiAz.numeroRiferimentoInail || '',
      })
      setStoricoResidenze(Array.isArray(datiAz.storicoResidenze) ? datiAz.storicoResidenze : [])
    } catch (e: any) {
      toast({ title: 'Errore caricamento azienda', description: e.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [aziendaId, toast])

  const handleAutoAnalizzaFiscale = () => {
    const suggerimento = analizzaFiscaleCliente({
      tipoSoggetto: form.tipoSoggetto,
      ragioneSociale: form.ragioneSociale,
      partitaIva: form.partitaIva,
      codiceFiscale: form.codiceFiscale,
      codiceAteco: form.codiceAteco,
    })
    setForm((prev) => ({
      ...prev,
      regimeContabile: suggerimento.regimeContabile,
      periodicitaIva: suggerimento.periodicitaIva,
      gruppoAmmortamenti: prev.gruppoAmmortamenti || suggerimento.gruppoAmmortamenti || '',
      registriIva: {
        vendite: suggerimento.registriIvaConsigliati.vendite,
        acquisti: suggerimento.registriIvaConsigliati.acquisti,
        corrispettivi: suggerimento.registriIvaConsigliati.corrispettivi,
        reverseCharge: suggerimento.registriIvaConsigliati.reverseCharge,
      },
    }))
    toast({
      title: '🤖 Analisi Fiscale Completata',
      description: `${suggerimento.motivazione}. Inquadramento impostato: Regime ${suggerimento.regimeEtichetta}, IVA ${suggerimento.periodicitaEtichetta}.`,
    })
  }

  React.useEffect(() => {
    caricaTutto()
  }, [caricaTutto])

  const handleSalva = async () => {
    // Valida CF / P.IVA SOLO se inseriti (non bloccare mai il salvataggio di email, PEC o telefono su clienti esistenti)
    if (form.codiceFiscale?.trim()) {
      const v = validaCodiceFiscale(form.codiceFiscale)
      if (!v.valida) {
        toast({ title: 'Attenzione Codice Fiscale', description: v.errore, variant: 'destructive' })
        return
      }
    }
    if (form.partitaIva?.trim()) {
      const v = validaPartitaIva(form.partitaIva)
      if (!v.valida) {
        toast({ title: 'Attenzione Partita IVA', description: v.errore, variant: 'destructive' })
        return
      }
    }

    setSalvando(true)
    try {
      const payload = {
        ...form,
        storicoResidenze,
        emailAmministrativa: form.emailAmministrativa?.trim() || null,
        pec: form.pec?.trim() || null,
        telefono: form.telefono?.trim() || null,
        referente: form.referente?.trim() || null,
        codiceDestinatarioSdi: form.codiceDestinatarioSdi?.trim().toUpperCase() || null,
        terminiPagamento: Number.isFinite(Number(form.terminiPagamento)) ? Number(form.terminiPagamento) : 30,
        antiriciclaggioPunteggio: Number.isFinite(Number(form.antiriciclaggioPunteggio)) ? Number(form.antiriciclaggioPunteggio) : 15,
      }
      const res = await fetch(`/api/aziende/${aziendaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error || 'Impossibile salvare i dati anagrafici')
      toast({ title: '✅ Dati salvati con successo (inclusi Email, PEC e Telefono)' })
      await caricaTutto()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  // Gestione Tariffe Personalizzate per questo Cliente
  const apriNuovaTariffa = () => {
    setTariffaInModifica(null)
    const primo = serviziDisponibili[0]
    setFormTariffa({
      serviceId: primo?.id || '',
      prezzoUnitario: primo?.prezzoBase ? String(primo.prezzoBase) : primo?.tariffaOraria ? String(primo.tariffaOraria) : '',
      validaDal: '2025-01-01',
      validaAl: '',
      note: '',
    })
    setOpenTariffaModal(true)
  }

  const apriModificaTariffa = (pr: any) => {
    setTariffaInModifica(pr)
    setFormTariffa({
      serviceId: pr.serviceId,
      prezzoUnitario: String(pr.prezzoUnitario ?? pr.prezzo ?? ''),
      validaDal: pr.validaDal ? new Date(pr.validaDal).toISOString().split('T')[0] : '2025-01-01',
      validaAl: pr.validaAl ? new Date(pr.validaAl).toISOString().split('T')[0] : '',
      note: pr.note || '',
    })
    setOpenTariffaModal(true)
  }

  const handleSalvaTariffa = async () => {
    if (!formTariffa.serviceId) {
      toast({ title: 'Seleziona una prestazione', variant: 'destructive' })
      return
    }
    const prezzo = parseFloat(formTariffa.prezzoUnitario)
    if (isNaN(prezzo) || prezzo <= 0) {
      toast({ title: 'Inserisci un importo valido', variant: 'destructive' })
      return
    }
    setSalvandoTariffa(true)
    try {
      if (tariffaInModifica) {
        const res = await fetch(`/api/servizi/price-rules/${tariffaInModifica.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prezzoUnitario: prezzo,
            validaDal: formTariffa.validaDal ? new Date(formTariffa.validaDal).toISOString() : undefined,
            validaAl: formTariffa.validaAl ? new Date(formTariffa.validaAl).toISOString() : null,
            note: formTariffa.note.trim() || null,
          }),
        })
        const dati = await res.json()
        if (!res.ok) throw new Error(dati.error)
        toast({ title: '✅ Tariffa concordata aggiornata' })
      } else {
        const res = await fetch('/api/servizi/price-rules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            serviceId: formTariffa.serviceId,
            companyId: aziendaId,
            prezzoUnitario: prezzo,
            validaDal: formTariffa.validaDal ? new Date(formTariffa.validaDal).toISOString() : undefined,
            validaAl: formTariffa.validaAl ? new Date(formTariffa.validaAl).toISOString() : null,
            note: formTariffa.note.trim() || null,
          }),
        })
        const dati = await res.json()
        if (!res.ok) throw new Error(dati.error)
        toast({ title: '✅ Nuova tariffa concordata salvata' })
      }
      setOpenTariffaModal(false)
      caricaTutto()
    } catch (e: any) {
      toast({ title: 'Errore salvataggio tariffa', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoTariffa(false)
    }
  }

  const handleEliminaTariffa = async (pr: any) => {
    if (!confirm(`Rimuovere la tariffa concordata per "${pr.service?.descrizione || pr.service?.codice}"?`)) return
    try {
      const res = await fetch(`/api/servizi/price-rules/${pr.id}`, { method: 'DELETE' })
      const dati = await res.json()
      if (!res.ok) throw new Error(dati.error)
      toast({ title: '✅ Tariffa rimossa' })
      caricaTutto()
    } catch (e: any) {
      toast({ title: 'Errore eliminazione', description: e.message, variant: 'destructive' })
    }
  }

  const eseguiAutoCompilazioneCNDCEC = () => {
    if (!azienda) return
    const isPrivato = !azienda.partitaIva && azienda.tipoSoggetto === 'PERSONA_FISICA'
    const settore = form.settoreAttivita || (azienda.partitaIva ? 'CONTABILITA' : 'CAF')

    const rappr = form.legaleRappresentante || azienda.legaleRappresentante || azienda.referente || (isPrivato ? azienda.ragioneSociale : '')
    const cfRappr = form.cfRappresentante || azienda.cfRappresentante || (isPrivato ? (azienda.codiceFiscale || '') : '')
    const titEffettivo = form.antiriciclaggioTitolareEffettivo || rappr
    const cfTitEffettivo = form.antiriciclaggioCfTitolareEffettivo || cfRappr

    let prestazione = form.antiriciclaggioPrestazione
    if (!prestazione) {
      if (settore === 'CONTABILITA') {
        prestazione = 'Tenuta contabilità generale, adempimenti fiscali periodici e predisposizione bilancio d\'esercizio'
      } else if (settore === 'PAGHE') {
        prestazione = 'Consulenza del lavoro, elaborazione buste paga/LUL e adempimenti previdenziali'
      } else if (settore === 'CAF') {
        prestazione = 'Dichiarazioni dei redditi persone fisiche, modello 730 e pratiche tributarie'
      } else {
        prestazione = 'Consulenza aziendale e tributaria continuativa'
      }
    }

    setForm((prev) => ({
      ...prev,
      settoreAttivita: settore,
      antiriciclaggioObbligo: !isPrivato,
      antiriciclaggioRischio: 'BASSO',
      antiriciclaggioPunteggio: 15,
      antiriciclaggioPrestazione: prestazione,
      antiriciclaggioTitolareEffettivo: titEffettivo,
      antiriciclaggioCfTitolareEffettivo: cfTitEffettivo,
      legaleRappresentante: rappr,
      cfRappresentante: cfRappr,
    }))

    toast({
      title: '⚡ Valutazione CNDCEC Calcolata!',
      description: 'Parametri e profilo di rischio compilati automaticamente secondo le Regole Tecniche CNDCEC. Clicca su Salva per confermare.',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (!azienda) {
    return (
      <div className="p-6">
        <p className="text-red-600">Azienda non trovata</p>
        <Button variant="link" onClick={() => router.push('/aziende')}>
          ← Torna all'elenco aziende
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Intestazione */}
      <div className="flex items-center gap-4 flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/aziende')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{azienda.ragioneSociale}</h2>
            <p className="text-sm text-gray-500">
              {azienda.tipoSoggetto} · {azienda.comune ? `${azienda.comune} (${azienda.provincia})` : 'Sede non specificata'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={!azienda.archiviata ? 'success' : 'secondary'}>
            {!azienda.archiviata ? 'Attiva' : 'Archiviata'}
          </Badge>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.open(`/api/aziende/${aziendaId}/lettera-incarico`, '_blank')}
            className="border-purple-300 text-purple-800 bg-purple-50/70 hover:bg-purple-100 font-semibold"
            title="Stampa Lettera di Incarico Professionale (6 Schede) con Preventivo Automatizzato letto dalle Tariffe Personalizzate del cliente"
          >
            <FileText className="h-4 w-4 mr-1.5 text-purple-700" />
            Lettera di Incarico
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=dichiarazione`, '_blank')}
            className="border-emerald-300 text-emerald-800 hover:bg-emerald-50"
            title="Stampa Modello AV.4 — Dichiarazione del Cliente (Art. 22 D.Lgs. 231/2007)"
          >
            <ShieldCheck className="h-4 w-4 mr-1.5 text-emerald-700" />
            Mod. AV.4
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.open(`/api/aziende/${aziendaId}/scheda-pdf`, '_blank')}
            className="border-indigo-300 text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800"
            title="Scarica estratto conto cliente con prestazioni fatturate, da fatturare e saldo"
          >
            <FileText className="h-4 w-4 mr-2 text-indigo-600" />
            Scheda Conto (PDF)
          </Button>
          <Button variant="outline" size="sm" onClick={caricaTutto}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={handleSalva} disabled={salvando}>
            {salvando ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Salvataggio...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" /> Salva modifiche
              </>
            )}
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="anagrafica">Anagrafica</TabsTrigger>
          <TabsTrigger value="attivita">
            Attività ({attivita.length})
          </TabsTrigger>
          <TabsTrigger value="fatture">
            Fatture ({fatture.length})
          </TabsTrigger>
          <TabsTrigger value="tariffe">
            Tariffe personalizzate ({azienda.priceRules?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="documenti">📎 Documenti & CI</TabsTrigger>
          <TabsTrigger value="antiriciclaggio" className="gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> Antiriciclaggio &amp; Privacy
          </TabsTrigger>
          {Boolean(form.partitaIva || azienda?.partitaIva) && (
            <TabsTrigger
              value="contabilita"
              className="gap-1.5 font-semibold text-blue-700 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-800"
            >
              <BookOpen className="h-4 w-4 text-blue-600" /> Contabilità
            </TabsTrigger>
          )}
          <TabsTrigger
            value="paghe"
            className="gap-1.5 font-semibold text-emerald-700 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-800"
          >
            <Users className="h-4 w-4 text-emerald-600" /> Paghe &amp; Dipendenti
          </TabsTrigger>
        </TabsList>

        {/* TAB: Anagrafica */}
        <TabsContent value="anagrafica">
          <Card>
            <CardHeader>
              <CardTitle>Dati Anagrafici e Fiscali</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="ragioneSociale">Ragione Sociale / Nome e Cognome</Label>
                  <Input
                    id="ragioneSociale"
                    value={form.ragioneSociale}
                    onChange={(e) => setForm({ ...form, ragioneSociale: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tipoSoggetto">Tipo Soggetto</Label>
                  <Select
                    value={form.tipoSoggetto}
                    onValueChange={(v) => setForm({ ...form, tipoSoggetto: v })}
                  >
                    <SelectTrigger id="tipoSoggetto">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERSONA_GIURIDICA">Persona Giuridica</SelectItem>
                      <SelectItem value="DITTA_INDIVIDUALE">Ditta Individuale</SelectItem>
                      <SelectItem value="PERSONA_FISICA">Persona Fisica</SelectItem>
                      <SelectItem value="ASSOCIAZIONE">Associazione</SelectItem>
                      <SelectItem value="PA">PA</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="partitaIva">Partita IVA</Label>
                  <Input
                    id="partitaIva"
                    value={form.partitaIva}
                    onChange={(e) => setForm({ ...form, partitaIva: e.target.value })}
                    maxLength={11}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="codiceFiscale">Codice Fiscale</Label>
                  <Input
                    id="codiceFiscale"
                    value={form.codiceFiscale}
                    onChange={(e) => setForm({ ...form, codiceFiscale: e.target.value.toUpperCase() })}
                    maxLength={16}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="codiceDestinatario">Codice Destinatario SDI</Label>
                  <Input
                    id="codiceDestinatario"
                    value={form.codiceDestinatarioSdi}
                    onChange={(e) => setForm({ ...form, codiceDestinatarioSdi: e.target.value })}
                    maxLength={7}
                  />
                </div>
              </div>

              <Separator />

              {/* Indirizzo */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="indirizzo">Indirizzo Sede / Residenza</Label>
                  <Input
                    id="indirizzo"
                    value={form.indirizzo}
                    onChange={(e) => setForm({ ...form, indirizzo: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cap">CAP</Label>
                  <Input
                    id="cap"
                    value={form.cap}
                    onChange={(e) => setForm({ ...form, cap: e.target.value })}
                    maxLength={5}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="provincia">Provincia</Label>
                  <Input
                    id="provincia"
                    value={form.provincia}
                    onChange={(e) => setForm({ ...form, provincia: e.target.value.toUpperCase() })}
                    maxLength={2}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5 relative">
                  <Label htmlFor="comune">Comune <span className="text-[10px] text-blue-600 font-normal">(ANPR)</span></Label>
                  <Input
                    id="comune"
                    value={form.comune}
                    autoComplete="off"
                    placeholder="Digita comune (es. Reggio Emilia)..."
                    onFocus={() => {
                      cercaComuniAnpr(form.comune || '')
                      setComuniDropdownOpen(true)
                    }}
                    onBlur={() => setTimeout(() => setComuniDropdownOpen(false), 180)}
                    onChange={(e) => {
                      const val = e.target.value
                      setForm({ ...form, comune: val })
                      cercaComuniAnpr(val)
                      setComuniDropdownOpen(true)
                    }}
                  />
                  {comuniDropdownOpen && comuniRisultati.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-blue-200 rounded-lg shadow-lg divide-y divide-gray-100">
                      {comuniRisultati.map((c: any) => (
                        <button
                          key={`${c.codiceCatastale}-${c.nome}`}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            setForm((prev) => ({
                              ...prev,
                              comune: c.nome,
                              provincia: c.provincia || prev.provincia,
                              regione: c.regione || prev.regione,
                              codiceRegioneF24: c.codiceRegioneF24 || prev.codiceRegioneF24,
                              codiceCatastaleComune: c.codiceCatastale || prev.codiceCatastaleComune,
                            }))
                            setComuniDropdownOpen(false)
                          }}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50 text-xs flex items-center justify-between"
                        >
                          <span className="font-medium text-gray-800">{c.nome}</span>
                          <span className="font-mono text-[10px] text-blue-700">
                            {c.provincia} • {c.regione || '—'} • {c.codiceCatastale}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="paese">Nazione</Label>
                  <Input
                    id="paese"
                    value={form.paese}
                    onChange={(e) => setForm({ ...form, paese: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>

              {/* Regione, Codice Catastale (Addizionali IRPEF / IMU) & Domicilio Fiscale 1° Gennaio */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="space-y-1">
                  <Label htmlFor="regione" className="text-xs font-semibold text-slate-700">
                    Regione {form.codiceRegioneF24 ? <span className="font-mono text-[10px] text-blue-700">(F24: {form.codiceRegioneF24})</span> : null}
                  </Label>
                  <Input
                    id="regione"
                    placeholder="Auto da Comune ANPR (es. Emilia-Romagna)"
                    value={form.regione}
                    onChange={(e) => setForm({ ...form, regione: e.target.value })}
                    className="bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="codiceCatastaleComune" className="text-xs font-semibold text-slate-700">
                    Cod. Catastale (Add. Com. / IMU)
                  </Label>
                  <Input
                    id="codiceCatastaleComune"
                    placeholder="es. H223 / B354"
                    value={form.codiceCatastaleComune}
                    onChange={(e) => setForm({ ...form, codiceCatastaleComune: e.target.value.toUpperCase() })}
                    maxLength={4}
                    className="bg-white font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="comuneDomicilio1Gennaio" className="text-xs font-semibold text-slate-700">
                    Domicilio al 1° Gennaio (se variato)
                  </Label>
                  <Input
                    id="comuneDomicilio1Gennaio"
                    placeholder="es. Bibbiano (se trasferito in anno)"
                    value={form.comuneDomicilio1Gennaio}
                    onChange={(e) => setForm({ ...form, comuneDomicilio1Gennaio: e.target.value })}
                    className="bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="dataVariazioneResidenza" className="text-xs font-semibold text-slate-700">
                    Data Variazione Residenza
                  </Label>
                  <Input
                    id="dataVariazioneResidenza"
                    type="date"
                    value={form.dataVariazioneResidenza}
                    onChange={(e) => setForm({ ...form, dataVariazioneResidenza: e.target.value })}
                    className="bg-white text-xs"
                  />
                </div>
              </div>

              {/* Cronologia Storica Residenze / Domicilio Fiscale (per IMU e Addizionali IRPEF a livello giornaliero) */}
              <div className="p-3 rounded-lg bg-blue-50/40 border border-blue-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-blue-950">
                      Storico Residenze &amp; Domicilio Fiscale (per IMU e Addizionali Regionali/Comunali)
                    </h4>
                    <p className="text-[11px] text-blue-800/80">
                      Se modifichi il Comune o la Regione e salvi, il periodo precedente viene storicizzato automaticamente con data di fine. Puoi anche aggiungere periodi passati manualmente.
                    </p>
                  </div>
                  <Badge variant="outline" className="bg-white text-blue-800 border-blue-300 text-[10px]">
                    {storicoResidenze.length} periodi storicizzati
                  </Badge>
                </div>

                {storicoResidenze.length > 0 && (
                  <div className="bg-white rounded border divide-y text-xs">
                    {storicoResidenze.map((sr: any, idx: number) => (
                      <div key={idx} className="px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-blue-800">
                            {sr.dal || '—'} → {sr.al || 'Oggi'}
                          </span>
                          <span className="font-semibold text-gray-900">
                            {sr.comune} {sr.provincia ? `(${sr.provincia})` : ''}
                          </span>
                          {sr.regione && <span className="text-gray-600">• {sr.regione}</span>}
                          {sr.codiceCatastaleComune && (
                            <Badge variant="outline" className="font-mono text-[10px]">
                              Cat: {sr.codiceCatastaleComune}
                            </Badge>
                          )}
                          {sr.codiceRegioneF24 && (
                            <Badge variant="outline" className="font-mono text-[10px]">
                              F24 Reg: {sr.codiceRegioneF24}
                            </Badge>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setStoricoResidenze((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[11px] text-red-600 hover:underline"
                        >
                          Rimuovi
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end pt-1">
                  <div>
                    <Label className="text-[10px] text-gray-600">Dal</Label>
                    <Input
                      type="date"
                      value={nuovoStorico.dal}
                      onChange={(e) => setNuovoStorico({ ...nuovoStorico, dal: e.target.value })}
                      className="h-7 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] text-gray-600">Al</Label>
                    <Input
                      type="date"
                      value={nuovoStorico.al}
                      onChange={(e) => setNuovoStorico({ ...nuovoStorico, al: e.target.value })}
                      className="h-7 text-xs bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-[10px] text-gray-600">Comune Precedente</Label>
                    <Input
                      placeholder="es. Bibbiano"
                      value={nuovoStorico.comune}
                      onChange={(e) => setNuovoStorico({ ...nuovoStorico, comune: e.target.value })}
                      className="h-7 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] text-gray-600">Prov / Cat.</Label>
                    <Input
                      placeholder="RE / A850"
                      value={nuovoStorico.codiceCatastaleComune}
                      onChange={(e) => setNuovoStorico({ ...nuovoStorico, codiceCatastaleComune: e.target.value.toUpperCase() })}
                      className="h-7 text-xs font-mono bg-white"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs bg-white border-blue-300 text-blue-800 hover:bg-blue-50"
                    onClick={() => {
                      if (!nuovoStorico.comune.trim() || !nuovoStorico.dal) return
                      setStoricoResidenze((prev) => [{ ...nuovoStorico }, ...prev])
                      setNuovoStorico({ dal: '', al: '', comune: '', provincia: '', regione: '', codiceRegioneF24: '', codiceCatastaleComune: '' })
                    }}
                  >
                    + Aggiungi
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Contatti */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Amministrativa</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.emailAmministrativa}
                    onChange={(e) => setForm({ ...form, emailAmministrativa: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pec">PEC</Label>
                  <Input
                    id="pec"
                    type="email"
                    value={form.pec}
                    onChange={(e) => setForm({ ...form, pec: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="telefono">Telefono</Label>
                  <Input
                    id="telefono"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="referente">Referente aziendale</Label>
                  <Input
                    id="referente"
                    value={form.referente}
                    onChange={(e) => setForm({ ...form, referente: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="note">Note interne</Label>
                  <Input
                    id="note"
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </div>
              </div>

              <Separator />

              {/* Pagamenti e Fatturazione */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="modalitaPagamento">Modalità Pagamento</Label>
                  <Select
                    value={form.modalitaPagamento}
                    onValueChange={(v) => setForm({ ...form, modalitaPagamento: v })}
                  >
                    <SelectTrigger id="modalitaPagamento">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MP05">Bonifico Bancario (MP05)</SelectItem>
                      <SelectItem value="MP01">Contanti (MP01)</SelectItem>
                      <SelectItem value="MP02">Assegno (MP02)</SelectItem>
                      <SelectItem value="MP12">RID / SDD (MP12)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="terminiPagamento">Termini Pagamento (giorni)</Label>
                  <Input
                    id="terminiPagamento"
                    type="number"
                    value={form.terminiPagamento}
                    onChange={(e) => setForm({ ...form, terminiPagamento: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="frequenzaFatturazione">Frequenza Fatturazione</Label>
                  <Select
                    value={form.frequenzaFatturazione}
                    onValueChange={(v) => setForm({ ...form, frequenzaFatturazione: v })}
                  >
                    <SelectTrigger id="frequenzaFatturazione">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MENSILE">Mensile</SelectItem>
                      <SelectItem value="BIMESTRALE">Bimestrale</SelectItem>
                      <SelectItem value="TRIMESTRALE">Trimestrale</SelectItem>
                      <SelectItem value="SEMESTRALE">Semestrale</SelectItem>
                      <SelectItem value="ANNUALE">Annuale</SelectItem>
                      <SelectItem value="MANUALE">Manuale</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <Label htmlFor="ibanRiferimento">IBAN di Riferimento per Pagamenti / F24</Label>
                  <Input
                    id="ibanRiferimento"
                    placeholder="IT00X0000000000000000000000"
                    value={form.ibanRiferimento}
                    onChange={(e) => setForm({ ...form, ibanRiferimento: e.target.value.toUpperCase().replace(/\s/g, '') })}
                  />
                </div>
              </div>

              {/* Codici Previdenziali e Assicurativi (INPS / INAIL — Automazione F24) */}
              <div className="mt-5 p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-indigo-950 text-sm flex items-center gap-1.5">
                      🏛️ Codici INPS &amp; INAIL (Automazione Modello F24)
                    </h4>
                    <p className="text-[11px] text-indigo-900/75">
                      I codici salvati qui vengono pre-compilati automaticamente nelle sezioni INPS e INAIL del Modello F24.
                    </p>
                  </div>
                  {form.codiceSedeInps && form.matricolaInps && (
                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                      ✓ F24 INPS pronto ({form.codiceSedeInps} • {form.matricolaInps})
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {/* Codice Sede INPS con ricerca Tabella ufficiale AdE */}
                  <div className="space-y-1.5 lg:col-span-2 relative">
                    <Label htmlFor="codiceSedeInps" className="text-xs font-semibold text-indigo-950">
                      Codice Sede INPS (Tabella AdE — 4 cifre)
                    </Label>
                    <Input
                      id="codiceSedeInps"
                      placeholder="Cerca codice (es. 6800) o città (es. Reggio Emilia)..."
                      value={form.codiceSedeInps ? `${form.codiceSedeInps}${form.sedeInpsDescrizione ? ` — ${form.sedeInpsDescrizione}` : ''}` : form.sedeInpsDescrizione}
                      onFocus={() => setMostraSediInps(true)}
                      onBlur={() => setTimeout(() => setMostraSediInps(false), 180)}
                      onChange={(e) => {
                        const raw = e.target.value
                        const digits = raw.replace(/\D/g, '')
                        if (digits.length === 4 && raw.trim() === digits) {
                          const match = (sediInpsData as Array<{ codice: string; sede: string }>).find((s) => s.codice === digits)
                          setForm({ ...form, codiceSedeInps: digits, sedeInpsDescrizione: match?.sede || '' })
                        } else {
                          setForm({ ...form, codiceSedeInps: '', sedeInpsDescrizione: raw })
                        }
                        setMostraSediInps(true)
                      }}
                      className="bg-white font-mono text-xs"
                    />
                    {mostraSediInps && (
                      <div className="absolute z-40 mt-1 w-full max-h-52 overflow-y-auto rounded-md border bg-white shadow-lg text-xs">
                        {(sediInpsData as Array<{ codice: string; sede: string; artigianiCommercianti: boolean; altriContributi: boolean }>)
                          .filter((s) => {
                            const q = (form.codiceSedeInps || form.sedeInpsDescrizione || '').toLowerCase().trim()
                            if (!q) return true
                            return s.codice.includes(q) || s.sede.toLowerCase().includes(q)
                          })
                          .slice(0, 25)
                          .map((s, idx) => (
                            <button
                              key={`${s.codice}-${s.sede}-${idx}`}
                              type="button"
                              onMouseDown={(ev) => {
                                ev.preventDefault()
                                setForm({ ...form, codiceSedeInps: s.codice, sedeInpsDescrizione: s.sede })
                                setMostraSediInps(false)
                              }}
                              className="w-full px-3 py-1.5 text-left hover:bg-indigo-50 flex items-center justify-between gap-2 border-b last:border-b-0"
                            >
                              <span>
                                <strong className="font-mono text-indigo-800">{s.codice}</strong> — {s.sede}
                              </span>
                              <span className="text-[10px] text-gray-500">
                                {s.altriContributi ? 'Tutti i contributi' : s.artigianiCommercianti ? 'Art./Comm.' : 'Solo Visite'}
                              </span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Matricola INPS */}
                  <div className="space-y-1.5">
                    <Label htmlFor="matricolaInps" className="text-xs font-semibold text-indigo-950">
                      Matricola INPS
                    </Label>
                    <Input
                      id="matricolaInps"
                      maxLength={17}
                      placeholder="es. 6801234567"
                      value={form.matricolaInps}
                      onChange={(e) => setForm({ ...form, matricolaInps: e.target.value.toUpperCase().replace(/\s/g, '') })}
                      className="bg-white font-mono text-xs"
                    />
                  </div>

                  {/* Codice Sede INAIL */}
                  <div className="space-y-1.5">
                    <Label htmlFor="codiceSedeInail" className="text-xs font-semibold text-indigo-950">
                      Cod. Sede INAIL (5 cifre)
                    </Label>
                    <Input
                      id="codiceSedeInail"
                      maxLength={5}
                      placeholder="es. 12345"
                      value={form.codiceSedeInail}
                      onChange={(e) => setForm({ ...form, codiceSedeInail: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                      className="bg-white font-mono text-xs"
                    />
                  </div>

                  {/* Codice Ditta INAIL */}
                  <div className="space-y-1.5">
                    <Label htmlFor="codiceDittaInail" className="text-xs font-semibold text-indigo-950">
                      Cod. Ditta / Pos. INAIL
                    </Label>
                    <Input
                      id="codiceDittaInail"
                      maxLength={9}
                      placeholder="es. 12345678"
                      value={form.codiceDittaInail}
                      onChange={(e) => setForm({ ...form, codiceDittaInail: e.target.value.replace(/\D/g, '').slice(0, 9) })}
                      className="bg-white font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Sezione Attivata per Partite IVA: Inquadramento Fiscale & Contabilità Studio */}
              {Boolean(form.partitaIva || azienda?.partitaIva) && (
                <div className="mt-6 pt-6 border-t border-blue-200 bg-blue-50/40 p-5 rounded-xl border space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-blue-700" />
                        <h4 className="font-bold text-gray-900 text-base">
                          Inquadramento Fiscale, ATECO &amp; Parametri Contabilità Studio
                        </h4>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Campi specifici per i clienti con Partita IVA per la gestione contabile autonoma (Prima Nota, Registri IVA e Liquidazioni periodiche).
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAutoAnalizzaFiscale}
                      className="bg-white border-blue-300 text-blue-700 hover:bg-blue-100/60 shadow-sm text-xs font-semibold"
                    >
                      <Bot className="h-4 w-4 mr-1.5 text-blue-600" />
                      🤖 Auto-Analizza Regime &amp; Parametri
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="dataInizioAttivita" className="text-xs font-semibold text-gray-700">
                        Data Inizio Attività
                      </Label>
                      <Input
                        id="dataInizioAttivita"
                        type="date"
                        value={form.dataInizioAttivita}
                        onChange={(e) => setForm({ ...form, dataInizioAttivita: e.target.value })}
                        className="bg-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="periodicitaIva" className="text-xs font-semibold text-gray-700">
                        Periodicità Liquidazione IVA *
                      </Label>
                      <Select
                        value={form.periodicitaIva}
                        onValueChange={(v) =>
                          setForm((prev) => ({
                            ...prev,
                            periodicitaIva: v,
                            ...(v === 'FORFETTARIO' || v === 'ESCLUSO' ? { regimeContabile: 'FORFETTARIO' } : {}),
                          }))
                        }
                      >
                        <SelectTrigger id="periodicitaIva" className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ESCLUSO">Escluso (Forfettario / Esente — Nessuna liquidazione IVA)</SelectItem>
                          <SelectItem value="FORFETTARIO">Forfettario — Escluso IVA (L. 190/2014)</SelectItem>
                          <SelectItem value="MENSILE">Mensile (16 del mese successivo)</SelectItem>
                          <SelectItem value="TRIMESTRALE">Trimestrale Ordinaria (+1% int.)</SelectItem>
                          <SelectItem value="SPECIALE_TRIMESTRALE">Speciale Trimestrale (senza int. ex art. 74)</SelectItem>
                          <SelectItem value="TRIMESTRALE_AUTOTRASPORTATORI">Trimestrale Autotrasportatori (art. 74 co. 4)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="regimeContabile" className="text-xs font-semibold text-gray-700">
                        Regime Contabile Studio *
                      </Label>
                      <Select
                        value={form.regimeContabile}
                        onValueChange={(v) =>
                          setForm((prev) => ({
                            ...prev,
                            regimeContabile: v,
                            ...(v === 'FORFETTARIO'
                              ? { periodicitaIva: 'ESCLUSO' }
                              : prev.periodicitaIva === 'FORFETTARIO' || prev.periodicitaIva === 'ESCLUSO'
                              ? { periodicitaIva: 'TRIMESTRALE' }
                              : {}),
                          }))
                        }
                      >
                        <SelectTrigger id="regimeContabile" className="bg-white font-medium">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PROFESSIONISTI">Professionisti (Principio di Cassa)</SelectItem>
                          <SelectItem value="FORFETTARIO">Forfettario (L. 190/2014 — Principio di Cassa, Escluso IVA)</SelectItem>
                          <SelectItem value="SEMPLIFICATO">Imprese Semplificato (Principio di Cassa / Presunzione Art. 18 c. 5)</SelectItem>
                          <SelectItem value="SRLS_MICRO">SRLS / Microimprese (Bilancio Super-Semplificato Art. 2435-ter)</SelectItem>
                          <SelectItem value="ORDINARIO">Imprese Ordinario PMI (CEE — Competenza Economica)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Avviso automatico Regime Forfettario -> Principio di Cassa */}
                  {(form.regimeContabile === 'FORFETTARIO' || form.periodicitaIva === 'ESCLUSO') && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>Regime Forfettario / Escluso IVA (L. 190/2014):</strong> Periodicità IVA impostata su <strong>Escluso</strong> (nessuna liquidazione IVA) e gestione fiscale <strong>per Cassa pura</strong> (ricavi e costi rilevano solo alla data di effettivo incasso/pagamento — Quadro LM / RS).
                      </span>
                    </div>
                  )}

                  {/* ATECO (con ricerca dinamica dal PDF caricato) & Gruppo Ammortamenti */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5 relative">
                      <div className="flex items-center justify-between gap-1">
                        <Label htmlFor="codiceAteco" className="text-xs font-semibold text-gray-700">
                          Codice ATECO {atecoTotale > 0 ? <span className="text-[10px] font-normal text-blue-600">({atecoTotale} in archivio)</span> : null}
                        </Label>
                        <input
                          ref={atecoFileInputRef}
                          type="file"
                          accept=".pdf,.csv,.txt"
                          className="hidden"
                          onChange={(e) => handleCaricaPdfAteco(e.target.files?.[0] || null)}
                        />
                        <button
                          type="button"
                          disabled={caricandoPdfAteco}
                          onClick={() => atecoFileInputRef.current?.click()}
                          className="text-[10px] font-semibold text-blue-700 hover:text-blue-900 bg-white border border-blue-200 hover:bg-blue-50 px-1.5 py-0.5 rounded transition-colors"
                          title="Carica un file PDF o CSV di codici ATECO aggiuntivi dello studio"
                        >
                          {caricandoPdfAteco ? 'Caricamento...' : '📄 Carica PDF/CSV ATECO'}
                        </button>
                      </div>
                      <Input
                        id="codiceAteco"
                        placeholder="Digita codice (es. 43.21) o parola..."
                        value={form.codiceAteco}
                        onFocus={() => {
                          cercaCodiciAteco(form.codiceAteco || '')
                          setAtecoDropdownOpen(true)
                        }}
                        onBlur={() => setTimeout(() => setAtecoDropdownOpen(false), 200)}
                        onChange={(e) => {
                          const val = e.target.value
                          setForm({ ...form, codiceAteco: val })
                          cercaCodiciAteco(val)
                          setAtecoDropdownOpen(true)
                        }}
                        className="bg-white font-mono text-sm"
                        autoComplete="off"
                      />
                      {atecoDropdownOpen && atecoRisultati.length > 0 && (
                        <div className="absolute z-50 left-0 right-0 sm:w-[460px] mt-1 max-h-64 overflow-y-auto bg-white border border-blue-200 rounded-lg shadow-xl divide-y divide-gray-100">
                          {atecoRisultati.map((item: any) => (
                            <button
                              key={item.id || item.codice}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setForm((prev) => ({
                                  ...prev,
                                  codiceAteco: item.codice,
                                  descrizioneAteco: item.descrizione,
                                }))
                                setAtecoDropdownOpen(false)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-blue-50 transition-colors flex items-start justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-mono font-bold text-blue-800">{item.codice}</span>
                                <span className="text-gray-700 ml-2">{item.descrizione}</span>
                              </div>
                              {item.coefficienteRedditivita != null && (
                                <Badge variant="outline" className="text-[10px] shrink-0 bg-emerald-50 text-emerald-800 border-emerald-200">
                                  Coeff. {Number(item.coefficienteRedditivita)}%
                                </Badge>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="descrizioneAteco" className="text-xs font-semibold text-gray-700">
                        Descrizione Attività ATECO
                      </Label>
                      <Input
                        id="descrizioneAteco"
                        placeholder="es. Servizi forniti da commercialisti, esperti contabili o consulenti del lavoro"
                        value={form.descrizioneAteco}
                        onChange={(e) => setForm({ ...form, descrizioneAteco: e.target.value })}
                        className="bg-white text-xs"
                      />
                    </div>
                  </div>

                  {/* ATECO Rapidi Consigliati */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-gray-500 font-medium mr-1">ATECO Frequenti:</span>
                    {LISTA_ATECO_COMUNI.slice(0, 5).map((at) => (
                      <button
                        key={at.codice}
                        type="button"
                        onClick={() => {
                          setForm({
                            ...form,
                            codiceAteco: at.codice,
                            descrizioneAteco: at.descrizione,
                          })
                        }}
                        className="text-[11px] px-2 py-0.5 rounded bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors"
                      >
                        {at.codice} ({at.descrizione.split(' ')[0]})
                      </button>
                    ))}
                  </div>

                  {/* Ammortamenti e Registri */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-blue-100">
                    <div className="space-y-1.5">
                      <Label htmlFor="gruppoAmmortamenti" className="text-xs font-semibold text-gray-700">
                        Gruppo Coefficienti Ammortamento (D.M. 31/12/1988)
                      </Label>
                      <Input
                        id="gruppoAmmortamenti"
                        placeholder="es. Gruppo XVII - Servizi, Professioni e Studi Professionali"
                        value={form.gruppoAmmortamenti}
                        onChange={(e) => setForm({ ...form, gruppoAmmortamenti: e.target.value })}
                        className="bg-white text-xs"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-semibold text-gray-700">
                        Registri IVA da Tenere per il Cliente
                      </Label>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer bg-white p-2 rounded border border-gray-200">
                          <input
                            type="checkbox"
                            checked={form.registriIva?.vendite ?? true}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                registriIva: { ...form.registriIva, vendite: e.target.checked },
                              })
                            }
                            className="rounded text-blue-600 h-3.5 w-3.5"
                          />
                          <span>Vendite (Art. 23)</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer bg-white p-2 rounded border border-gray-200">
                          <input
                            type="checkbox"
                            checked={form.registriIva?.acquisti ?? true}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                registriIva: { ...form.registriIva, acquisti: e.target.checked },
                              })
                            }
                            className="rounded text-blue-600 h-3.5 w-3.5"
                          />
                          <span>Acquisti (Art. 25)</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer bg-white p-2 rounded border border-gray-200">
                          <input
                            type="checkbox"
                            checked={form.registriIva?.corrispettivi ?? false}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                registriIva: { ...form.registriIva, corrispettivi: e.target.checked },
                              })
                            }
                            className="rounded text-blue-600 h-3.5 w-3.5"
                          />
                          <span>Corrispettivi (Art. 24)</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer bg-white p-2 rounded border border-gray-200">
                          <input
                            type="checkbox"
                            checked={form.registriIva?.reverseCharge ?? false}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                registriIva: { ...form.registriIva, reverseCharge: e.target.checked },
                              })
                            }
                            className="rounded text-blue-600 h-3.5 w-3.5"
                          />
                          <span>Reverse Charge / Auto (Art. 17)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Attività */}
        <TabsContent value="attivita">
          <Card>
            <CardHeader>
              <CardTitle>Attività e Prestazioni</CardTitle>
            </CardHeader>
            <CardContent>
              {attivita.length === 0 ? (
                <p className="text-sm text-gray-500 py-6 text-center">Nessuna attività registrata per questa azienda</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Servizio</TableHead>
                      <TableHead>Descrizione</TableHead>
                      <TableHead className="text-right">Q.tà / Tempo</TableHead>
                      <TableHead className="text-right">Importo</TableHead>
                      <TableHead>Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attivita.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="text-sm">{formatData(a.data)}</TableCell>
                        <TableCell className="font-medium">{a.service?.descrizione || '—'}</TableCell>
                        <TableCell className="text-sm text-gray-600">{a.descrizione || '—'}</TableCell>
                        <TableCell className="text-right text-sm">
                          {a.durataMinutiFatturabili ? `${a.durataMinutiFatturabili} min` : Number(a.quantita || 1).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-semibold">{formatEuro(a.importo)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {statoWorkEntryLabel(a.stato)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Fatture */}
        <TabsContent value="fatture">
          <Card>
            <CardHeader>
              <CardTitle>Fatture collegate</CardTitle>
            </CardHeader>
            <CardContent>
              {fatture.length === 0 ? (
                <p className="text-sm text-gray-500 py-6 text-center">Nessuna fattura emessa o in bozza per questa azienda</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numero</TableHead>
                      <TableHead>Data Documento</TableHead>
                      <TableHead className="text-right">Totale</TableHead>
                      <TableHead className="text-right">Residuo</TableHead>
                      <TableHead>Stato</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fatture.map((f) => (
                      <TableRow key={f.id}>
                        <TableCell className="font-mono font-medium">
                          <Link href={`/fatture/${f.id}`} className="text-blue-600 hover:underline">
                            {f.numeroCompleto || `BOZZA (${f.id.slice(0, 8)})`}
                          </Link>
                        </TableCell>
                        <TableCell>{formatData(f.dataDocumento)}</TableCell>
                        <TableCell className="text-right font-medium">{formatEuro(f.totaleDocumento)}</TableCell>
                        <TableCell className="text-right text-red-600 font-semibold">{formatEuro(f.residuo)}</TableCell>
                        <TableCell>
                          <Badge className={statoInvoiceBadgeColor(f.stato)}>
                            {statoInvoiceLabel(f.stato)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Tariffe personalizzate */}
        <TabsContent value="tariffe" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3 pb-3">
              <div>
                <CardTitle>Tariffe specifiche per questo cliente</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Le tariffe concordate qui hanno priorità sul tariffario generale dello studio per tutte le attività registrate su questo cliente.
                </p>
              </div>
              <Button size="sm" onClick={apriNuovaTariffa}>
                <Plus className="h-4 w-4 mr-1.5" /> Nuova Tariffa Concordata
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {!azienda.priceRules || azienda.priceRules.length === 0 ? (
                <p className="text-sm text-gray-500 py-12 text-center">
                  Nessuna tariffa personalizzata: vengono applicate le tariffe generali dello studio.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 text-xs">
                      <TableHead>Codice</TableHead>
                      <TableHead>Servizio</TableHead>
                      <TableHead className="text-right">Prezzo Base Studio</TableHead>
                      <TableHead className="text-right">Tariffa Concordata</TableHead>
                      <TableHead>Validità</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {azienda.priceRules.map((pr: any) => (
                      <TableRow key={pr.id} className="hover:bg-gray-50">
                        <TableCell className="font-mono text-xs font-semibold text-blue-700">
                          {pr.service?.codice}
                        </TableCell>
                        <TableCell className="font-medium text-gray-900 text-sm">
                          {pr.service?.descrizione}
                        </TableCell>
                        <TableCell className="text-right text-gray-400 text-sm">
                          {pr.service?.prezzoBase != null
                            ? formatEuro(pr.service.prezzoBase)
                            : pr.service?.tariffaOraria
                            ? `${formatEuro(pr.service.tariffaOraria)}/ora`
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right font-bold text-blue-700 text-sm">
                          {formatEuro(pr.prezzoUnitario ?? pr.prezzo)}
                        </TableCell>
                        <TableCell className="text-xs text-gray-500">
                          Dal {formatData(pr.validaDal)} {pr.validaAl ? `al ${formatData(pr.validaAl)}` : '(senza scadenza)'}
                        </TableCell>
                        <TableCell className="text-xs text-gray-400">
                          {pr.note || '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2 text-blue-600 hover:text-blue-800"
                              onClick={() => apriModificaTariffa(pr)}
                              title="Modifica tariffa concordata"
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" /> Modifica
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
                              onClick={() => handleEliminaTariffa(pr)}
                              title="Elimina tariffa concordata"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Documenti */}
        <TabsContent value="documenti">
          <Card>
            <CardHeader>
              <CardTitle>Documenti del Cliente</CardTitle>
              <p className="text-sm text-gray-500 mt-0.5">
                Carte d'identità, passaporti, visure camerali e altri documenti.
                I file sono conservati in modo protetto e consultabili in qualsiasi momento.
              </p>
            </CardHeader>
            <CardContent>
              <DocumentiAzienda aziendaId={aziendaId} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Antiriciclaggio & Privacy */}
        <TabsContent value="antiriciclaggio">
          <div className="space-y-6">
            {/* Box Riepilogo e Azioni Rapide */}
            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-5 rounded-xl shadow-sm border border-slate-800">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="font-semibold text-lg flex items-center gap-2 text-white">
                      <ShieldCheck className="h-5 w-5 text-emerald-400" />
                      Fascicolo Antiriciclaggio &amp; Privacy (D.Lgs. 231/2007 - GDPR)
                    </span>
                    <Badge variant="outline" className="border-indigo-400 text-indigo-200 text-xs">
                      Settore: {form.settoreAttivita || 'CONTABILITA'}
                    </Badge>
                    <Badge
                      className={`text-xs ${
                        form.antiriciclaggioObbligo
                          ? 'bg-emerald-600/90 text-white'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {form.antiriciclaggioObbligo ? 'Soggetto Obbligato' : 'Escluso / CAF'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                    Conforme alle Regole Tecniche CNDCEC. Monitoraggio documento d'identità, titolare effettivo,
                    profilo di rischio professionale e conformità all'informativa privacy GDPR per lo Studio.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    onClick={eseguiAutoCompilazioneCNDCEC}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm"
                    title="Calcola automaticamente i parametri di rischio CNDCEC e compila il fascicolo senza NotebookLM"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-300" />
                    Valutazione Automatica CNDCEC
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpenAntiriciclaggioModal(true)}
                    className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
                  >
                    <ShieldCheck className="h-4 w-4 mr-1.5 text-emerald-400" />
                    Fascicolo Guidato
                  </Button>
                </div>
              </div>

              {/* Badges Stato Normativo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800/80">
                {/* Stato Documento Identità */}
                <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/60">
                  <span className="text-[11px] text-slate-400 uppercase tracking-wide block font-semibold mb-1">
                    Documento d'Identità
                  </span>
                  {(() => {
                    const dataScad = form.documentoScadenza ? new Date(form.documentoScadenza) : null
                    const diffDays = dataScad ? Math.ceil((dataScad.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null
                    if (!form.documentoNumero || !dataScad) {
                      return <span className="text-xs font-semibold text-amber-300">⚪ Da caricare / registrare</span>
                    }
                    if (diffDays! < 0) {
                      return <span className="text-xs font-semibold text-rose-400">🔴 Scaduto il {dataScad.toLocaleDateString('it-IT')}</span>
                    }
                    if (diffDays! <= 60) {
                      return <span className="text-xs font-semibold text-amber-400">🟡 In scadenza ({diffDays} gg)</span>
                    }
                    return <span className="text-xs font-semibold text-emerald-400">🟢 Valido fino al {dataScad.toLocaleDateString('it-IT')}</span>
                  })()}
                  <span className="text-[11px] text-slate-300 block mt-1">
                    {form.documentoTipo === 'PASSAPORTO' ? 'Passaporto' : form.documentoTipo === 'PATENTE' ? 'Patente' : "Carta d'Identità"}: {form.documentoNumero || 'Non impostato'}
                  </span>
                </div>

                {/* Profilo Rischio CNDCEC */}
                <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/60">
                  <span className="text-[11px] text-slate-400 uppercase tracking-wide block font-semibold mb-1">
                    Rischio CNDCEC Adeguata Verifica
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded ${
                        form.antiriciclaggioRischio === 'ALTO'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : form.antiriciclaggioRischio === 'MEDIO'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {form.antiriciclaggioRischio || 'BASSO'} (Punti: {form.antiriciclaggioPunteggio || 15})
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-300 block mt-1">
                    PEP: {form.antiriciclaggioPep ? '⚠️ Persona Esposta Politicamente' : 'No'}
                  </span>
                </div>

                {/* Privacy GDPR */}
                <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/60">
                  <span className="text-[11px] text-slate-400 uppercase tracking-wide block font-semibold mb-1">
                    Privacy GDPR (Reg. UE 2016/679)
                  </span>
                  <span className={`text-xs font-semibold ${form.privacyFirmata ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {form.privacyFirmata ? '🟢 Informativa firmata e archiviata' : '🟡 Informativa da sottoscrivere'}
                  </span>
                  <span className="text-[11px] text-slate-300 block mt-1">
                    {form.privacyData ? `Data firma: ${new Date(form.privacyData).toLocaleDateString('it-IT')}` : 'Nessuna data di firma registrata'}
                  </span>
                </div>
              </div>

              {/* Bottoni Download PDF Ufficiali Studio Tuzio */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2 flex-wrap">
                <span className="text-xs text-slate-400 font-semibold mr-1">Scarica Documenti Conformi:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=mandato`, '_blank')}
                  className="bg-amber-600 hover:bg-amber-500 text-white border-amber-500 text-xs font-bold"
                  title="Stampa Lettera d'Incarico specifica corrispondente al servizio scelto per il cliente"
                >
                  <Printer className="h-3.5 w-3.5 mr-1" />
                  Lettera d&apos;Incarico PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=f24`, '_blank')}
                  className="bg-slate-800 hover:bg-slate-700 text-white border-slate-600 text-xs"
                  title="Stampa Allegato A Delega F24 Entratel"
                >
                  <FileDown className="h-3.5 w-3.5 mr-1 text-teal-400" />
                  Allegato A (F24) PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=dichiarazione`, '_blank')}
                  className="bg-slate-800 hover:bg-slate-700 text-white border-slate-600 text-xs"
                >
                  <FileDown className="h-3.5 w-3.5 mr-1 text-blue-400" />
                  Dichiarazione Cliente (Art. 22) PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=privacy`, '_blank')}
                  className="bg-slate-800 hover:bg-slate-700 text-white border-slate-600 text-xs"
                >
                  <FileDown className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                  Informativa Privacy PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=valutazione`, '_blank')}
                  className="bg-slate-800 hover:bg-slate-700 text-white border-slate-600 text-xs"
                >
                  <FileDown className="h-3.5 w-3.5 mr-1 text-purple-400" />
                  Valutazione Rischio CNDCEC PDF
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=mandato`, '_blank')
                    setTimeout(() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=dichiarazione`, '_blank'), 300)
                    setTimeout(() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=privacy`, '_blank'), 600)
                    setTimeout(() => window.open(`/api/antiriciclaggio/${aziendaId}/pdf?tipo=valutazione`, '_blank'), 900)
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  title="Stampa istantaneamente la Lettera d'Incarico corretta e tutti i documenti conformi da far firmare"
                >
                  <FileText className="h-3.5 w-3.5 mr-1" />
                  Stampa Kit Completo
                </Button>
              </div>
            </div>

            {/* Form Modifica Dati Antiriciclaggio & Privacy */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Dati di Identificazione e Fascicolo Professionale
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* 1. Settore e Obbligo */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="settoreAttivita">Settore Attività per lo Studio *</Label>
                    <Select
                      value={form.settoreAttivita}
                      onValueChange={(v) => {
                        let prest = form.antiriciclaggioPrestazione
                        if (v === 'PAGHE') {
                          prest = 'Consulenza del lavoro, elaborazione buste paga e Libro Unico del Lavoro (LUL)'
                        } else if (v === 'FORFETTARI') {
                          prest = 'Assistenza e consulenza fiscale in regime forfetario (L. 190/2014)'
                        } else if (v === 'OCCASIONALI') {
                          prest = 'Gestione rapporti di lavoro autonomo occasionale e contrattualistica'
                        } else if (v === 'SEMPLIFICATA') {
                          prest = 'Tenuta contabilità semplificata e adempimenti fiscali periodici'
                        } else if (v === 'CONTABILITA') {
                          prest = 'Tenuta contabilità generale, bilancio e adempimenti fiscali periodici'
                        } else if (v === 'CAF') {
                          prest = 'Dichiarazioni dei redditi persone fisiche, modello 730 e pratiche CAF'
                        }
                        setForm({ ...form, settoreAttivita: v, antiriciclaggioPrestazione: prest })
                      }}
                    >
                      <SelectTrigger id="settoreAttivita">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CONTABILITA">📊 CONTABILITÀ (Ordinaria / Ditte e Società)</SelectItem>
                        <SelectItem value="FORFETTARI">💼 FORFETTARIO (Regime Forfettario)</SelectItem>
                        <SelectItem value="PAGHE">👥 PAGHE (Consulenza del lavoro &amp; Buste Paga)</SelectItem>
                        <SelectItem value="OCCASIONALI">🤝 OCCASIONALE (Rapporti di Lavoro Occasionali CPO)</SelectItem>
                        <SelectItem value="CAF">🧾 CAF (Dichiarazioni e Privati)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor="antiriciclaggioPrestazione">Natura della Prestazione Professionale</Label>
                    <Input
                      id="antiriciclaggioPrestazione"
                      value={form.antiriciclaggioPrestazione}
                      onChange={(e) => setForm({ ...form, antiriciclaggioPrestazione: e.target.value })}
                      placeholder="es. Tenuta contabilità ordinaria, bilancio e adempimenti fiscali"
                    />
                  </div>

                  <div className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.antiriciclaggioObbligo}
                        onChange={(e) => setForm({ ...form, antiriciclaggioObbligo: e.target.checked })}
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-900 block">
                          Soggetto sottoposto agli obblighi di Adeguata Verifica Antiriciclaggio (D.Lgs. 231/2007)
                        </span>
                        <span className="text-[11px] text-gray-600">
                          Attivo di default per tutti i clienti con Partita IVA (società e ditte individuali). Deseleziona per escludere clienti privati CAF che non svolgono attività d&apos;impresa.
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                <Separator />

                {/* 2. Legale Rappresentante */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 mb-3">
                    Legale Rappresentante / Soggetto Identificato
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="legaleRappresentante">Nome e Cognome Rappresentante</Label>
                      <Input
                        id="legaleRappresentante"
                        value={form.legaleRappresentante}
                        onChange={(e) => setForm({ ...form, legaleRappresentante: e.target.value })}
                        placeholder="es. Mario Rossi"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="cfRappresentante">Codice Fiscale Rappresentante</Label>
                      <Input
                        id="cfRappresentante"
                        value={form.cfRappresentante}
                        onChange={(e) => setForm({ ...form, cfRappresentante: e.target.value.toUpperCase() })}
                        placeholder="es. RSSMRA80A01H501Z"
                        maxLength={16}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="dataNascitaRappr">Data di Nascita</Label>
                      <Input
                        id="dataNascitaRappr"
                        type="date"
                        value={form.dataNascitaRappr}
                        onChange={(e) => setForm({ ...form, dataNascitaRappr: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1.5">
                      <Label htmlFor="luogoNascitaRappr">Luogo di Nascita (Comune e Prov.)</Label>
                      <Input
                        id="luogoNascitaRappr"
                        value={form.luogoNascitaRappr}
                        onChange={(e) => setForm({ ...form, luogoNascitaRappr: e.target.value })}
                        placeholder="es. Reggio nell'Emilia (RE)"
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* 3. Documento d'Identità */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Documento di Riconoscimento (Monitoraggio Scadenze)
                    </h4>
                    {form.documentoScadenza && (
                      <span className="text-xs text-gray-500">
                        Scadenza inserita: <strong>{new Date(form.documentoScadenza).toLocaleDateString('it-IT')}</strong>
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="documentoTipo">Tipo Documento</Label>
                      <Select
                        value={form.documentoTipo}
                        onValueChange={(v) => setForm({ ...form, documentoTipo: v })}
                      >
                        <SelectTrigger id="documentoTipo">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CARTA_IDENTITA">Carta d'Identità</SelectItem>
                          <SelectItem value="PASSAPORTO">Passaporto</SelectItem>
                          <SelectItem value="PATENTE">Patente di Guida</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="documentoNumero">Numero Documento *</Label>
                      <Input
                        id="documentoNumero"
                        value={form.documentoNumero}
                        onChange={(e) => setForm({ ...form, documentoNumero: e.target.value.toUpperCase() })}
                        placeholder="es. CA12345AA"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="documentoRilasciatoDa">Rilasciato da</Label>
                      <Input
                        id="documentoRilasciatoDa"
                        value={form.documentoRilasciatoDa}
                        onChange={(e) => setForm({ ...form, documentoRilasciatoDa: e.target.value })}
                        placeholder="es. Comune di Reggio Emilia"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="documentoDataRilascio">Data Rilascio</Label>
                      <Input
                        id="documentoDataRilascio"
                        type="date"
                        value={form.documentoDataRilascio}
                        onChange={(e) => setForm({ ...form, documentoDataRilascio: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="documentoScadenza">Data di Scadenza *</Label>
                      <Input
                        id="documentoScadenza"
                        type="date"
                        value={form.documentoScadenza}
                        onChange={(e) => setForm({ ...form, documentoScadenza: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* 4. Titolare Effettivo e Rischio CNDCEC */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 mb-3">
                    Titolare Effettivo e Valutazione del Rischio
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="antiriciclaggioTitolareEffettivo">Titolare Effettivo</Label>
                      <Input
                        id="antiriciclaggioTitolareEffettivo"
                        value={form.antiriciclaggioTitolareEffettivo}
                        onChange={(e) => setForm({ ...form, antiriciclaggioTitolareEffettivo: e.target.value })}
                        placeholder="Se persona giuridica, indicare socio di controllo"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="antiriciclaggioCfTitolareEffettivo">Codice Fiscale Titolare Effettivo</Label>
                      <Input
                        id="antiriciclaggioCfTitolareEffettivo"
                        value={form.antiriciclaggioCfTitolareEffettivo}
                        onChange={(e) => setForm({ ...form, antiriciclaggioCfTitolareEffettivo: e.target.value.toUpperCase() })}
                        placeholder="CF 16 caratteri"
                        maxLength={16}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="antiriciclaggioRischio">Classe Rischio CNDCEC</Label>
                      <Select
                        value={form.antiriciclaggioRischio}
                        onValueChange={(v) => {
                          const punteggio = v === 'ALTO' ? 38 : v === 'MEDIO' ? 26 : 15
                          setForm({ ...form, antiriciclaggioRischio: v, antiriciclaggioPunteggio: punteggio })
                        }}
                      >
                        <SelectTrigger id="antiriciclaggioRischio">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BASSO">🟢 BASSO (Revisione ogni 36 mesi)</SelectItem>
                          <SelectItem value="MEDIO">🟡 MEDIO (Revisione ogni 24 mesi)</SelectItem>
                          <SelectItem value="ALTO">🔴 ALTO (Revisione ogni 12 mesi)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.antiriciclaggioPep}
                          onChange={(e) => setForm({ ...form, antiriciclaggioPep: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs font-semibold text-gray-800">
                          Il cliente o il titolare effettivo è una Persona Esposta Politicamente (PEP) ai sensi dell'art. 1 comma 2 lett. dd) D.Lgs. 231/2007
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* 5. Privacy GDPR */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 mb-3">
                    Privacy e Consenso al Trattamento Dati (GDPR Reg. UE 2016/679)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.privacyFirmata}
                          onChange={(e) => {
                            const firmata = e.target.checked
                            setForm({
                              ...form,
                              privacyFirmata: firmata,
                              privacyData: firmata && !form.privacyData ? new Date().toISOString().split('T')[0] : form.privacyData,
                            })
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-semibold text-gray-800">
                          Informativa e modulo di consenso al trattamento dati personali firmati dal cliente
                        </span>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="privacyData">Data Sottoscrizione Privacy</Label>
                      <Input
                        id="privacyData"
                        type="date"
                        value={form.privacyData}
                        onChange={(e) => setForm({ ...form, privacyData: e.target.value })}
                        disabled={!form.privacyFirmata}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <Button onClick={handleSalva} disabled={salvando} className="bg-emerald-600 hover:bg-emerald-700">
                    {salvando ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Salvataggio...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" /> Salva Modifiche Antiriciclaggio &amp; Privacy
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB: Contabilità (visibile se il cliente ha Partita IVA) */}
        {Boolean(form.partitaIva || azienda?.partitaIva) && (
          <TabsContent value="contabilita">
            <AziendaContabilitaTab
              aziendaId={aziendaId}
              aziendaNome={azienda?.ragioneSociale || form.ragioneSociale}
              partitaIva={form.partitaIva || azienda?.partitaIva}
              regimeContabile={form.regimeContabile}
              periodicitaIva={form.periodicitaIva}
              codiceAteco={form.codiceAteco}
              onDatiAggiornati={caricaTutto}
            />
          </TabsContent>
        )}

        {/* TAB: Paghe & Dipendenti (Anagrafiche, Scadenze Tempo Determinato, XML UNILAV, Lettera Assunzione + Trasparenza + Privacy) */}
        <TabsContent value="paghe">
          <AziendaPagheTab
            aziendaId={aziendaId}
            aziendaNome={azienda?.ragioneSociale || form.ragioneSociale}
          />
        </TabsContent>
      </Tabs>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: Nuova / Modifica Tariffa Concordata Cliente
         ───────────────────────────────────────────────────────────── */}
      <Dialog open={openTariffaModal} onOpenChange={setOpenTariffaModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {tariffaInModifica ? 'Modifica Tariffa Concordata' : 'Nuova Tariffa per il Cliente'}
            </DialogTitle>
            <DialogDescription>
              Definisci un compenso personalizzato per {azienda?.ragioneSociale}. Questa tariffa avrà la priorità rispetto al tariffario standard.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="tc-servizio">Prestazione *</Label>
              <Select
                value={formTariffa.serviceId}
                onValueChange={(v) => {
                  const s = serviziDisponibili.find((x) => x.id === v)
                  setFormTariffa({
                    ...formTariffa,
                    serviceId: v,
                    prezzoUnitario: s?.prezzoBase ? String(s.prezzoBase) : s?.tariffaOraria ? String(s.tariffaOraria) : formTariffa.prezzoUnitario,
                  })
                }}
                disabled={!!tariffaInModifica}
              >
                <SelectTrigger id="tc-servizio">
                  <SelectValue placeholder="Seleziona prestazione..." />
                </SelectTrigger>
                <SelectContent>
                  {serviziDisponibili.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.codice} — {s.descrizione} ({s.prezzoBase != null ? formatEuro(s.prezzoBase) : s.tariffaOraria ? `${formatEuro(s.tariffaOraria)}/h` : s.unita})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tc-prezzo">Compenso Concordato (€) *</Label>
              <Input
                id="tc-prezzo"
                type="number"
                step="0.01"
                placeholder="es. 70.00"
                value={formTariffa.prezzoUnitario}
                onChange={(e) => setFormTariffa({ ...formTariffa, prezzoUnitario: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tc-validaDal">Valida dal</Label>
                <Input
                  id="tc-validaDal"
                  type="date"
                  value={formTariffa.validaDal}
                  onChange={(e) => setFormTariffa({ ...formTariffa, validaDal: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tc-validaAl">Valida al (opzionale)</Label>
                <Input
                  id="tc-validaAl"
                  type="date"
                  value={formTariffa.validaAl}
                  onChange={(e) => setFormTariffa({ ...formTariffa, validaAl: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tc-note">Note / Riferimento accordo</Label>
              <Input
                id="tc-note"
                placeholder="es. Accordo forfettario 2026, sconto volume..."
                value={formTariffa.note}
                onChange={(e) => setFormTariffa({ ...formTariffa, note: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenTariffaModal(false)}>
              Annulla
            </Button>
            <Button onClick={handleSalvaTariffa} disabled={salvandoTariffa || !formTariffa.serviceId}>
              {salvandoTariffa ? 'Salvataggio...' : tariffaInModifica ? 'Salva Modifiche' : 'Aggiungi Tariffa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Antiriciclaggio & Privacy CNDCEC Guidata */}
      <AntiriciclaggioDettaglioModal
        aziendaId={aziendaId}
        open={openAntiriciclaggioModal}
        onOpenChange={setOpenAntiriciclaggioModal}
        onSuccess={caricaTutto}
      />
    </div>
  )
}
