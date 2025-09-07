import { useState } from "react";
import { usePlans } from "@/context/PlansContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

export default function FileUploader({ planId }) {
  const { addFiles } = usePlans();
  const [busy, setBusy] = useState(false);

  const onChange = async (e) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length || !planId) return;
    
    setBusy(true);
    try {
      await addFiles(planId, files);
    } catch (error) {
      console.error('Error uploading files:', error);
      alert('שגיאה בהעלאת קבצים. אנא נסו שוב.');
    } finally {
      setBusy(false);
      e.currentTarget.value = "";
    }
  };

  if (!planId) {
    return (
      <div className="flex items-center gap-3 text-muted-foreground">
        <span>בחרו תכנית כדי להעלות קבצים</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <Input 
          type="file" 
          multiple 
          onChange={onChange} 
          disabled={busy}
          className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/80"
        />
        {busy && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
          </div>
        )}
      </div>
      {busy && (
        <span className="text-sm text-muted-foreground">מעלה קבצים...</span>
      )}
    </div>
  );
}

