/**
 * Decides whether the site shows demo data.
 *
 * Demo mode is on when no SportMonks key is set or when SportMonks refuses the
 * key. A key is checked with one small request, and the answer is kept for a
 * while. A network fault, a rate limit or a SportMonks outage does not turn
 * demo mode on: with a valid key, those must show as errors, not as demo data.
 */
import axios from "axios";

const CHECK_INTERVAL_MS = 10 * 60 * 1000;
const RETRY_INTERVAL_MS = 30 * 1000;
const CHECK_TIMEOUT_MS = 5000;

export const sportmonksBaseUrl =
  process.env.SPORTMONKS_BASE_URL || "https://api.sportmonks.com/v3/football";

let current: { demo: Promise<boolean>; expiresAt: number } | null = null;

export function getSportmonksToken(): string {
  return (process.env.SPORTMONKS_API_TOKEN || "").trim();
}

async function checkKey(token: string): Promise<boolean> {
  try {
    const response = await axios.get("/leagues", {
      baseURL: sportmonksBaseUrl,
      headers: { Authorization: token },
      params: { per_page: 1 },
      timeout: CHECK_TIMEOUT_MS,
      validateStatus: () => true,
    });
    const refused = response.status === 401 || response.status === 403;
    if (refused) {
      console.warn("SportMonks refused the API key, so demo data is shown.");
    }
    return refused;
  } catch {
    if (current) current.expiresAt = Date.now() + RETRY_INTERVAL_MS;
    return false;
  }
}

export function isDemoMode(): Promise<boolean> {
  const token = getSportmonksToken();
  if (!token) return Promise.resolve(true);
  if (!current || current.expiresAt <= Date.now()) {
    current = {
      demo: checkKey(token),
      expiresAt: Date.now() + CHECK_INTERVAL_MS,
    };
  }
  return current.demo;
}

/** Call when a request is refused as unauthenticated between two checks. */
export function switchToDemoMode(): void {
  current = {
    demo: Promise.resolve(true),
    expiresAt: Date.now() + CHECK_INTERVAL_MS,
  };
}
