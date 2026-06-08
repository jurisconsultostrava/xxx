import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Send, Users, Plus, Loader2, CheckCircle2, Clock, XCircle, AlertCircle, Trash2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import moment from "moment";
import { cn } from "@/lib/utils";

const statusConfig = {
  pending:     { label: "Čeká",         icon: Clock,         color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  sent:        { label: "Odesláno",     icon: Send,          color: "text-blue-600 bg-blue-50 border-blue-200" },
  in_progress: { label: "Probíhá",      icon: RefreshCw,     color: "text-purple-600 bg-purple-50 border-purple-200" },
  completed:   { label: "Hotovo",       icon: CheckCircle2,  color: "text-green-600 bg-green-50 border-green-200" },
  cancelled:   { label: "Zrušeno",      icon: XCircle,       color: "text-gray-500 bg-gray-50 border-gray-200" },
};

export default function Delegation() {
  const [tasks, setTasks] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("tasks");
  const [newContact, setNewContact] = useState({ name: "", email: "", role: "", company: "", phone: "" });
  const [savingContact, setSavingContact] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    const [t, c] = await Promise.all([
      base44.entities.DelegatedTask.list("-created_date", 100),
      base44.entities.Contact.list("-created_date", 100),
    ]);
    setTasks(t);
    setContacts(c);
    setLoading(false);
  };

  const updateStatus = async (taskId, status) => {
    await base44.entities.DelegatedTask.update(taskId, { status });
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t));
  };

  const deleteTask = async (taskId) => {
    await base44.entities.DelegatedTask.delete(taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const deleteContact = async (cId) => {
    await base44.entities.Contact.delete(cId);
    setContacts(prev => prev.filter(c => c.id !== cId));
  };

  const saveContact = async () => {
    if (!newContact.name || !newContact.email) return;
    setSavingContact(true);
    const saved = await base44.entities.Contact.create(newContact);
    setContacts(prev => [saved, ...prev]);
    setNewContact({ name: "", email: "", role: "", company: "", phone: "" });
    setSavingContact(false);
  };

  const filteredTasks = tasks.filter(t => filterStatus === "all" || t.status === filterStatus);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight flex items-center gap-3">
          <Send className="w-8 h-8 text-blue-500" />
          Delegační portál
        </h1>
        <p className="text-muted-foreground mt-1">
          Správa delegovaných úkolů a externích kontaktů
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Celkem úkolů", value: tasks.length, color: "text-foreground" },
          { label: "Odesláno", value: tasks.filter(t => t.status === "sent").length, color: "text-blue-600" },
          { label: "Probíhá", value: tasks.filter(t => t.status === "in_progress").length, color: "text-purple-600" },
          { label: "Hotovo", value: tasks.filter(t => t.status === "completed").length, color: "text-green-600" },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-4">
            <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
            <p className={cn("text-2xl font-bold", s.color)}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        {[
          { id: "tasks", label: "Úkoly", icon: Send },
          { id: "contacts", label: "Kontakty", icon: Users },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px",
              activeTab === tab.id
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
            {tab.id === "tasks" && <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full">{tasks.length}</span>}
            {tab.id === "contacts" && <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full">{contacts.length}</span>}
          </button>
        ))}
      </div>

      {/* Tasks Tab */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          {/* Filter */}
          <div className="flex gap-2 flex-wrap">
            {["all", "pending", "sent", "in_progress", "completed", "cancelled"].map(s => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={cn(
                  "text-xs px-3 py-1.5 rounded-full border transition-colors",
                  filterStatus === s ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
                )}
              >
                {s === "all" ? "Vše" : statusConfig[s]?.label}
              </button>
            ))}
          </div>

          {filteredTasks.length === 0 ? (
            <div className="text-center py-20">
              <Send className="w-14 h-14 mx-auto text-muted-foreground/15 mb-4" />
              <p className="text-muted-foreground">Žádné delegované úkoly.</p>
              <p className="text-sm text-muted-foreground mt-1">Delegujte úkol z detailu dokumentu.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map(task => {
                const sc = statusConfig[task.status] || statusConfig.pending;
                const Icon = sc.icon;
                const isOverdue = task.due_date && task.due_date < new Date().toISOString().split("T")[0] && task.status !== "completed";
                return (
                  <div key={task.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-sm transition-shadow">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md border", sc.color)}>
                            <Icon className="w-3 h-3" /> {sc.label}
                          </span>
                          {task.priority === "urgent" && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-md">🔴 Urgentní</span>}
                          {isOverdue && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-md flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Po termínu</span>}
                        </div>
                        <h3 className="font-semibold text-sm truncate">{task.document_title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{task.task_description}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span>👤 {task.contact_name}</span>
                          <span>✉️ {task.contact_email}</span>
                          {task.due_date && <span className={cn(isOverdue && "text-red-500 font-medium")}>📅 {moment(task.due_date).format("DD.MM.YYYY")}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <select
                          value={task.status}
                          onChange={e => updateStatus(task.id, e.target.value)}
                          className="text-xs border border-input rounded-md px-2 py-1 bg-background"
                        >
                          <option value="pending">Čeká</option>
                          <option value="sent">Odesláno</option>
                          <option value="in_progress">Probíhá</option>
                          <option value="completed">Hotovo</option>
                          <option value="cancelled">Zrušeno</option>
                        </select>
                        <button onClick={() => deleteTask(task.id)} className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {task.ai_instructions && (
                      <details className="mt-3">
                        <summary className="text-xs text-blue-600 cursor-pointer hover:underline">Zobrazit AI instrukce</summary>
                        <div className="mt-2 bg-muted/40 rounded-lg p-3 text-xs text-muted-foreground whitespace-pre-wrap max-h-40 overflow-y-auto">
                          {task.ai_instructions}
                        </div>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Contacts Tab */}
      {activeTab === "contacts" && (
        <div className="space-y-4">
          {/* Add contact form */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Přidat kontakt
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input placeholder="Jméno *" value={newContact.name} onChange={e => setNewContact(p => ({ ...p, name: e.target.value }))} />
              <Input placeholder="E-mail *" type="email" value={newContact.email} onChange={e => setNewContact(p => ({ ...p, email: e.target.value }))} />
              <Input placeholder="Role (např. advokát, účetní)" value={newContact.role} onChange={e => setNewContact(p => ({ ...p, role: e.target.value }))} />
              <Input placeholder="Firma" value={newContact.company} onChange={e => setNewContact(p => ({ ...p, company: e.target.value }))} />
              <Input placeholder="Telefon" value={newContact.phone} onChange={e => setNewContact(p => ({ ...p, phone: e.target.value }))} />
              <Button onClick={saveContact} disabled={savingContact || !newContact.name || !newContact.email} className="h-full">
                {savingContact ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                Uložit kontakt
              </Button>
            </div>
          </div>

          {contacts.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-14 h-14 mx-auto text-muted-foreground/15 mb-4" />
              <p className="text-muted-foreground">Žádné kontakty. Přidejte první kontakt výše.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {contacts.map(c => (
                <div key={c.id} className="bg-card border border-border rounded-xl p-4 group hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <button
                      onClick={() => deleteContact(c.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-3">
                    <p className="font-semibold text-sm">{c.name}</p>
                    {c.role && <p className="text-xs text-blue-600 mt-0.5">{c.role}</p>}
                    {c.company && <p className="text-xs text-muted-foreground">{c.company}</p>}
                    <p className="text-xs text-muted-foreground mt-1.5">✉️ {c.email}</p>
                    {c.phone && <p className="text-xs text-muted-foreground">📞 {c.phone}</p>}
                    <p className="text-xs text-muted-foreground/60 mt-2">
                      {tasks.filter(t => t.contact_email === c.email).length} úkolů
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}