import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

export default function TriageResultView({ markdown }) {
  if (!markdown) return null;

  return (
    <div className="prose prose-sm max-w-none prose-slate
      prose-headings:font-serif prose-headings:text-foreground
      prose-h2:text-lg prose-h2:mt-8 prose-h2:mb-4 prose-h2:pb-2 prose-h2:border-b prose-h2:border-border
      prose-h3:text-base prose-h3:mt-6 prose-h3:mb-3
      prose-table:text-xs prose-table:border-collapse
      prose-th:bg-muted prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:font-semibold prose-th:text-foreground
      prose-td:px-3 prose-td:py-2 prose-td:border-t prose-td:border-border
      prose-li:my-1
      prose-p:text-muted-foreground prose-p:leading-relaxed
      prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-xs
      prose-strong:text-foreground
    ">
      <ReactMarkdown>{markdown}</ReactMarkdown>
    </div>
  );
}