import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePlans } from "@/context/PlansContext";
import { Link, useNavigate } from "react-router-dom";
import FileUploader from "@/components/app/FileUploader";

export default function Index() {
  const { plans, createPlan } = usePlans();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const latest = useMemo(() => plans.slice(0, 4), [plans]);

  const onCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const p = await createPlan({ name, description: desc });
      setName("");
      setDesc("");
      navigate("/plans");
    } catch (error) {
      console.error('Error creating plan:', error);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-10" dir="rtl">
      <section className="text-center py-10">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">ממשק מקצועי לניהול תכניות וקבצים</h1>
        <p className="mt-3 text-muted-foreground max-w-3xl mx-auto">צרו תכנית, העלו אליה קבצים, נתחו אותם באמצעות צ'אט AI, סדרו, מחקו והעבירו בין תכניות—all במקום אחד.</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to="/plans" className="inline-flex"><Button size="lg">פתיחת התכניות</Button></Link>
          <a href="#create" className="inline-flex"><Button size="lg" variant="secondary">יצירת תכנית חדשה</Button></a>
        </div>
      </section>

      <section id="create" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4">יצירת תכנית</h2>
          <form onSubmit={onCreate} className="space-y-4">
            <div>
              <Label htmlFor="name">שם התכנית</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="למשל: פרויקט שיווק" />
            </div>
            <div>
              <Label htmlFor="desc">תיאור</Label>
              <Textarea id="desc" value={desc} onChange={e => setDesc(e.target.value)} placeholder="תיאור קצר לתכנית" />
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={!name.trim()}>יצירת תכנית</Button>
              <Button type="button" variant="outline" onClick={() => { setName(""); setDesc(""); }}>איפוס</Button>
            </div>
          </form>
        </Card>
        
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4">תכניות אחרונות</h2>
          <div className="space-y-3">
            {latest.length > 0 ? (
              latest.map(p => (
                <div key={p.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-sm text-muted-foreground">{p.files?.length || 0} קבצים</div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(p.createdAt).toLocaleDateString("he-IL")}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-muted-foreground py-8">
                אין תכניות עדיין. צרו את התכנית הראשונה שלכם!
              </div>
            )}
          </div>
          {latest.length > 0 && (
            <div className="mt-4">
              <Link to="/plans">
                <Button variant="outline" className="w-full">צפייה בכל התכניות</Button>
              </Link>
            </div>
          )}
        </Card>
      </section>

      {latest.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6 text-center">העלאת קבצים מהירה</h2>
          <Card className="p-6 max-w-2xl mx-auto">
            <div className="text-center mb-4">
              <p className="text-muted-foreground">בחרו תכנית והעלו קבצים ישירות</p>
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="quick-plan">בחירת תכנית</Label>
                <select id="quick-plan" className="w-full p-2 border rounded-md">
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <FileUploader planId={plans[0]?.id} />
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}

