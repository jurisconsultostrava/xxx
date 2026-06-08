import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { 
  FileSearch, Scale, AlertTriangle, Clock, 
  TrendingUp, ArrowRight, Loader2, FolderOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";
import StatCard from "../components/StatCard";
import DocumentCard from "../components/DocumentCard";
import moment from "moment";

export default function Dashboard() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, urgent: 0, deadlines: 0, amount: 0 });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const docs = await base44.entities.Document.list("-created_date", 50);
    setDocuments(docs);

    const urgent = docs.filter((d) => d.priority === "urgent").length;
    const withDeadline = docs.filter((d) => d.deadline).length;
    const totalAmount = docs.reduce((sum, d) => sum + (d.amount || 0), 0);

    setStats({ total: docs.length, urgent, deadlines: withDeadline, amount: totalAmount });
    setLoading(false);
  };

  const urgentDocs = documents.filter((d) => d.priority === "urgent").slice(0, 5);
  const recentDocs = documents.slice(0, 6);
  const nearestDeadline = documents
    .filter((d) => d.deadline && moment(d.deadline).isAfter(moment()))
    .sort((a, b) => moment(a.deadline).diff(moment(b.deadline)))[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Přehled právní agendy a dokumentů</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link to="/triage">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl p-6 text-white group hover:shadow-xl transition-all duration-300 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <FileSearch className="w-8 h-8 opacity-80" />
              <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
            </div>
            <h2 className="text-lg font-semibold mb-1">Třídění dokumentů</h2>
            <p className="text-blue-100 text-sm">Nahrajte soubory k automatické analýze a třídění</p>
          </div>
        </Link>
        <Link to="/analysis">
          <div className="bg-gradient-to-br from-slate-700 to-slate-900 rounded-xl p-6 text-white group hover:shadow-xl transition-all duration-300 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <Scale className="w-8 h-8 opacity-80" />
              <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
            </div>
            <h2 className="text-lg font-semibold mb-1">Právní analýza</h2>
            <p className="text-slate-300 text-sm">Detailní právní rozbor konkrétního dokumentu</p>
          </div>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={FolderOpen} 
          label="Celkem dokumentů" 
          value={stats.total}
          iconColor="text-blue-500"
        />
        <StatCard 
          icon={AlertTriangle} 
          label="Urgentní" 
          value={stats.urgent}
          iconColor="text-red-500"
          subtitle={stats.urgent > 0 ? "Vyžaduje pozornost" : "Žádné urgentní"}
        />
        <StatCard 
          icon={Clock} 
          label="Běžící lhůty" 
          value={stats.deadlines}
          iconColor="text-orange-500"
          subtitle={nearestDeadline ? `Nejbližší: ${moment(nearestDeadline.deadline).format("DD.MM.")}` : "Žádné lhůty"}
        />
        <StatCard 
          icon={TrendingUp} 
          label="K úhradě" 
          value={`${stats.amount.toLocaleString("cs-CZ")} Kč`}
          iconColor="text-green-500"
        />
      </div>

      {/* Urgent Section */}
      {urgentDocs.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
              <span className="text-red-500">🔴</span> Řešit ihned
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {urgentDocs.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Recent Documents */}
      {recentDocs.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold">Poslední dokumenty</h2>
            <Link to="/documents">
              <Button variant="ghost" size="sm">
                Zobrazit vše <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentDocs.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {documents.length === 0 && (
        <div className="text-center py-20">
          <Scale className="w-16 h-16 mx-auto text-muted-foreground/20 mb-6" />
          <h2 className="font-serif text-2xl font-semibold mb-2">Vítejte v Legal AI</h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Nahrajte své první dokumenty k analýze nebo využijte právní asistenta pro detailní rozbor.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link to="/triage">
              <Button>
                <FileSearch className="w-4 h-4 mr-2" /> Třídění dokumentů
              </Button>
            </Link>
            <Link to="/analysis">
              <Button variant="outline">
                <Scale className="w-4 h-4 mr-2" /> Právní analýza
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}