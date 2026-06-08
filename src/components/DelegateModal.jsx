import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Loader2, Sparkles, Send, UserPlus, Users, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function DelegateModal({ document, onClose, onDelegated }) {
  const [contacts, setContacts] = useState([]);
  const [step, setStep] = useState("form"); // form | generating | done
  const [selectedContact, setSelectedContact] = useState(null);
  const [newContact, setNewContact] = useState({ name: "", email: "", role: "" });
  const [mode, setMode] = useState("email"); // email | existing | new
  const [quickEmail, setQuickEmail] = useState("");
  const [quickName, setQuickName] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("normal");
  const [result, setResult] = useState(null);

  useEffect(() => {
    base44.entities.Contact.list("-created_date", 50).then(setContacts);
  }, []);

  const handleDelegate = async () => {
    setStep("generating");

    const contact = mode === "email"
      ? { name: quickName || quickEmail, email: quickEmail }
      : mode === "new" ? newContact : selectedContact;

    // Save new contact if needed
    let savedContact = selectedContact;
    if (mode === "new" && newContact.name && newContact.email) {
      savedContact = await base44.entities.Contact.create(newContact);
    }

    const aiPrompt = `Jsi právní asistent. Sestav stručné, jasné instrukce pro externího spolupracovníka (${contact.role || "odborník"}) k vyřešení úkolu.

Dokument: ${document.title}
Typ: ${document.document_type || "neznámý"}
Odesílatel: ${document.sender || "neznámý"}
Shrnutí: ${document.summary || "není k dispozici"}
Lhůta dokumentu: ${document.deadline || "není"}
Částka: ${document.amount ? `${document.amount} ${document.currency || "CZK"}` : "není"}
Právní kategorie: ${document.legal_relevance || "neuvedeno"}
Priorita: ${document.priority || "neuvedena"}

Úkol od zadavatele: ${taskDesc}
Termín splnění: ${dueDate || "neurčen"}

Napiš instrukce ve formátu:
1. Stručný popis situace
2. Co konkrétně je potřeba udělat (numbered list)
3. Na co si dát pozor
4. Termín a způsob předání výsledku

Instrukce musí být srozumitelné, profesionální a akční.`;

    const aiInstructions = await base44.integrations.Core.InvokeLLM({ prompt: aiPrompt });

    const task = await base44.entities.DelegatedTask.create({
      document_id: document.id,
      document_title: document.title,
      contact_id: savedContact?.id || "",
      contact_name: contact.name,
      contact_email: contact.email,
      task_description: taskDesc,
      ai_instructions: aiInstructions,
      due_date: dueDate || undefined,
      priority,
      status: "pending",
    });

    await base44.integrations.Core.SendEmail({
      to: contact.email,
      subject: `📋 Delegovaný úkol: ${document.title}`,
      body: `<div style="font-family:sans-serif;max-width:620px;margin:0 auto">
        <div style="background:#1e3a5f;color:white;padding:24px;border-radius:8px 8px 0 0">
          <h2 style="margin:0">⚖️ LEGAL AI – Delegovaný úkol</h2>
        </div>
        <div style="background:#fff;border:1px solid #e5e7eb;padding:24px;border-radius:0 0 8px 8px">
          <p>Vážený/á <strong>${contact.name}</strong>,</p>
          <p>byl/a jste pověřen/a zpracováním následujícího úkolu:</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px;margin:16px 0">
            <h3 style="margin:0 0 12px;color:#1e3a5f">${document.title}</h3>
            <p style="color:#475569;margin:0 0 8px"><strong>Úkol:</strong> ${taskDesc}</p>
            ${dueDate ? `<p style="color:#d97706;margin:0 0 8px"><strong>Termín:</strong> ${dueDate}</p>` : ""}
            <p style="color:#475569;margin:0"><strong>Priorita:</strong> ${priority}</p>
          </div>
          <h4 style="color:#1e3a5f;margin:20px 0 12px">📋 Instrukce:</h4>
          <div style="white-space:pre-wrap;color:#374151;line-height:1.6">${aiInstructions}</div>
          <p style="margin-top:24px;color:#6b7280;font-size:13px">V případě dotazů kontaktujte zadavatele úkolu.</p>
        </div>
      </div>`,
    });

    await base44.entities.DelegatedTask.update(task.id, { status: "sent" });

    setResult({ task, aiInstructions, contact });
    setStep("done");
    onDelegated?.();
  };

  const contactValid =
    mode === "email" ? !!quickEmail
    : mode === "new" ? !!(newContact.name && newContact.email)
    : !!selectedContact;
  const canSubmit = contactValid && taskDesc;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-serif text-lg font-semibold flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-500" /> Delegovat úkol
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-muted rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === "generating" && (
          <div className="text-center py-16 px-6">
            <div className="relative inline-block mb-4">
              <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
              <Sparkles className="w-4 h-4 text-yellow-500 absolute -top-0.5 -right-0.5 animate-pulse" />
            </div>
            <p className="font-medium mb-1">AI generuje instrukce...</p>
            <p className="text-sm text-muted-foreground">Odesílám e-mail kontaktu</p>
          </div>
        )}

        {step === "done" && result && (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3 text-green-600 bg-green-50 rounded-xl px-4 py-3">
              <span className="text-xl">✅</span>
              <div>
                <p className="font-semibold text-sm">Úkol delegován!</p>
                <p className="text-xs">E-mail odeslán na {result.contact.email}</p>
              </div>
            </div>
            <div className="bg-muted/40 rounded-xl p-4 text-sm text-muted-foreground max-h-48 overflow-y-auto whitespace-pre-wrap">
              {result.aiInstructions}
            </div>
            <Button onClick={onClose} className="w-full">Zavřít</Button>
          </div>
        )}

        {step === "form" && (
          <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Document context */}
            <div className="bg-muted/40 rounded-lg px-4 py-2.5 text-sm">
              <span className="text-muted-foreground">Dokument: </span>
              <span className="font-medium">{document.title}</span>
            </div>

            {/* Contact selection */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Příjemce</label>
              <div className="flex gap-1.5 mb-3">
                {[
                  { id: "email", label: "Zadat e-mail", icon: Mail },
                  { id: "existing", label: "Ze seznamu", icon: Users },
                  { id: "new", label: "Nový kontakt", icon: UserPlus },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setMode(opt.id)}
                    className={`flex-1 text-xs py-2 rounded-lg border transition-colors flex items-center justify-center gap-1 ${
                      mode === opt.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
                    }`}
                  >
                    <opt.icon className="w-3 h-3" /> {opt.label}
                  </button>
                ))}
              </div>

              {mode === "email" && (
                <div className="space-y-2">
                  <Input
                    placeholder="E-mailová adresa příjemce *"
                    type="email"
                    value={quickEmail}
                    onChange={e => setQuickEmail(e.target.value)}
                    autoFocus
                  />
                  <Input
                    placeholder="Jméno příjemce (nepovinné)"
                    value={quickName}
                    onChange={e => setQuickName(e.target.value)}
                  />
                </div>
              )}

              {mode === "existing" && (
                contacts.length > 0 ? (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {contacts.map(c => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedContact(c)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                          selectedContact?.id === c.id ? "border-blue-500 bg-blue-50" : "border-border hover:bg-muted"
                        }`}
                      >
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.email}{c.role ? ` · ${c.role}` : ""}</p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-3">Žádné kontakty. Přidejte nový.</p>
                )
              )}

              {mode === "new" && (
                <div className="space-y-2">
                  <Input placeholder="Jméno *" value={newContact.name} onChange={e => setNewContact(p => ({ ...p, name: e.target.value }))} />
                  <Input placeholder="E-mail *" type="email" value={newContact.email} onChange={e => setNewContact(p => ({ ...p, email: e.target.value }))} />
                  <Input placeholder="Role / specializace" value={newContact.role} onChange={e => setNewContact(p => ({ ...p, role: e.target.value }))} />
                </div>
              )}
            </div>

            {/* Task description */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Popis úkolu *</label>
              <textarea
                value={taskDesc}
                onChange={e => setTaskDesc(e.target.value)}
                placeholder="Co má kontakt udělat? (AI vygeneruje detailní instrukce)"
                className="w-full text-sm border border-input rounded-lg px-3 py-2 bg-background focus:outline-none focus:ring-1 focus:ring-ring min-h-[80px] resize-none"
              />
            </div>

            {/* Due date + priority */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Termín</label>
                <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Priorita</label>
                <select
                  value={priority}
                  onChange={e => setPriority(e.target.value)}
                  className="w-full text-sm border border-input rounded-lg px-3 py-2 bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="urgent">🔴 Urgentní</option>
                  <option value="important">🟠 Důležité</option>
                  <option value="normal">🟢 Normální</option>
                </select>
              </div>
            </div>

            <Button onClick={handleDelegate} disabled={!canSubmit} className="w-full">
              <Sparkles className="w-4 h-4 mr-2" /> Vygenerovat instrukce a odeslat
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}