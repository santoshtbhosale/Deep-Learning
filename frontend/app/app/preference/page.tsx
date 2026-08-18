"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, friendlyError, getAnalysisId } from "@/lib/api";
import { ErrorText, PageTitle } from "@/components/ui";
import SortableList from "@/components/SortableList";

export default function PreferencePage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const id = getAnalysisId();
    if (!id) {
      setErr("कृपया आधी कॉलेज निवडा.");
      return;
    }
    api<any>(`/api/analyses/${id}/options`)
      .then((r) => setItems(r.items || []))
      .catch((e) => setErr(friendlyError(e)));
  }, []);

  async function saveOrder(next = items) {
    const id = getAnalysisId();
    if (!id) return;
    setSaving(true);
    try {
      await api(`/api/analyses/${id}/options`, {
        method: "PUT",
        body: JSON.stringify({
          items: next.map((x: any) => ({ college_id: x.college_id, branch_id: x.branch_id })),
        }),
      });
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  async function aiOrder() {
    setErr("");
    const id = getAnalysisId();
    if (!id) return;
    await saveOrder();
    try {
      await api(`/api/analyses/${id}/recommended`);
      router.push("/app/ranking");
    } catch (e: any) {
      if (e.status === 402) router.push("/app/premium");
      else setErr(friendlyError(e));
    }
  }

  async function manual() {
    await saveOrder();
    router.push("/app/final");
  }

  return (
    <div className="space-y-4">
      <PageTitle title="कॉलेजचा क्रम ठरवा" subtitle="तुम्हाला सर्वात आधी कोणत्या कॉलेजमध्ये प्रवेश हवा आहे ते वर ठेवा." />
      <ErrorText>{err}</ErrorText>
      <SortableList
        items={items}
        onChange={(next) => {
          setItems(next);
          saveOrder(next);
        }}
      />
      <button className="btn-primary w-full" onClick={aiOrder} disabled={saving || !items.length}>
        AI कडून योग्य क्रम ठरवा
      </button>
      <button className="btn-ghost w-full" onClick={manual} disabled={!items.length}>
        मी स्वतः क्रम ठरवतो
      </button>
    </div>
  );
}
