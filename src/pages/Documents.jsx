import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { FolderOpen, Search, Filter, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DocumentCard from "../components/DocumentCard";

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    const docs = await base44.entities.Document.list("-created_date", 100);
    setDocuments(docs);
    setLoading(false);
  };

  const filtered = documents.filter((doc) => {
    const matchesSearch = !search || 
      doc.title?.toLowerCase().includes(search.toLowerCase()) ||
      doc.sender?.toLowerCase().includes(search.toLowerCase()) ||
      doc.summary?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || doc.document_type === typeFilter;
    const matchesPriority = priorityFilter === "all" || doc.priority === priorityFilter;
    return matchesSearch && matchesType && matchesPriority;
  });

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
          <FolderOpen className="w-8 h-8 text-blue-500" />
          Dokumenty
        </h1>
        <p className="text-muted-foreground mt-1">
          Přehled všech analyzovaných dokumentů
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Hledat dokumenty..."
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Typ dokumentu" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Všechny typy</SelectItem>
            <SelectItem value="DATOVKA">📨 Datovka</SelectItem>
            <SelectItem value="EMAIL">✉️ Email</SelectItem>
            <SelectItem value="FAKTURA">🧾 Faktura</SelectItem>
            <SelectItem value="JINÉ">📄 Jiné</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Priorita" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Všechny priority</SelectItem>
            <SelectItem value="urgent">🔴 Řešit ihned</SelectItem>
            <SelectItem value="important">🟠 Naplánovat</SelectItem>
            <SelectItem value="delegate">🟡 Delegovat</SelectItem>
            <SelectItem value="low">🟢 Odložit</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <p className="text-sm text-muted-foreground">
        {filtered.length} {filtered.length === 1 ? "dokument" : filtered.length < 5 ? "dokumenty" : "dokumentů"}
      </p>

      {/* Document Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <DocumentCard key={doc.id} document={doc} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <FolderOpen className="w-14 h-14 mx-auto text-muted-foreground/15 mb-4" />
          <h3 className="font-serif text-lg font-semibold mb-2">
            {documents.length === 0 ? "Zatím žádné dokumenty" : "Žádné výsledky"}
          </h3>
          <p className="text-muted-foreground text-sm">
            {documents.length === 0
              ? "Dokumenty se zde zobrazí po provedení třídění."
              : "Zkuste upravit filtry."}
          </p>
        </div>
      )}
    </div>
  );
}