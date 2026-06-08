import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Scale, Upload, Loader2, Sparkles, Send, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import TriageResultView from "../components/TriageResultView";
import { cn } from "@/lib/utils";

const ANALYSIS_SYSTEM_PROMPT = `Jsi LEGAL AI – zkušený advokát s 20+ lety praxe specializující se na:
- Občanské právo (NOZ, zákon č. 89/2012 Sb.)
- Obchodní korporace (ZOK, zákon č. 90/2012 Sb.)
- Daňové právo (zákon o DPH, zákon o daních z příjmů, daňový řád)
- Správní právo (správní řád, zákon č. 500/2004 Sb.)
- Finanční regulace (AML, zákon o podnikání na kapitálovém trhu)
- Insolvenční právo (insolvenční zákon č. 182/2006 Sb.)
- Exekuční právo (exekuční řád č. 120/2001 Sb.)
- Pracovní právo (zákoník práce č. 262/2006 Sb.)
- EU regulace (GDPR, MiCA, PSD2)

Postup analýzy:
KROK 1: IDENTIFIKACE – Zopakuj o jaký dokument jde, od koho, ze kdy, čeho se týká.
KROK 2: DOPLŇUJÍCÍ OTÁZKY – Pokud chybí info, polož MAX 3-5 cílených otázek. Pokud máš dost info, přeskoč.
KROK 3: PRÁVNÍ ANALÝZA ve formátu:
## ⚖️ PRÁVNÍ ANALÝZA
**Dokument:** [název/číslo]
**Datum analýzy:** [datum]
### 1. SHRNUTÍ SITUACE
### 2. PRÁVNÍ KVALIFIKACE (oblast, předpisy, typ řízení)
### 3. ANALÝZA PRÁVNÍ POZICE (pozice protistrany, vaše pozice, rizika, šance na úspěch)
### 4. BĚŽÍCÍ LHŮTY (tabulka: Lhůta | Termín | Důsledek zmeškání | Zákonný základ)
### 5. DOPORUČENÝ POSTUP (seřazený od nejurgentněji)
### 6. HODNOCENÍ RIZIK (tabulka: Riziko | Pravděpodobnost | Dopad | Opatření)

KROK 4: NÁVRH REAKCE / DOKUMENTU – Automaticky vygeneruj návrh reakce (odvolání, odpor, vyjádření, stížnost, námitky, přihláška, předžalobní výzva, reklamace, odpověď, návrh, žádost, stanovisko, email, smlouva).`;

export default function Analysis() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fileUrl, setFileUrl] = useState(null);
  const [fileName, setFileName] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingFile(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFileUrl(file_url);
    setFileName(file.name);
    setUploadingFile(false);
  };

  const sendMessage = async () => {
    if (!input.trim() && !fileUrl) return;

    const userMessage = {
      role: "user",
      content: input,
      file: fileName || null,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    // Build conversation history for context
    const conversationContext = newMessages
      .map((m) => `${m.role === "user" ? "Uživatel" : "Legal AI"}: ${m.content}`)
      .join("\n\n");

    const prompt = `${ANALYSIS_SYSTEM_PROMPT}\n\nKonverzace:\n${conversationContext}\n\n${fileUrl ? `Přiložen soubor: ${fileName}` : ""}\n\nOdpověz na poslední zprávu uživatele. Pokud je to první zpráva s dokumentem, proveď kompletní právní analýzu.`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      file_urls: fileUrl ? [fileUrl] : undefined,
      model: "claude_sonnet_4_6",
    });

    setMessages([...newMessages, { role: "assistant", content: response }]);
    setFileUrl(null);
    setFileName("");
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight flex items-center gap-3">
          <Scale className="w-8 h-8 text-blue-500" />
          Právní analýza
        </h1>
        <p className="text-muted-foreground mt-1">
          Podrobná právní analýza dokumentu s návrhem reakce
        </p>
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-card rounded-xl border border-border flex flex-col overflow-hidden min-h-[500px]">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="text-center py-20">
              <Scale className="w-14 h-14 mx-auto text-muted-foreground/15 mb-4" />
              <h3 className="font-serif text-lg font-semibold mb-2">Právní AI asistent</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
                Nahrajte dokument nebo popište svůj právní problém. AI provede detailní analýzu podle českého a evropského práva.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {["Analýza platebního rozkazu", "Odvolání proti rozhodnutí", "Revize smlouvy", "Daňová kontrola"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    className="text-xs bg-muted hover:bg-muted/80 px-3 py-1.5 rounded-full text-muted-foreground transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn(
                "max-w-[85%] rounded-2xl",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground px-5 py-3"
                  : "bg-transparent"
              )}>
                {msg.role === "user" ? (
                  <div>
                    {msg.file && (
                      <span className="flex items-center gap-1.5 text-xs opacity-70 mb-1">
                        <FileText className="w-3 h-3" /> {msg.file}
                      </span>
                    )}
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  </div>
                ) : (
                  <TriageResultView markdown={msg.content} />
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-muted-foreground">
              <div className="relative">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                <Sparkles className="w-3 h-3 text-yellow-500 absolute -top-0.5 -right-0.5 animate-pulse" />
              </div>
              <span className="text-sm">Analyzuji...</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-border p-4">
          {fileName && (
            <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2">
              <FileText className="w-3.5 h-3.5" />
              <span className="truncate">{fileName}</span>
              <button onClick={() => { setFileUrl(null); setFileName(""); }} className="ml-auto hover:text-foreground">×</button>
            </div>
          )}
          <div className="flex items-end gap-3">
            <label className="flex-shrink-0">
              <input
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.txt,.eml,.msg,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
              />
              <div className={cn(
                "w-10 h-10 rounded-lg border border-border flex items-center justify-center cursor-pointer hover:bg-muted transition-colors",
                uploadingFile && "opacity-50 pointer-events-none"
              )}>
                {uploadingFile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
            </label>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Popište právní situaci nebo nahrajte dokument..."
              className="min-h-[44px] max-h-32 resize-none"
              rows={1}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || (!input.trim() && !fileUrl)}
              size="icon"
              className="w-10 h-10 flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}