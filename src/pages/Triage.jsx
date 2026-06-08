import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { FileSearch, Loader2, Sparkles } from "lucide-react";
import FileUploader from "../components/FileUploader";
import TriageResultView from "../components/TriageResultView";

const TRIAGE_PROMPT = `Jsi LEGAL AI – pokročilý právní a administrativní asistent s odborností zkušeného advokáta specializujícího se na české a evropské právo.

Provedl jsi třídění (triage) nahraných dokumentů. Na základě obsahu dokumentů:

1. Rozpoznej automaticky typ dokumentu:
- DATOVKA – datové zprávy
- EMAIL – emailová korespondence  
- FAKTURA – faktury, dobropisy, zálohové faktury

2. Přiřaď prioritu:
🔴 URGENT+DŮLEŽITÉ (řešit ihned): Právní lhůty do 7 dnů, faktury po splatnosti nebo splatné do 3 dnů, soudní výzvy, platební rozkazy, exekuce, FÚ výzvy, margin calls, insolvenční návrhy, předžalobní výzvy
🟠 DŮLEŽITÉ (naplánovat): Lhůty do 30 dnů, faktury nad 50 000 Kč, smlouvy k podpisu/revizi, kontroly úřadů, daňové povinnosti
🟡 URGENTNÍ méně důležité (delegovat): Odpovědi klientům do 48h, menší provozní záležitosti, rutinní administrativa
🟢 NÍZKÁ PRIORITA (odložit): Info zprávy, reklama, newslettery, potvrzení, statistiky

3. Právní relevance:
⚖️ SOUD, 🏛️ ÚŘAD, 💰 DAŇ, 📋 SMLOUVA, 🔒 EXEKUCE, 💼 INSOLVENCE, ℹ️ INFO, ⚠️ PRÁVNÍ RIZIKO

4. Výstupní formát:
Pro KAŽDOU kategorii (DATOVKA, EMAIL, FAKTURA) vytvoř SAMOSTATNOU TABULKU s: Priorita | Od | Předmět | Právní relevance | Lhůta | Částka | Doporučení

Poté doplň:
### 🚨 TOP 5 – ŘEŠIT IHNED
### ⚖️ PRÁVNÍ UPOZORNĚNÍ  
### 📊 SOUHRNNÁ STATISTIKA
### ✅ TODO LIST (🔴 IHNED / 🟠 TENTO TÝDEN / 🟡 DELEGOVAT)

Pokud je nahraných dokumentů málo nebo nemůžeš plně rozpoznat obsah, uveď co nejvíce informací a označ nejistoty.`;

export default function Triage() {
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const handleFilesUploaded = async (files) => {
    setUploadedFiles(files);
    setAnalyzing(true);
    setUploading(false);

    const fileUrls = files.map((f) => f.url);
    const fileNames = files.map((f) => f.name).join(", ");

    // Call LLM with uploaded files
    const response = await base44.integrations.Core.InvokeLLM({
      prompt: `${TRIAGE_PROMPT}\n\nNahráno ${files.length} dokumentů: ${fileNames}\n\nProveď kompletní třídění.`,
      file_urls: fileUrls,
      model: "claude_sonnet_4_6",
    });

    setResult(response);

    // Save triage session
    const session = await base44.entities.TriageSession.create({
      name: `Třídění ${new Date().toLocaleDateString("cs-CZ")} (${files.length} dok.)`,
      total_documents: files.length,
      ai_summary: response,
      status: "completed",
    });

    // Parse and save individual documents from the analysis
    const docData = await base44.integrations.Core.InvokeLLM({
      prompt: `Na základě této triage analýzy, extrahuj strukturovaná data o každém dokumentu. Pro každý dokument vrať: title, document_type (DATOVKA/EMAIL/FAKTURA/JINÉ), priority (urgent/important/delegate/low), legal_relevance (SOUD/ÚŘAD/DAŇ/SMLOUVA/EXEKUCE/INSOLVENCE/INFO/PRÁVNÍ RIZIKO), sender, summary, deadline (YYYY-MM-DD nebo null), amount (číslo nebo null), currency (CZK/EUR/USD).

Analýza:\n${response}`,
      response_json_schema: {
        type: "object",
        properties: {
          documents: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                document_type: { type: "string" },
                priority: { type: "string" },
                legal_relevance: { type: "string" },
                sender: { type: "string" },
                summary: { type: "string" },
                deadline: { type: "string" },
                amount: { type: "number" },
                currency: { type: "string" },
              },
            },
          },
        },
      },
    });

    if (docData?.documents) {
      for (let i = 0; i < docData.documents.length; i++) {
        const doc = docData.documents[i];
        await base44.entities.Document.create({
          title: doc.title || files[i]?.name || `Dokument ${i + 1}`,
          file_url: files[i]?.url || "",
          document_type: doc.document_type || "JINÉ",
          priority: doc.priority || "low",
          legal_relevance: doc.legal_relevance || "INFO",
          sender: doc.sender || "",
          summary: doc.summary || "",
          deadline: doc.deadline || undefined,
          amount: doc.amount || undefined,
          currency: doc.currency || "CZK",
          status: "analyzed",
          triage_session_id: session.id,
        });
      }
    }

    setAnalyzing(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight flex items-center gap-3">
          <FileSearch className="w-8 h-8 text-blue-500" />
          Třídění dokumentů
        </h1>
        <p className="text-muted-foreground mt-1">
          Nahrajte dokumenty k automatické klasifikaci a prioritizaci
        </p>
      </div>

      {/* Upload Area */}
      {!analyzing && !result && (
        <div className="bg-card rounded-xl border border-border p-6">
          <FileUploader
            onFilesUploaded={handleFilesUploaded}
            uploading={uploading}
            setUploading={setUploading}
          />
        </div>
      )}

      {/* Analyzing State */}
      {(uploading || analyzing) && (
        <div className="bg-card rounded-xl border border-border p-16 text-center">
          <div className="relative inline-block mb-6">
            <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
            <Sparkles className="w-5 h-5 text-yellow-500 absolute -top-1 -right-1 animate-pulse" />
          </div>
          <h3 className="font-serif text-xl font-semibold mb-2">
            {uploading ? "Nahrávám dokumenty..." : "Analyzuji dokumenty..."}
          </h3>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            {uploading
              ? "Soubory se nahrávají na server."
              : "AI analyzuje obsah dokumentů, klasifikuje je podle typu a priority a připravuje právní posouzení. Toto může trvat 1-2 minuty."}
          </p>
        </div>
      )}

      {/* Results */}
      {result && !analyzing && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Výsledek třídění</h2>
            <button
              onClick={() => { setResult(null); setUploadedFiles([]); }}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Nové třídění
            </button>
          </div>

          <div className="bg-card rounded-xl border border-border p-6 md:p-8">
            <TriageResultView markdown={result} />
          </div>
        </div>
      )}
    </div>
  );
}