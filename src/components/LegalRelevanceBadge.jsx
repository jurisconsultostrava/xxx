import { cn } from "@/lib/utils";

const relevanceConfig = {
  "SOUD": { icon: "⚖️", label: "Soud" },
  "ÚŘAD": { icon: "🏛️", label: "Úřad" },
  "DAŇ": { icon: "💰", label: "Daň" },
  "SMLOUVA": { icon: "📋", label: "Smlouva" },
  "EXEKUCE": { icon: "🔒", label: "Exekuce" },
  "INSOLVENCE": { icon: "💼", label: "Insolvence" },
  "INFO": { icon: "ℹ️", label: "Info" },
  "PRÁVNÍ RIZIKO": { icon: "⚠️", label: "Právní riziko" },
};

export default function LegalRelevanceBadge({ relevance }) {
  const config = relevanceConfig[relevance] || relevanceConfig["INFO"];

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-md">
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </span>
  );
}