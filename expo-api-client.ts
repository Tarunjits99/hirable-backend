import { getAuth } from 'firebase/auth';

// ── CONFIG ────────────────────────────────────────────────────────
// LOCAL: replace with your computer's IP when testing on phone
// PRODUCTION: replace with your Railway URL after deploying
const BASE_URL = __DEV__
  ? 'http://YOUR_LOCAL_IP:3000'        // e.g. 'http://192.168.1.42:3000'
  : 'https://resumeiq-backend.railway.app';  // your deployed URL

// ── AUTH HEADER ───────────────────────────────────────────────────
async function getAuthHeader(): Promise<Record<string, string>> {
  const user = getAuth().currentUser;
  if (!user) throw new Error('Not logged in');
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

// ── BASE FETCH ────────────────────────────────────────────────────
async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = await getAuthHeader();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

// ── USER ──────────────────────────────────────────────────────────
export async function getMe() {
  return apiFetch('/api/users/me');
}

export async function updateProfile(data: { name?: string; targetRole?: string; targetLocation?: string }) {
  return apiFetch('/api/users/me', { method: 'PUT', body: JSON.stringify(data) });
}

// ── RESUMES ───────────────────────────────────────────────────────
export async function getResumes() {
  return apiFetch('/api/resumes');
}

export async function getResume(id: string) {
  return apiFetch(`/api/resumes/${id}`);
}

export async function createResume(data: { name: string; targetRole: string; content: object }) {
  return apiFetch('/api/resumes', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateResume(id: string, data: object) {
  return apiFetch(`/api/resumes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteResume(id: string) {
  return apiFetch(`/api/resumes/${id}`, { method: 'DELETE' });
}

// ── ATS SCORER ────────────────────────────────────────────────────
export async function scoreResume(resumeText: string, jobDescription: string, resumeId?: string) {
  return apiFetch('/api/ats/score', {
    method: 'POST',
    body: JSON.stringify({ resumeText, jobDescription, resumeId }),
  });
}

export async function getATSHistory() {
  return apiFetch('/api/ats/history');
}

// ── AI REWRITER ───────────────────────────────────────────────────
export async function rewriteResume(bullets: string[], targetRole: string, missingKeywords: string[], company?: string) {
  return apiFetch('/api/ai/rewrite', {
    method: 'POST',
    body: JSON.stringify({ bullets, targetRole, missingKeywords, company }),
  });
}

export async function generateSummary(resumeData: object, targetRole: string, jobDescription: string) {
  return apiFetch('/api/ai/summary', {
    method: 'POST',
    body: JSON.stringify({ resumeData, targetRole, jobDescription }),
  });
}

// ── COVER LETTER ──────────────────────────────────────────────────
export async function generateCoverLetter(
  resumeText: string, jobDescription: string,
  company: string, role: string,
  tone: 'professional' | 'enthusiastic' | 'concise' = 'professional'
) {
  return apiFetch('/api/ai/cover-letter', {
    method: 'POST',
    body: JSON.stringify({ resumeText, jobDescription, company, role, tone }),
  });
}

// ── INTERVIEW COACH ───────────────────────────────────────────────
export async function getInterviewQuestions(role: string, company: string, category: string, resumeSummary?: string) {
  return apiFetch('/api/ai/interview/questions', {
    method: 'POST',
    body: JSON.stringify({ role, company, category, resumeSummary }),
  });
}

export async function scoreInterviewAnswer(question: string, answer: string, role: string) {
  return apiFetch('/api/ai/interview/score', {
    method: 'POST',
    body: JSON.stringify({ question, answer, role }),
  });
}

// ── JOB MATCHING ──────────────────────────────────────────────────
export async function matchJobs(role: string, location: string, skills: string[], summary: string, remote = false) {
  return apiFetch('/api/ai/jobs/match', {
    method: 'POST',
    body: JSON.stringify({ role, location, skills, summary, remote }),
  });
}

// ── APPLICATIONS ──────────────────────────────────────────────────
export async function getApplications() {
  return apiFetch('/api/ai/applications');
}

export async function addApplication(data: { company: string; role: string; resumeId?: string; jobUrl?: string }) {
  return apiFetch('/api/ai/applications', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateApplicationStatus(id: string, status: string, notes?: string) {
  return apiFetch(`/api/ai/applications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, notes }),
  });
}
