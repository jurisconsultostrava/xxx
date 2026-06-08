import { useState, useRef } from "react";
import { Upload, FileText, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";

export default function FileUploader({ onFilesUploaded, uploading, setUploading }) {
  const [files, setFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = (newFiles) => {
    const fileList = Array.from(newFiles);
    setFiles((prev) => [...prev, ...fileList]);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);

    const uploaded = [];
    for (const file of files) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      uploaded.push({ name: file.name, url: file_url, type: file.type });
    }

    onFilesUploaded(uploaded);
    setFiles([]);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-300",
          dragOver
            ? "border-blue-400 bg-blue-50/50"
            : "border-border hover:border-blue-300 hover:bg-blue-50/20"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept=".pdf,.doc,.docx,.txt,.eml,.msg,.csv,.xlsx,.jpg,.jpeg,.png"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <Upload className={cn("w-10 h-10 mx-auto mb-4", dragOver ? "text-blue-500" : "text-muted-foreground/40")} />
        <p className="text-sm font-medium mb-1">
          {dragOver ? "Pusťte soubory zde" : "Přetáhněte soubory nebo klikněte"}
        </p>
        <p className="text-xs text-muted-foreground">
          PDF, DOC, TXT, EML, obrázky · max 10 souborů
        </p>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, i) => (
            <div key={i} className="flex items-center gap-3 bg-muted/50 rounded-lg p-3">
              <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm truncate flex-1">{file.name}</span>
              <span className="text-xs text-muted-foreground flex-shrink-0">
                {(file.size / 1024).toFixed(0)} KB
              </span>
              <button onClick={() => removeFile(i)} className="p-1 hover:bg-muted rounded">
                <X className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          ))}

          <Button 
            onClick={handleUpload} 
            disabled={uploading}
            className="w-full mt-3"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Nahrávám a analyzuji...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Nahrát a analyzovat {files.length} {files.length === 1 ? "soubor" : files.length < 5 ? "soubory" : "souborů"}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}