import { useMemo, useState } from "react";
import { usePlans } from "@/context/PlansContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import PlanDashboard from "@/components/app/PlanDashboard";

export default function PlansPage() {
  const { plans, createPlan } = usePlans();
  const [selectedId, setSelectedId] = useState(plans[0]?.id ?? "");

  const selected = useMemo(() => plans.find(p => p.id === selectedId) ?? plans[0], [plans, selectedId]);

  const onNewPlan = async () => {
    try {
      const p = await createPlan({ name: "תכנית חדשה", description: "" });
      setSelectedId(p.id);
    } catch (error) {
      console.error('Error creating plan:', error);
    }
  };

  // Update selected plan when plans change
  useMemo(() => {
    if (!selected && plans.length > 0) {
      setSelectedId(plans[0].id);
    }
  }, [plans, selected]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6" dir="rtl">
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-extrabold">תכניות</h1>
            <Button onClick={onNewPlan}>יצירת תכנית</Button>
          </div>
          <div className="space-y-2">
            {plans.map(p => (
              <Card
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`p-4 cursor-pointer transition ${selected?.id === p.id ? "ring-2 ring-primary" : "hover:bg-muted"}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold">{p.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">{new Date(p.createdAt).toLocaleDateString("he-IL")}</div>
                  </div>
                  <div className="text-sm text-muted-foreground">{p.files?.length || 0} קבצים</div>
                </div>
              </Card>
            ))}
            {plans.length === 0 && (
              <Card className="p-4 text-center text-muted-foreground">אין תכניות עדיין</Card>
            )}
          </div>
        </div>
        <div className="lg:col-span-3">
          {selected ? (
            <PlanDashboard plan={selected} />
          ) : (
            <Card className="p-8 text-center text-muted-foreground">בחרו תכנית כדי לראות את הקבצים והצ'אט</Card>
          )}
        </div>
      </div>
    </div>
  );
}

