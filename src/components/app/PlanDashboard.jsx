import { useMemo, useState } from "react";
import { usePlans } from "@/context/PlansContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowUp, ArrowDown, Eye, Trash2 } from "lucide-react";
import AIChat from "./AIChat";
import FileUploader from "./FileUploader";
import FilePreviewDialog from "./FilePreviewDialog";

export default function PlanDashboard({ plan }) {
  const {
    plans,
    deleteFile,
    moveFile,
    setFileStatus,
    updateFile,
    reorderFile,
  } = usePlans();
  const [preview, setPreview] = useState(null);

  const fileNames = useMemo(() => plan.files?.map(f => f.name) || [], [plan.files]);

  const statusBadge = (s) => {
    switch (s) {
      case "pending":
        return <Badge variant="secondary">בהמתנה</Badge>;
      case "processing":
        return <Badge variant="outline">בעיבוד</Badge>;
      case "processed":
        return <Badge className="bg-emerald-600 hover:bg-emerald-600">מעובד</Badge>;
      case "error":
        return <Badge variant="destructive">שגיאה</Badge>;
      default:
        return <Badge variant="secondary">{s}</Badge>;
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (confirm('האם אתם בטוחים שברצונכם למחוק את הקובץ?')) {
      try {
        await deleteFile(plan.id, fileId);
      } catch (error) {
        alert('שגיאה במחיקת הקובץ');
      }
    }
  };

  const handleMoveFile = async (fileId, toPlanId) => {
    try {
      await moveFile(plan.id, toPlanId, fileId);
    } catch (error) {
      alert('שגיאה בהעברת הקובץ');
    }
  };

  const handleStatusChange = async (fileId, status) => {
    try {
      await setFileStatus(plan.id, fileId, status);
    } catch (error) {
      alert('שגיאה בעדכון סטטוס הקובץ');
    }
  };

  const handleDescriptionChange = async (fileId, description) => {
    try {
      await updateFile(plan.id, fileId, { description });
    } catch (error) {
      console.error('Error updating file description:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 col-span-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold">{plan.name}</h2>
              <p className="text-muted-foreground mt-1">{plan.description || ""}</p>
            </div>
            <div className="shrink-0">
              <FileUploader planId={plan.id} />
            </div>
          </div>
          <Separator className="my-4" />
          <ScrollArea className="max-h-[46vh]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]" title="סדר">#</TableHead>
                  <TableHead>שם קובץ</TableHead>
                  <TableHead className="w-[160px]">סטטוס</TableHead>
                  <TableHead>תיאור</TableHead>
                  <TableHead className="w-[240px]">העברה לתכנית</TableHead>
                  <TableHead className="w-[220px]">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plan.files?.map((f, idx) => (
                  <TableRow key={f.id}>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          disabled={idx === 0} 
                          onClick={() => reorderFile(plan.id, f.id, "up")}
                          className="h-6 w-6"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          disabled={idx === (plan.files?.length || 1) - 1} 
                          onClick={() => reorderFile(plan.id, f.id, "down")}
                          className="h-6 w-6"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold">{f.name}</div>
                      <div className="text-xs text-muted-foreground">{((f.size || 0) / 1024).toFixed(1)}KB</div>
                    </TableCell>
                    <TableCell>
                      <Select value={f.status} onValueChange={v => handleStatusChange(f.id, v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">בהמתנה לעיבוד</SelectItem>
                          <SelectItem value="processing">בעיבוד</SelectItem>
                          <SelectItem value="processed">מעובד</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Label htmlFor={`desc-${f.id}`} className="sr-only">תיאור</Label>
                      <Input 
                        id={`desc-${f.id}`} 
                        value={f.description || ""} 
                        placeholder="הוסיפו תיאור קצר" 
                        onChange={e => handleDescriptionChange(f.id, e.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      <Select onValueChange={to => handleMoveFile(f.id, to)} value={plan.id}>
                        <SelectTrigger><SelectValue placeholder="בחרו תכנית" /></SelectTrigger>
                        <SelectContent>
                          {plans.filter(p => p.id !== plan.id).length === 0 && (
                            <div className="px-2 py-1 text-xs text-muted-foreground">אין תכניות נוספות</div>
                          )}
                          {plans.filter(p => p.id !== plan.id).map(p => (
                            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setPreview(f)}>
                          <Eye className="h-4 w-4 mr-1" />
                          פתחו
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDeleteFile(f.id)}>
                          <Trash2 className="h-4 w-4 mr-1" />
                          מחיקה
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {(!plan.files || plan.files.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <div className="text-center text-muted-foreground py-12">אין קבצים בתכנית זו עדיין</div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </Card>
        <div className="space-y-6">
          <AIChat planName={plan.name} fileNames={fileNames} />
          <Card className="p-4">
            <div className="font-semibold mb-3">סטטיסטיקות</div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-muted p-3">
                <div className="text-2xl font-extrabold">{plan.files?.length || 0}</div>
                <div className="text-xs text-muted-foreground">סה"כ קבצים</div>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <div className="text-2xl font-extrabold">{plan.files?.filter(f => f.status === "processing").length || 0}</div>
                <div className="text-xs text-muted-foreground">בעיבוד</div>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <div className="text-2xl font-extrabold">{plan.files?.filter(f => f.status === "processed").length || 0}</div>
                <div className="text-xs text-muted-foreground">מעובד</div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <FilePreviewDialog
        open={!!preview}
        onOpenChange={(v) => !v && setPreview(null)}
        file={preview}
      />
    </div>
  );
}

