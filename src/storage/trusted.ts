const KEY_TRUSTED = "cometflow:trustedSites";

function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && !!chrome.storage && !!chrome.storage.local;
}

export async function loadTrustedSites(): Promise<string[]> {
  if (!hasChromeStorage()) {
    try {
      const raw = localStorage.getItem(KEY_TRUSTED);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }
  const res = await chrome.storage.local.get(KEY_TRUSTED);
  return (res[KEY_TRUSTED] as string[]) ?? [];
}

export async function saveTrustedSites(sites: string[]): Promise<void> {
  if (!hasChromeStorage()) {
    try {
      localStorage.setItem(KEY_TRUSTED, JSON.stringify(sites));
    } catch {
      /* noop */
    }
    return;
  }
  await chrome.storage.local.set({ [KEY_TRUSTED]: sites });
}
