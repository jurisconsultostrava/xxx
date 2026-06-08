import { cn } from "@/lib/utils";

export const JURISDICTIONS = [
  { id: "CZ", label: "Česká republika", flag: "🇨🇿", desc: "ASPI databáze" },
  { id: "AM", label: "Arménie", flag: "🇦🇲", desc: "ARLIS.am" },
  { id: "DACH", label: "DACH (DE/AT/CH)", flag: "🇩🇪", desc: "RechtsGPT" },
  { id: "EU", label: "Evropská unie", flag: "🇪🇺", desc: "EUR-Lex" },
  { id: "INT", label: "Mezinárodní", flag: "🌐", desc: "Obecné mezinárodní právo" },
];

export default function JurisdictionSelector({ value, onChange, compact = false }) {
  return (
    <div className={cn("flex flex-wrap gap-2", compact && "gap-1.5")}>
      {JURISDICTIONS.map(j => (
        <button
          key={j.id}
          type="button"
          onClick={() => onChange(j.id)}
          className={cn(
            "flex items-center gap-1.5 rounded-lg border text-sm transition-colors",
            compact ? "px-2.5 py-1 text-xs" : "px-3 py-2",
            value === j.id
              ? "bg-primary text-primary-foreground border-primary"
              : "border-border hover:bg-muted text-muted-foreground hover:text-foreground"
          )}
        >
          <span>{j.flag}</span>
          <span className="font-medium">{j.label}</span>
          {!compact && <span className="text-xs opacity-70">· {j.desc}</span>}
        </button>
      ))}
    </div>
  );
}