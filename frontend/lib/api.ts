export type AdmissionType = "FE" | "DSE";

const TOKEN_KEY = "capai_token";
const ADMISSION_KEY = "capai_admission";
const ANALYSIS_KEY = "capai_analysis";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMISSION_KEY);
  localStorage.removeItem(ANALYSIS_KEY);
}

export function setAdmission(type: AdmissionType) {
  if (typeof window === "undefined") return;
  const prev = localStorage.getItem(ADMISSION_KEY);
  localStorage.setItem(ADMISSION_KEY, type);
  if (prev && prev !== type) localStorage.removeItem(ANALYSIS_KEY);
}

export function clearAnalysis() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ANALYSIS_KEY);
}

export async function saveAnalysis(partial: Record<string, unknown>) {
  const type = getAdmission();
  let id = getAnalysisId();
  if (id) {
    try {
      const cur = await api<{ admission_type: string; id: string }>(`/api/analyses/${id}`);
      if (cur.admission_type !== type) id = null;
    } catch {
      id = null;
    }
  }
  const a = id
    ? await api<{ id: string }>(`/api/analyses/${id}`, { method: "PATCH", body: JSON.stringify(partial) })
    : await api<{ id: string }>("/api/analyses", {
        method: "POST",
        body: JSON.stringify({ admission_type: type, cap_round: 1, max_options: 20, ...partial }),
      });
  setAnalysisId(a.id);
  return a;
}

export function getAdmission(): AdmissionType {
  if (typeof window === "undefined") return "FE";
  return (localStorage.getItem(ADMISSION_KEY) as AdmissionType) || "FE";
}

export function setAnalysisId(id: string) {
  localStorage.setItem(ANALYSIS_KEY, id);
}

export function getAnalysisId() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ANALYSIS_KEY);
}

export function admissionLabel(type: AdmissionType) {
  return type === "DSE"
    ? "DSE Engineering CAP Admission 2026–27"
    : "FE Engineering CAP Admission 2026–27";
}

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(init.body ? { "Content-Type": "application/json" } : {}),
    ...(init.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { ...init, headers });
  if (res.status === 401) {
    clearSession();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Not authenticated");
  }
  if (!res.ok) {
    let detail = "Request failed";
    try {
      const data = await res.json();
      detail = data.detail || JSON.stringify(data);
    } catch {
      detail = await res.text();
    }
    const err = new Error(typeof detail === "string" ? detail : JSON.stringify(detail)) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/pdf")) {
    return (await res.blob()) as T;
  }
  return res.json();
}

export const DISCLAIMER =
  "Admission predictions are estimates based on historical and available data. They do not guarantee admission. Actual allotment depends on official CAP rules, seat availability, applicant preferences, merit and competition for the relevant year. Students must verify the final official CAP information before submission.";
