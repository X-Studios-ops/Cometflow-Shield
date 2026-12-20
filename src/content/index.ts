import { analyzePageChecks } from "@/page-checks";
import { decideFormGuard } from "@/form-guard";
import { isTrustedHost } from "@/trusted";

function collectPageData() {
  const protocol = window.location.protocol;
  const pageHost = window.location.hostname;
  const forms = Array.from(document.querySelectorAll("form")).map((form) => {
    const inputs = Array.from(form.querySelectorAll("input"));
    const hasPassword = inputs.some((i) => i.type === "password");
    const hasCard = inputs.some((i) => {
      const ac = (i.getAttribute("autocomplete") || "").toLowerCase();
      const name = (i.name || i.id || "").toLowerCase();
      return ac.includes("cc-number") || ac.includes("cc-csc") || name.includes("card") || name.includes("cvv");
    });
    let actionHost = pageHost;
    try {
      const action = form.getAttribute("action") || "";
      if (action) {
        const u = new URL(action, window.location.href);
        actionHost = u.hostname;
      }
    } catch {
      actionHost = pageHost;
    }
    return { hasPassword, hasCard, actionHost, pageHost };
  });

  const iframes = Array.from(document.querySelectorAll("iframe"));
  let hiddenIframeCount = 0;
  for (const iframe of iframes) {
    const style = window.getComputedStyle(iframe);
    const w = iframe.width || iframe.clientWidth;
    const h = iframe.height || iframe.clientHeight;
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.opacity === "0" ||
      w === 0 ||
      h === 0
    ) {
      hiddenIframeCount += 1;
    }
  }

  // mixed content count (page HTTPS, resources HTTP)
  let mixedContentCount = 0;
  if (protocol === "https:") {
    const selectors = ["img[src]", "script[src]", "link[href]", "iframe[src]", "audio[src]", "video[src]", "source[src]"];
    const nodes = document.querySelectorAll(selectors.join(","));
    for (const node of Array.from(nodes)) {
      const url = (node as any).src || (node as any).href;
      if (typeof url === "string" && url.startsWith("http://")) {
        mixedContentCount += 1;
        if (mixedContentCount >= 20) break;
      }
    }
  }

  // resource hosts
  const resourceHosts: string[] = [];
  const srcNodes = document.querySelectorAll("[src],[href]");
  for (const node of Array.from(srcNodes)) {
    const url = (node as any).src || (node as any).href;
    if (typeof url === "string" && /^https?:/i.test(url)) {
      try {
        resourceHosts.push(new URL(url).hostname);
      } catch {
        /* noop */
      }
    }
  }

  return { protocol, forms, hiddenIframeCount, mixedContentCount, resourceHosts, pageHost };
}

function runChecks() {
  try {
    const data = collectPageData();
    const findings = analyzePageChecks({
      protocol: data.protocol,
      forms: data.forms,
      hiddenIframeCount: data.hiddenIframeCount,
      mixedContentCount: data.mixedContentCount,
    });
    return { findings, resourceHosts: data.resourceHosts, pageHost: data.pageHost };
  } catch {
    return { findings: [], resourceHosts: [], pageHost: window.location.hostname };
  }
}

// Settings cache
let formGuardEnabled = true;
let trustedSites: string[] = [];
let pageRiskScore: number | null = null;

async function loadSettingsCache() {
  try {
    const res = await chrome.storage.local.get(["cometflow:settings", "cometflow:trustedSites"]);
    const s = (res["cometflow:settings"] ?? {}) as { formGuardEnabled?: boolean };
    formGuardEnabled = s.formGuardEnabled !== false;
    trustedSites = (res["cometflow:trustedSites"] as string[]) ?? [];
  } catch {
    /* noop */
  }
  try {
    const res = await chrome.storage.local.get("cometflow:lastScan");
    const scan = res["cometflow:lastScan"] as { url?: string; score?: number } | undefined;
    if (scan && typeof scan.score === "number" && scan.url && scan.url === window.location.href) {
      pageRiskScore = scan.score;
    } else {
      pageRiskScore = null;
    }
  } catch {
    /* noop */
  }
}

loadSettingsCache();
chrome.storage.onChanged.addListener(() => loadSettingsCache());

// Form guard dialog
const allowedForms = new WeakSet<HTMLFormElement>();

function isSubmitButton(el: HTMLElement): boolean {
  if (el.tagName === "BUTTON") return (el as HTMLButtonElement).type === "submit";
  if (el.tagName === "INPUT") return (el as HTMLInputElement).type === "submit" || (el as HTMLInputElement).type === "image";
  return false;
}

function getForm(el: HTMLElement): HTMLFormElement | null {
  if (el instanceof HTMLFormElement) return el;
  return (el as any).form || el.closest("form");
}

function hasFilledSensitive(form: HTMLFormElement): { password: boolean; card: boolean } {
  const inputs = Array.from(form.querySelectorAll("input"));
  let password = false;
  let card = false;
  for (const i of inputs) {
    if (i.type === "password" && i.value) password = true;
    const ac = (i.getAttribute("autocomplete") || "").toLowerCase();
    const name = (i.name || i.id || "").toLowerCase();
    const isCard = ac.includes("cc-number") || ac.includes("cc-csc") || name.includes("card") || name.includes("cvv");
    if (isCard && i.value) card = true;
  }
  return { password, card };
}

