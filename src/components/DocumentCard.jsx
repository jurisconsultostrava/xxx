import { Link } from "react-router-dom";
import { FileText, Calendar, DollarSign, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import PriorityBadge from "./PriorityBadge";
import LegalRelevanceBadge from "./LegalRelevanceBadge";
import moment from "moment";

const typeIcons = {
  DATOVKA: "📨",
  EMAIL: "✉️",
  FAKTURA: "🧾",
  JINÉ: "📄",
};

export default function DocumentCard({ document }) {
  return (
    <Link 
      to={`/documents/${document.id}`}
      className="group block bg-card rounded-xl border border-border p-5 hover:shadow-lg hover:border-border/80 transition-all duration-300"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xl flex-shrink-0">{typeIcons[document.document_type] || "📄"}</span>
          <div className="min-w-0">
            <h3 className="font-semibold text-sm truncate group-hover:text-blue-600 transition-colors">
              {document.title}
            </h3>
            {document.sender && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{document.sender}</p>
            )}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-muted-foreground transition-colors flex-shrink-0 mt-0.5" />
      </div>

      {document.summary && (
        <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{document.summary}</p>
      )}

      <div className="flex items-center flex-wrap gap-2">
        {document.priority && <PriorityBadge priority={document.priority} compact />}
        {document.legal_relevance && <LegalRelevanceBadge relevance={document.legal_relevance} />}
      </div>

      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50">
        {document.deadline && (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="w-3 h-3" />
            {moment(document.deadline).format("DD.MM.YYYY")}
          </span>
        )}
        {document.amount > 0 && (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <DollarSign className="w-3 h-3" />
            {document.amount?.toLocaleString("cs-CZ")} {document.currency || "CZK"}
          </span>
        )}
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground ml-auto">
          <FileText className="w-3 h-3" />
          {document.document_type || "—"}
        </span>
      </div>
    </Link>
  );
}