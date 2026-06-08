import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  Mail, RefreshCw, Loader2, CheckCircle2, AlertTriangle,
  Plus, Trash2, Settings, Eye, EyeOff, Pencil, X, Wifi, WifiOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import moment from "moment";

const emptyForm = { name: "", email: "", imap_host: "", imap_port: 993, password: "", only_unseen: true, limit: 20 };

export default function EmailSync() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState({}); // { accountId: true }
  const [results, setResults] = useState({}); // { accountId: result }
  const [errors, setErrors] = useState({});   // { accountId: error }

  useEffect(() => { loadAccounts(); }, []);

  const loadAccounts = async () => {
    setLoading(true);
    const list = await base44.entities.EmailAccount.list("-created_date", 50);
    setAccounts(list);
    setLoading(false);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setShowForm(true); setShowPass(false); };
  const openEdit = (acc) => { setForm({ ...acc }); setEditId(acc.id); setShowForm(true); setShowPass(false); };
  const closeForm = () => { setShowForm(false); setEditId(null); };

  const saveAccount = async () => {
    if (!form.name || !form.email || !form.imap_host || !form.password) return;
    setSaving(true);
    if (editId) {
      await base44.entities.EmailAccount.update(editId, form);
      setAccounts(prev => prev.map(a => a.id === editId ? { ...a, ...form } : a));
    } else {
      const saved = await base44.entities.EmailAccount.create({ ...form, is_active: true });
      setAccounts(prev => [saved, ...prev]);
    }
    setSaving(false);
    closeForm();
  };

  const deleteAccount = async (id) => {
    await base44.entities.EmailAccount.delete(id);
    setAccounts(prev => prev.filter(a => a.id !== id));
  };

  const toggleActive = async (acc) => {
    const updated = { is_active: !acc.is_active };
    await base44.entities.EmailAccount.update(acc.id, updated);
    setAccounts(prev => prev.map(a => a.id === acc.id ? { ...a, ...updated } : a));
  };

  const runSync = async (acc) => {
    setSyncing(prev => ({ ...prev, [acc.id]: true }));
    setErrors(prev => { const n = { ...prev }; delete n[acc.id]; return n; });
    setResults(prev => { const n = { ...prev }; delete n[acc.id]; return n; });

    const response = await base44.functions.invoke('fetchEmails', {
      imap_host: acc.imap_host,
      imap_port: acc.imap_port || 993,
      imap_user: acc.email,
      imap_password: acc.password,
      onlyUnseen: acc.only_unseen ?? true,
      limit: acc.limit || 20,
    });

    const data = response.data;

    if (data.error) {
      setErrors(prev => ({ ...prev, [acc.id]: data.error }));
    } else {
      setResults(prev => ({ ...prev, [acc.id]: data }));
      const now = new Date().toISOString();
      await base44.entities.EmailAccount.update(acc.id, { last_sync: now, last_sync_count: data.processed });
      setAccounts(prev => prev.map(a => a.id === acc.id ? { ...a, last_sync: now, last_sync_count: data.processed } : a));
    }

    setSyncing(prev => { const n = { ...prev }; delete n[acc.id]; return n; });
  };

  const f = (key) => (e) => setForm(prev => ({ ...prev, [key]: e.target?.type === "checkbox" ? e.target.checked : (e.target?.value ?? e) }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight flex items-center gap-3">
            <Mail className="w-8 h-8 text-blue-500" />
            E-mail synchronizace
          </h1>
          <p className="text-muted-foreground mt-1">Správa e-mailových schránek a IMAP připojení</p>
        </div>
        <Button onClick={openAdd} className="flex-shrink-0">
          <Plus className="w-4 h-4 mr-2" /> Přidat schránku
        </Button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-500" />
              {editId ? "Upravit schránku" : "Nová e-mailová schránka"}
            </h2>
            <button onClick={closeForm} className="p-1.5 hover:bg-muted rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Název schránky *</Label>
              <Input placeholder="např. Hlavní firemní schránka" value={form.name} onChange={f("name")} />
            </div>
            <div className="space-y-1.5">
              <Label>E-mailová adresa / login *</Label>
              <Input type="email" placeholder="info@firma.cz" value={form.email} onChange={f("email")} />
            </div>
            <div className="space-y-1.5">
              <Label>IMAP server (host) *</Label>
              <Input placeholder="imap.gmail.com / mail.firma.cz" value={form.imap_host} onChange={f("imap_host")} />
            </div>
            <div className="space-y-1.5">
              <Label>IMAP port</Label>
              <Input type="number" placeholder="993" value={form.imap_port} onChange={e => setForm(p => ({ ...p, imap_port: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Heslo / App password *</Label>
              <div className="relative">
                <Input
                  type={showPass ? "text" : "password"}
                  placeholder="Heslo nebo app-specific password"
                  value={form.password}
                  onChange={f("password")}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-5 pt-1">
            <div className="flex items-center gap-3">
              <Switch id="unseen" checked={!!form.only_unseen} onCheckedChange={v => setForm(p => ({ ...p, only_unseen: v }))} />
              <Label htmlFor="unseen" className="cursor-pointer">Pouze nepřečtené</Label>
            </div>
            <div className="flex items-center gap-3">
              <Label>Limit zpráv:</Label>
              <select
                value={form.limit}
                onChange={e => setForm(p => ({ ...p, limit: Number(e.target.value) }))}
                className="bg-muted rounded-md px-3 py-1.5 text-sm border border-border"
              >
                {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button onClick={saveAccount} disabled={saving || !form.name || !form.email || !form.imap_host || !form.password}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {editId ? "Uložit změny" : "Přidat schránku"}
            </Button>
            <Button variant="outline" onClick={closeForm}>Zrušit</Button>
          </div>
        </div>
      )}

      {/* Accounts list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : accounts.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border">
          <Mail className="w-14 h-14 mx-auto text-muted-foreground/15 mb-4" />
          <h3 className="font-serif text-lg font-semibold mb-2">Žádné schránky</h3>
          <p className="text-muted-foreground text-sm mb-4">Přidejte první e-mailovou schránku pro synchronizaci.</p>
          <Button onClick={openAdd}><Plus className="w-4 h-4 mr-2" /> Přidat schránku</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {accounts.map(acc => {
            const isSyncing = !!syncing[acc.id];
            const result = results[acc.id];
            const error = errors[acc.id];
            return (
              <div key={acc.id} className={cn("bg-card border rounded-2xl p-5 transition-shadow hover:shadow-sm", acc.is_active ? "border-border" : "border-border/50 opacity-60")}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", acc.is_active ? "bg-blue-100 text-blue-600" : "bg-muted text-muted-foreground")}>
                      {acc.is_active ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{acc.name}</h3>
                        {!acc.is_active && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Neaktivní</span>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{acc.email}</p>
                      <p className="text-xs text-muted-foreground/70">{acc.imap_host}:{acc.imap_port || 993}</p>
                      {acc.last_sync && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Poslední sync: {moment(acc.last_sync).format("DD.MM.YYYY HH:mm")}
                          {acc.last_sync_count != null && ` · ${acc.last_sync_count} zpráv`}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Switch checked={!!acc.is_active} onCheckedChange={() => toggleActive(acc)} />
                    <button onClick={() => openEdit(acc)} className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteAccount(acc.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-muted-foreground hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Button onClick={() => runSync(acc)} disabled={isSyncing || !acc.is_active} size="sm" className="ml-1">
                      {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
                      Sync
                    </Button>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-red-800">Chyba připojení</p>
                      <p className="text-sm text-red-700 mt-0.5">{error}</p>
                    </div>
                  </div>
                )}

                {/* Result */}
                {result && (
                  <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <p className="text-sm font-medium text-green-800">{result.message}</p>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: "Zpracováno", value: result.processed, color: "text-foreground" },
                        { label: "Urgentní", value: result.urgent, color: "text-red-600" },
                        { label: "Důležité", value: result.important, color: "text-orange-600" },
                        { label: "Ostatní", value: result.processed - result.urgent - result.important, color: "text-green-600" },
                      ].map(s => (
                        <div key={s.label} className="bg-white rounded-lg p-2 text-center border border-green-100">
                          <p className={cn("text-xl font-bold", s.color)}>{s.value}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Info */}
      <div className="bg-muted/50 rounded-xl p-5 text-sm text-muted-foreground space-y-2">
        <p className="font-medium text-foreground">Jak to funguje</p>
        <ul className="space-y-1 list-disc list-inside">
          <li>Připojí se k e-mailovému serveru přes IMAP (SSL/TLS)</li>
          <li>Pro Gmail použijte <strong>App Password</strong> (Google účet → Zabezpečení → Hesla pro aplikace)</li>
          <li>Každý e-mail analyzuje Legal AI a uloží jako dokument</li>
          <li>Pro automatický sync přidejte plánovanou úlohu na funkci <code className="bg-muted px-1 rounded">fetchEmails</code></li>
        </ul>
      </div>
    </div>
  );
}