function evaluateForm(form: HTMLFormElement) {
  const inputs = Array.from(form.querySelectorAll("input"));
  const hasPassword = inputs.some((i) => i.type === "password");
  const hasCard = inputs.some((i) => {
    const ac = (i.getAttribute("autocomplete") || "").toLowerCase();
    const name = (i.name || i.id || "").toLowerCase();
    return ac.includes("cc-number") || ac.includes("cc-csc") || name.includes("card") || name.includes("cvv");
  });
  const filled = hasFilledSensitive(form);
  let actionHost = window.location.hostname;
  try {
    const action = form.getAttribute("action") || "";
    if (action) actionHost = new URL(action, window.location.href).hostname;
  } catch {
    /* noop */
  }
  return decideFormGuard({
    pageProtocol: window.location.protocol,
    pageHost: window.location.hostname,
    formActionHost: actionHost,
    hasPassword,
    hasCard,
    hasFilledPassword: filled.password,
    hasFilledCard: filled.card,
    pageRiskScore,
    trusted: isTrustedHost(window.location.hostname, trustedSites),
    enabled: formGuardEnabled,
  });
}

function removeDialog() {
  const el = document.getElementById("cometflow-form-guard");
  if (el) el.remove();
}

function showGuardDialog(reasons: string[], targetHost: string, onStay: () => void, onSend: () => void) {
  removeDialog();
  const overlay = document.createElement("div");
  overlay.id = "cometflow-form-guard";
  overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.45);font-family:system-ui,sans-serif;";
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const box = document.createElement("div");
  box.style.cssText = "max-width:360px;width:90%;background:#fff;border-radius:16px;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.2);";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-labelledby", "cf-title");
  box.innerHTML = `
    <div id="cf-title" style="font-weight:600;font-size:16px;color:#0f172a;margin-bottom:8px;">Cometflow Shield</div>
    <div style="font-size:13px;color:#334155;margin-bottom:8px;">This form may be risky:</div>
    <ul style="font-size:12px;color:#475569;margin:0 0 10px 18px;padding:0;">${reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    <div style="font-size:12px;color:#64748b;margin-bottom:14px;">Target host: ${esc(targetHost)}</div>
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      <button id="cf-stay" aria-label="Stay here" style="padding:8px 12px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;color:#0f172a;font-size:12px;cursor:pointer;">Stay here</button>
      <button id="cf-send" aria-label="Send anyway" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;cursor:pointer;">Send anyway</button>
    </div>
  `;
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  const stay = box.querySelector("#cf-stay") as HTMLButtonElement;
  const send = box.querySelector("#cf-send") as HTMLButtonElement;
  stay.focus();
  stay.onclick = () => { onStay(); };
  send.onclick = () => { onSend(); };
  const keyHandler = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") { onStay(); document.removeEventListener("keydown", keyHandler); }
  };
  document.addEventListener("keydown", keyHandler);
}

function handleForm(form: HTMLFormElement, e?: Event) {
  if (allowedForms.has(form)) return false;
  const decision = evaluateForm(form);
  if (!decision.risky) return false;
  if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
  showGuardDialog(decision.reasons, decision.targetHost, () => {
    removeDialog();
  }, () => {
    allowedForms.add(form);
    removeDialog();
    try { form.submit(); } catch { /* noop */ }
  });
  return true;
}

document.addEventListener("submit", (e) => {
  const form = e.target as HTMLFormElement;
  if (!form || form.nodeName !== "FORM") return;
  handleForm(form, e);
}, true);

document.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;
  if (!target || !isSubmitButton(target)) return;
  const form = getForm(target);
  if (!form || allowedForms.has(form)) return;
  const decision = evaluateForm(form);
  if (!decision.risky) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  showGuardDialog(decision.reasons, decision.targetHost, () => {
    removeDialog();
  }, () => {
    allowedForms.add(form);
    removeDialog();
    try { form.submit(); } catch { /* noop */ }
  });
}, true);

// Run page checks once per load
let checksDone = false;
function sendChecks() {
  if (checksDone) return;
  checksDone = true;
  const { findings, resourceHosts, pageHost } = runChecks();
  try {
    chrome.runtime.sendMessage({ type: "PAGE_CHECKS", findings, url: window.location.href });
    chrome.runtime.sendMessage({ type: "RESOURCE_HOSTS", hosts: resourceHosts, pageHost });
  } catch {
    /* noop */
  }
}

if (document.readyState === "complete") {
  setTimeout(sendChecks, 0);
} else {
  window.addEventListener("load", () => setTimeout(sendChecks, 0), { once: true });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "INSPECT_PAGE") {
    try {
      const title = document.title || "";
      const links = Array.from(document.querySelectorAll("a")).slice(0, 50).map((a) => a.href);
      sendResponse({ ok: true, title, linkCount: links.length });
    } catch (e) {
      sendResponse({ ok: false, error: String(e) });
    }
    return true;
  }
  if (message?.type === "GET_PAGE_CHECKS") {
    const { findings } = runChecks();
    sendResponse({ findings });
    return true;
  }
  if (message?.type === "GET_RESOURCE_HOSTS") {
    const { resourceHosts, pageHost } = runChecks();
    sendResponse({ hosts: resourceHosts, pageHost });
    return true;
  }
  return false;
});
