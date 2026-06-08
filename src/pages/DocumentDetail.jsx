import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { 
  ArrowLeft, FileText, Calendar, DollarSign, 
  Scale, Loader2, Sparkles, ExternalLink, Send, Globe
} from "lucide-react";
import JurisdictionSelector, { JURISDICTIONS } from "../components/JurisdictionSelector";
import DelegateModal from "../components/DelegateModal";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PriorityBadge from "../components/PriorityBadge";
import LegalRelevanceBadge from "../components/LegalRelevanceBadge";
import TriageResultView from "../components/TriageResultView";
import moment from "moment";

const statusLabels = {
  new: "Nový",
  processing: "Zpracovává se",
  analyzed: "Analyzován",
  resolved: "Vyřešen",
  archived: "Archivován",
};

export default function DocumentDetail() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [showDelegate, setShowDelegate] = useState(false);
  const [jurisdiction, setJurisdiction] = useState("CZ");
  const [jurisdictionContext, setJurisdictionContext] = useState("");
  const [loadingJurCtx, setLoadingJurCtx] = useState(false);

  useEffect(() => {
    loadDocument();
  }, [id]);

  const loadDocument = async () => {
    setLoading(true);
    const docs = await base44.entities.Document.filter({ id });
    if (docs.length > 0) {
      setDoc(docs[0]);
      setJurisdiction(docs[0].jurisdiction || "CZ");
    }
    setLoading(false);
  };

  const changeJurisdiction = async (jur) => {
    setJurisdiction(jur);
    await base44.entities.Document.update(doc.id, { jurisdiction: jur });
    setDoc(prev => ({ ...prev, jurisdiction: jur }));
    // Pre-fetch jurisdiction context for AM
    if (jur === "AM" && doc.summary) {
      setLoadingJurCtx(true);
      const res = await base44.functions.invoke("fetchArmenianLaw", { query: doc.summary });
      setJurisdictionContext(res.data?.content || "");
      setLoadingJurCtx(false);
    } else {
      setJurisdictionContext("");
    }
  };

  const runAnalysis = async () => {
    if (!doc) return;
    setAnalyzing(true);

    const jurInfo = JURISDICTIONS.find(j => j.id === jurisdiction);
    const jurLabel = jurInfo ? `${jurInfo.flag} ${jurInfo.label}` : jurisdiction;

    // Load DACH credentials if needed
    let rechtsContext = "";
    if (jurisdiction === "DACH") {
      const settings = await base44.entities.LegalSettings.filter({ key: "rechtsgpt_credentials" });
      if (settings.length > 0 && settings[0].value?.api_key) {
        const res = await base44.functions.invoke("queryRechtsGPT", {
          query: `${doc.title}: ${doc.summary || ""}`,
          api_key: settings[0].value.api_key,
        });
        rechtsContext = res.data?.content ? `\n\n## Kontext z RechtsGPT (DACH):\n${res.data.content}` : "";
      }
    }

    const jurContext = jurisdiction === "AM" && jurisdictionContext
      ? `\n\n## Kontext z ARLIS.am (Arménie):\n${jurisdictionContext}`
      : rechtsContext;

    const prompt = `Jsi LEGAL AI. Proveď kompletní právní analýzu tohoto dokumentu podle práva jurisdikce: **${jurLabel}**.

V analýze se STRIKTNĚ řiď právem a předpisy platného v jurisdikci ${jurLabel}. Cituj konkrétní zákony, paragrafy a právní normy platné v této jurisdikci.${jurContext}

Název: ${doc.title}
Typ: ${doc.document_type}
Od: ${doc.sender || "Neznámý"}
Shrnutí: ${doc.summary || "Není k dispozici"}
Lhůta: ${doc.deadline || "Není uvedena"}
Částka: ${doc.amount ? `${doc.amount} ${doc.currency}` : "Není uvedena"}

Postup:
KROK 1: IDENTIFIKACE
KROK 2: DOPLŇUJÍCÍ OTÁZKY (pokud nutné)
KROK 3: PRÁVNÍ ANALÝZA podle ${jurLabel} (shrnutí, kvalifikace, analýza pozice, lhůty, doporučený postup, hodnocení rizik)
KROK 4: NÁVRH REAKCE / DOKUMENTU`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      file_urls: doc.file_url ? [doc.file_url] : undefined,
      model: "claude_sonnet_4_6",
    });

    await base44.entities.Document.update(doc.id, {
      ai_analysis: response,
      status: "analyzed",
      jurisdiction,
    });

    setDoc({ ...doc, ai_analysis: response, status: "analyzed", jurisdiction });
    setAnalyzing(false);
  };

  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [draftType, setDraftType] = useState("auto");

  const generateDraft = async () => {
    if (!doc) return;
    setGeneratingDraft(true);

    const typeMap = {
      auto: "Automaticky vyber nejvhodnější typ reakce",
      odpoved: "Formální odpověď / vyjádření",
      odvolani: "Odvolání proti rozhodnutí",
      odpor: "Odpor proti platebnímu rozkazu",
      reklamace: "Reklamace / stížnost",
      predžalobni: "Předžalobní výzva",
      namitky: "Námitky",
      email: "Neformální email odpověď",
      smlouva: "Návrh / připomínky ke smlouvě",
    };

    const prompt = `Jsi zkušený český advokát. Na základě níže uvedeného dokumentu sestav profesionální návrh reakce / odpovědi.

Dokument:
- Název: ${doc.title}
- Typ: ${doc.document_type || "Neznámý"}
- Od: ${doc.sender || "Neznámý"}
- Shrnutí: ${doc.summary || ""}
- Lhůta: ${doc.deadline || "Není uvedena"}
- Částka: ${doc.amount ? `${doc.amount} ${doc.currency || "CZK"}` : "Není"}
- Právní kategorie: ${doc.legal_relevance || "Neuvedeno"}
- Priorita: ${doc.priority || "Neuvedena"}
${doc.ai_analysis ? `\nExistující analýza:\n${doc.ai_analysis.substring(0, 1000)}` : ""}

Požadovaný typ reakce: ${typeMap[draftType] || typeMap.auto}

Vygeneruj kompletní, profesionální text reakce ve formátu markdown. Zahrň:
1. Záhlaví s datem a adresátem (doplň [JMÉNO KLIENTA] kde je potřeba)
2. Věc / předmět
3. Samotný text reakce s právními argumenty a odvoláním na příslušné paragrafy
4. Závěr a podpis [JMÉNO ADVOKÁTA]
5. Přílohy (pokud relevantní)

Text musí být formálně správný, přesvědčivý a připravený k odeslání po doplnění osobních údajů.`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      file_urls: doc.file_url ? [doc.file_url] : undefined,
      model: "claude_sonnet_4_6",
    });

    await base44.entities.Document.update(doc.id, { ai_response_draft: response });
    setDoc({ ...doc, ai_response_draft: response });
    setGeneratingDraft(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Dokument nenalezen.</p>
        <Link to="/documents">
          <Button variant="ghost" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Zpět na dokumenty
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link to="/documents" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Zpět na dokumenty
      </Link>

      {/* Header */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-2xl">
                {doc.document_type === "DATOVKA" ? "📨" : doc.document_type === "EMAIL" ? "✉️" : doc.document_type === "FAKTURA" ? "🧾" : "📄"}
              </span>
              <h1 className="font-serif text-2xl font-bold">{doc.title}</h1>
            </div>
            <div className="flex items-center flex-wrap gap-2">
              {doc.priority && <PriorityBadge priority={doc.priority} />}
              {doc.legal_relevance && <LegalRelevanceBadge relevance={doc.legal_relevance} />}
              <span className="text-xs bg-muted px-2.5 py-1 rounded-md text-muted-foreground">
                {statusLabels[doc.status] || doc.status}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            {doc.file_url && (
              <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-4 h-4 mr-1.5" /> Otevřít soubor
                </Button>
              </a>
            )}
            <Button variant="outline" size="sm" onClick={() => setShowDelegate(true)}>
              <Send className="w-4 h-4 mr-1.5" /> Delegovat
            </Button>
            <Button onClick={runAnalysis} disabled={analyzing} size="sm">
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Analyzuji...
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4 mr-1.5" /> Právní analýza
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Jurisdiction selector */}
        <div className="mt-5 pt-4 border-t border-border">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Jurisdikce pro analýzu</span>
            {loadingJurCtx && <span className="text-xs text-blue-500 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Načítám právní kontext...</span>}
          </div>
          <JurisdictionSelector value={jurisdiction} onChange={changeJurisdiction} compact />
          {jurisdiction === "AM" && jurisdictionContext && (
            <p className="text-xs text-green-600 mt-1.5">✓ Právní kontext z ARLIS.am načten</p>
          )}
          {jurisdiction === "DACH" && (
            <p className="text-xs text-muted-foreground mt-1.5">Nastavte API klíč RechtsGPT v <a href="/legal-settings" className="text-blue-500 hover:underline">Nastavení databází</a></p>
          )}
          {jurisdiction === "CZ" && (
            <p className="text-xs text-muted-foreground mt-1.5">ASPI přihlašovací údaje: <a href="/legal-settings" className="text-blue-500 hover:underline">Nastavení databází</a></p>
          )}
        </div>

        {/* Meta info */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-4 border-t border-border">
          {doc.sender && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Odesílatel</p>
              <p className="text-sm font-medium">{doc.sender}</p>
            </div>
          )}
          {doc.deadline && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Lhůta</p>
              <p className="text-sm font-medium flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {moment(doc.deadline).format("DD.MM.YYYY")}
              </p>
            </div>
          )}
          {doc.amount > 0 && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Částka</p>
              <p className="text-sm font-medium flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                {doc.amount.toLocaleString("cs-CZ")} {doc.currency || "CZK"}
              </p>
            </div>
          )}
          <div>
            <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Vytvořeno</p>
            <p className="text-sm font-medium">{moment(doc.created_date).format("DD.MM.YYYY HH:mm")}</p>
          </div>
        </div>
      </div>

      {/* Content Tabs */}
      <Tabs defaultValue={doc.ai_analysis ? "analysis" : "summary"} className="space-y-0">
        <TabsList>
          <TabsTrigger value="summary">Shrnutí</TabsTrigger>
          <TabsTrigger value="analysis">Právní analýza</TabsTrigger>
          <TabsTrigger value="draft">Návrh reakce</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="mt-4">
          <div className="bg-card rounded-xl border border-border p-6">
            {doc.summary ? (
              <p className="text-sm text-muted-foreground leading-relaxed">{doc.summary}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">Shrnutí není k dispozici.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="mt-4">
          <div className="bg-card rounded-xl border border-border p-6 md:p-8">
            {analyzing ? (
              <div className="text-center py-12">
                <div className="relative inline-block mb-4">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                  <Sparkles className="w-4 h-4 text-yellow-500 absolute -top-0.5 -right-0.5 animate-pulse" />
                </div>
                <p className="text-sm text-muted-foreground">Probíhá právní analýza...</p>
              </div>
            ) : doc.ai_analysis ? (
              <TriageResultView markdown={doc.ai_analysis} />
            ) : (
              <div className="text-center py-12">
                <Scale className="w-10 h-10 mx-auto text-muted-foreground/20 mb-4" />
                <p className="text-sm text-muted-foreground mb-4">
                  Právní analýza zatím nebyla provedena.
                </p>
                <Button onClick={runAnalysis}>
                  <Scale className="w-4 h-4 mr-2" /> Spustit právní analýzu
                </Button>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="draft" className="mt-4">
          <div className="bg-card rounded-xl border border-border p-6 md:p-8 space-y-4">
            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={draftType}
                onChange={(e) => setDraftType(e.target.value)}
                className="flex-1 text-sm border border-input rounded-lg px-3 py-2 bg-background focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="auto">🤖 Automatická volba</option>
                <option value="odpoved">📄 Formální odpověď / vyjádření</option>
                <option value="odvolani">⚖️ Odvolání proti rozhodnutí</option>
                <option value="odpor">🛡️ Odpor proti platebnímu rozkazu</option>
                <option value="reklamace">📢 Reklamace / stížnost</option>
                <option value="predžalobni">⚡ Předžalobní výzva</option>
                <option value="namitky">✋ Námitky</option>
                <option value="email">✉️ Email odpověď</option>
                <option value="smlouva">📑 Připomínky ke smlouvě</option>
              </select>
              <Button onClick={generateDraft} disabled={generatingDraft} size="sm" className="whitespace-nowrap">
                {generatingDraft ? (
                  <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Generuji...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-1.5" /> Vygenerovat návrh</>
                )}
              </Button>
            </div>

            {/* Draft content */}
            {generatingDraft ? (
              <div className="text-center py-12">
                <div className="relative inline-block mb-4">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                  <Sparkles className="w-4 h-4 text-yellow-500 absolute -top-0.5 -right-0.5 animate-pulse" />
                </div>
                <p className="text-sm text-muted-foreground">AI sestavuje návrh reakce...</p>
              </div>
            ) : doc.ai_response_draft ? (
              <div>
                <div className="flex justify-end mb-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigator.clipboard.writeText(doc.ai_response_draft)}
                  >
                    📋 Kopírovat text
                  </Button>
                </div>
                <div className="bg-muted/30 rounded-xl border border-border p-6">
                  <TriageResultView markdown={doc.ai_response_draft} />
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Sparkles className="w-10 h-10 mx-auto text-muted-foreground/20 mb-4" />
                <p className="text-sm text-muted-foreground mb-2">Vyberte typ reakce a klikněte na Vygenerovat návrh.</p>
                <p className="text-xs text-muted-foreground">AI sestaví profesionální text připravený k odeslání.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
      {showDelegate && (
        <DelegateModal
          document={doc}
          onClose={() => setShowDelegate(false)}
          onDelegated={() => setShowDelegate(false)}
        />
      )}
    </div>
  );
}