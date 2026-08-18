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
  localStorage.setItem(ADMISSION_KEY, type);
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
