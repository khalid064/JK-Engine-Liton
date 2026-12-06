(() => {
  // Minimal analytics: random browser ID only; no IP, fingerprint, or personal details.
  const client = window.supabase?.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  if (!client) return;
  const makeId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  let visitorId;
  try {
    visitorId = localStorage.getItem("jk_engine_visitor_id");
    if (!visitorId) {
      visitorId = makeId();
      localStorage.setItem("jk_engine_visitor_id", visitorId);
    }
  } catch {
    try {
      visitorId = sessionStorage.getItem("jk_engine_visitor_id") || makeId();
      sessionStorage.setItem("jk_engine_visitor_id", visitorId);
    } catch { return; }
  }
  const pagePath = (location.pathname || "/").slice(0, 180);
  client.from("visitor_events").insert({ visitor_id: visitorId, page_path: pagePath })
    .then(({ error }) => { if (error) console.warn("Visitor analytics could not record this visit."); });
})();