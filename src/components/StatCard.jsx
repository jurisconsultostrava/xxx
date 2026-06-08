import { cn } from "@/lib/utils";

export default function StatCard({ icon: Icon, label, value, subtitle, className, iconColor }) {
  return (
    <div className={cn(
      "bg-card rounded-xl border border-border p-5 flex flex-col gap-3 transition-all hover:shadow-md",
      className
    )}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
        {Icon && <Icon className={cn("w-4 h-4", iconColor || "text-muted-foreground/50")} />}
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}