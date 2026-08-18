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

export function friendlyError(err: unknown): string {
  const raw = err && typeof err === "object" && "message" in err ? String((err as Error).message) : String(err || "");
  const text = raw.toLowerCase();
  if (text.includes("incorrect otp") || text.includes("otp expired") || text.includes("no otp") || text.includes("too many incorrect")) {
    return "OTP चुकीचा आहे. पुन्हा प्रयत्न करा.";
  }
  if (text.includes("10-digit") || text.includes("mobile")) {
    return "कृपया योग्य 10 अंकी Mobile Number टाका.";
  }
  if (text.includes("percentile")) {
    return "कृपया योग्य Percentile टाका.";
  }
  if (text.includes("diploma")) {
    return "कृपया योग्य Diploma Percentage टाका.";
  }
  if (text.includes("consent")) {
    return "पुढे जाण्यासाठी सहमती आवश्यक आहे.";
  }
  if (text.includes("not authenticated") || text.includes("401")) {
    return "Login करा. सत्र संपले आहे.";
  }
  if (text.includes("premium") || text.includes("402")) {
    return "ही सुविधा Premium आहे. योग्य क्रम मिळवण्यासाठी Premium घ्या.";
  }
  if (text.includes("complete your student profile") || text.includes("fe profile requires") || text.includes("dse profile requires")) {
    return "कृपया आधी तुमची माहिती भरा.";
  }
  if (text.includes("select colleges first")) {
    return "कृपया आधी कॉलेज निवडा.";
  }
  if (text.includes("maximum")) {
    return "तुम्ही ठरवलेल्या संख्येपेक्षा जास्त कॉलेज निवडता येणार नाहीत.";
  }
  if (text.includes("internal") || text.includes("request failed") || text.includes("500")) {
    return "काहीतरी अडचण आली आहे. कृपया पुन्हा प्रयत्न करा.";
  }
  if (raw && raw.length < 140 && !text.includes("traceback") && !text.includes("validationerror")) {
    return raw;
  }
  return "काहीतरी अडचण आली आहे. कृपया पुन्हा प्रयत्न करा.";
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
  "ही AI ची शिफारस आहे. अंतिम CAP form submission करण्यापूर्वी अधिकृत नियम आणि माहिती तपासा. प्रवेशाची हमी नाही.";

export const TAGLINE = "तुमच्या प्रवेशासाठी योग्य कॉलेज निवडण्यास मदत";
