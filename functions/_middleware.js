// Zugriffs-Log für collectview.site: schickt je Anfrage eine Zeile an den Log-Eingang auf fornetta.
// Ohne die Variable LOG_KEY passiert nichts. Query-Strings werden entfernt (nur utm_* bleibt), damit keine Tokens ins Log gelangen.
export async function onRequest(context) {
  const res = await context.next();
  const key = context.env.LOG_KEY;
  if (key) {
    try {
      const r = context.request, u = new URL(r.url);
      const utm = [...u.searchParams].filter(([k]) => k.startsWith("utm_")).map(([k, v]) => k + "=" + v).join("&");
      const rec = {
        t: new Date().toISOString(), ip: r.headers.get("cf-connecting-ip") || "", land: r.headers.get("cf-ipcountry") || "",
        ua: r.headers.get("user-agent") || "", path: u.pathname + (utm ? "?" + utm : ""), ref: r.headers.get("referer") || "", st: res.status, m: r.method,
      };
      context.waitUntil(fetch("https://driftware.online/logeingang", {
        method: "POST", headers: { "content-type": "application/json", "x-log-key": key }, body: JSON.stringify(rec),
      }).catch(() => {}));
    } catch (e) { /* Log darf die Seite nie stören */ }
  }
  return res;
}
