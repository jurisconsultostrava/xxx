import { cn } from "@/lib/utils";

const priorityConfig = {
  urgent: { label: "🔴 Řešit ihned", bg: "bg-red-500/10", text: "text-red-600", border: "border-red-500/30" },
  important: { label: "🟠 Naplánovat", bg: "bg-orange-500/10", text: "text-orange-600", border: "border-orange-500/30" },
  delegate: { label: "🟡 Delegovat", bg: "bg-yellow-500/10", text: "text-yellow-600", border: "border-yellow-500/30" },
  low: { label: "🟢 Odložit", bg: "bg-green-500/10", text: "text-green-600", border: "border-green-500/30" },
};

export default function PriorityBadge({ priority, compact = false }) {
  const config = priorityConfig[priority] || priorityConfig.low;

  return (
    <span className={cn(
      "inline-flex items-center rounded-full border font-medium",
      config.bg, config.text, config.border,
      compact ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
    )}>
      {config.label}
    </span>
  );
}

export { priorityConfig };