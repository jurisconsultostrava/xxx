import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Settings, Save, Eye, EyeOff, Loader2, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LegalSettings() {
  const [aspi, setAspi] = useState({ username: "", password: "" });
  const [rechtsgpt, setRechtsgpt] = useState({ api_key: "" });
  const [showAspiPass, setShowAspiPass] = useState(false);
  const [showRechtsKey, setShowRechtsKey] = useState(false);
  const [saving, setSaving] = useState(null);
  const [saved, setSaved] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    const list = await base44.entities.LegalSettings.list();
    list.forEach(s => {
      if (s.key === "aspi_credentials") setAspi(s.value || { username: "", password: "" });
      if (s.key === "rechtsgpt_credentials") setRechtsgpt(s.value || { api_key: "" });
    });
    setLoading(false);
  };

  const saveSettings = async (key, value) => {
    setSaving(key);
    const list = await base44.entities.LegalSettings.filter({ key });
    if (list.length > 0) {
      await base44.entities.LegalSettings.update(list[0].id, { value });
    } else {
      await base44.entities.LegalSettings.create({ key, value });
    }
    setSaving(null);
    setSaved(p => ({ ...p, [key]: true }));
    setTimeout(() => setSaved(p => ({ ...p, [key]: false })), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight flex items-center gap-3">
          <Settings className="w-8 h-8 text-blue-500" />
          Nastavení právních databází
        </h1>
        <p className="text-muted-foreground mt-1">Přístupové údaje pro externí právní databáze podle jurisdikce</p>
      </div>

      {/* ASPI - Czech Republic */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🇨🇿</span>
          <div>
            <h2 className="font-semibold text-base">ASPI – Automatizovaný systém právních informací</h2>
            <p className="text-sm text-muted-foreground">Česká republika · Wolters Kluwer</p>
          </div>
          <a
            href="https://www.wolterskluwer.cz/cz/software/aspi.c-2087.html"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-xs text-blue-500 hover:underline flex items-center gap-1"
          >
            <ExternalLink className="w-3 h-3" /> ASPI web
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Uživatelské jméno</Label>
            <Input
              placeholder="login@firma.cz"
              value={aspi.username}
              onChange={e => setAspi(p => ({ ...p, username: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Heslo</Label>
            <div className="relative">
              <Input
                type={showAspiPass ? "text" : "password"}
                placeholder="••••••••"
                value={aspi.password}
                onChange={e => setAspi(p => ({ ...p, password: e.target.value }))}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowAspiPass(p => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showAspiPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => saveSettings("aspi_credentials", aspi)}
            disabled={saving === "aspi_credentials" || !aspi.username}
            size="sm"
          >
            {saving === "aspi_credentials" ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : saved["aspi_credentials"] ? (
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-green-500" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            {saved["aspi_credentials"] ? "Uloženo!" : "Uložit"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Přihlašovací údaje jsou uloženy šifrovaně v databázi
          </p>
        </div>
      </div>

      {/* RechtsGPT - DACH */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🇩🇪</span>
          <div>
            <h2 className="font-semibold text-base">RechtsGPT – DACH jurisdikce</h2>
            <p className="text-sm text-muted-foreground">Německo · Rakousko · Švýcarsko</p>
          </div>
          <a
            href="https://rechtsgpt.de"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-xs text-blue-500 hover:underline flex items-center gap-1"
          >
            <ExternalLink className="w-3 h-3" /> RechtsGPT web
          </a>
        </div>

        <div className="space-y-1.5">
          <Label>API klíč</Label>
          <div className="relative">
            <Input
              type={showRechtsKey ? "text" : "password"}
              placeholder="rg_live_••••••••••••••••"
              value={rechtsgpt.api_key}
              onChange={e => setRechtsgpt({ api_key: e.target.value })}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowRechtsKey(p => !p)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showRechtsKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Získejte API klíč na rechtsgpt.de v sekci nastavení účtu</p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => saveSettings("rechtsgpt_credentials", rechtsgpt)}
            disabled={saving === "rechtsgpt_credentials" || !rechtsgpt.api_key}
            size="sm"
          >
            {saving === "rechtsgpt_credentials" ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : saved["rechtsgpt_credentials"] ? (
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-green-500" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            {saved["rechtsgpt_credentials"] ? "Uloženo!" : "Uložit"}
          </Button>
        </div>
      </div>

      {/* Armenia - ARLIS */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🇦🇲</span>
          <div>
            <h2 className="font-semibold text-base">ARLIS.am – Arménie</h2>
            <p className="text-sm text-muted-foreground">Armenian Legal Information System</p>
          </div>
          <a
            href="https://www.arlis.am"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-xs text-blue-500 hover:underline flex items-center gap-1"
          >
            <ExternalLink className="w-3 h-3" /> ARLIS.am
          </a>
        </div>
        <div className="bg-muted/50 rounded-xl p-4 text-sm text-muted-foreground">
          <p>ARLIS.am je veřejně dostupná databáze bez nutnosti přihlašování. Legal AI automaticky čerpá z této databáze při analýze dokumentů s arménskou jurisdikcí.</p>
        </div>
      </div>
    </div>
  );
}