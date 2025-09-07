import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { FileText, Image, Video, Music, File } from "lucide-react";

export default function FilePreviewDialog({ open, onOpenChange, file }) {
  if (!file) return null;

  const getFileIcon = (type) => {
    if (type?.startsWith('image/')) return <Image className="h-5 w-5" />;
    if (type?.startsWith('video/')) return <Video className="h-5 w-5" />;
    if (type?.startsWith('audio/')) return <Music className="h-5 w-5" />;
    if (type?.includes('text') || type?.includes('document')) return <FileText className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('he-IL');
  };

  const statusBadge = (status) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary">בהמתנה</Badge>;
      case "processing":
        return <Badge variant="outline">בעיבוד</Badge>;
      case "processed":
        return <Badge className="bg-emerald-600 hover:bg-emerald-600">מעובד</Badge>;
      case "error":
        return <Badge variant="destructive">שגיאה</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getFileIcon(file.type)}
            {file.name}
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-6">
            {/* File Info */}
            <Card className="p-4">
              <h3 className="font-semibold mb-3">פרטי קובץ</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-muted-foreground">שם קובץ:</span>
                  <div className="font-medium">{file.name}</div>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">גודל:</span>
                  <div className="font-medium">{formatFileSize(file.size)}</div>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">סוג:</span>
                  <div className="font-medium">{file.type || 'לא ידוע'}</div>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">סטטוס:</span>
                  <div>{statusBadge(file.status)}</div>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">הועלה:</span>
                  <div className="font-medium">{formatDate(file.uploadedAt)}</div>
                </div>
                {file.processedAt && (
                  <div>
                    <span className="text-sm text-muted-foreground">עובד:</span>
                    <div className="font-medium">{formatDate(file.processedAt)}</div>
                  </div>
                )}
              </div>
              {file.description && (
                <div className="mt-4">
                  <span className="text-sm text-muted-foreground">תיאור:</span>
                  <div className="font-medium mt-1">{file.description}</div>
                </div>
              )}
            </Card>

            {/* File Preview */}
            {file.dataUrl && file.type?.startsWith('image/') && (
              <Card className="p-4">
                <h3 className="font-semibold mb-3">תצוגה מקדימה</h3>
                <div className="flex justify-center">
                  <img 
                    src={file.dataUrl} 
                    alt={file.name}
                    className="max-w-full max-h-96 object-contain rounded-lg"
                  />
                </div>
              </Card>
            )}

            {/* Analysis Results */}
            {file.analysis && (
              <Card className="p-4">
                <h3 className="font-semibold mb-3">תוצאות ניתוח AI</h3>
                <div className="space-y-4">
                  {file.analysis.aiAnalysis && (
                    <div>
                      <span className="text-sm text-muted-foreground">ניתוח תוכן:</span>
                      <div className="mt-1 p-3 bg-muted rounded-lg">
                        {file.analysis.aiAnalysis}
                      </div>
                    </div>
                  )}
                  
                  {file.analysis.duration && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm text-muted-foreground">משך:</span>
                        <div className="font-medium">{Math.round(file.analysis.duration)} שניות</div>
                      </div>
                      {file.analysis.video && (
                        <div>
                          <span className="text-sm text-muted-foreground">רזולוציה:</span>
                          <div className="font-medium">{file.analysis.video.width}x{file.analysis.video.height}</div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {file.analysis.width && file.analysis.height && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm text-muted-foreground">רזולוציה:</span>
                        <div className="font-medium">{file.analysis.width}x{file.analysis.height}</div>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">פורמט:</span>
                        <div className="font-medium">{file.analysis.format}</div>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {file.error && (
              <Card className="p-4 border-destructive">
                <h3 className="font-semibold mb-3 text-destructive">שגיאה</h3>
                <div className="text-sm">{file.error}</div>
              </Card>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

