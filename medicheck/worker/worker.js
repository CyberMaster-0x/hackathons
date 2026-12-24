/* MediCheck AI Report Intelligence: Cloudflare Worker.
   The Gemini API key lives ONLY as a Worker secret (env.GEMINI_API_KEY),
   set with: wrangler secret put GEMINI_API_KEY
   It must never be placed in frontend code, GitHub, or wrangler.toml.
   The Worker extracts structured signals from a free text report.
   It does not decide guilt, authenticity, or enforcement action.
   The deterministic MediCheck rules engine scores patterns separately,
   and a human reviewer makes every decision. */

const ALLOWED_ORIGINS = new Set([
  "https://cybermaster-0x.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://cybermaster-0x.github.io",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) }
  });
}
function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
export function validateExtraction(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const fields = ["medicine", "batch", "seller", "location", "category", "summary"];
  const out = {};
  for (const field of fields) {
    if (typeof raw[field] !== "string") return null;
    out[field] = raw[field].trim().slice(0, field === "summary" ? 600 : 160);
  }
  if (!Array.isArray(raw.warningIndicators) ||
      raw.warningIndicators.some((x) => typeof x !== "string")) return null;
  out.warningIndicators = raw.warningIndicators.map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 8);
  const confidence = Number(raw.confidence);
  if (!Number.isFinite(confidence)) return null;
  out.confidence = Math.max(0, Math.min(1, confidence));
  return out;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/analyse") {
      return json({ error: "Not found" }, 404, origin);
    }
    if (!env.GEMINI_API_KEY) {
      return json({ error: "AI unavailable: server key not configured" }, 503, origin);
    }
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, origin); }
    const reportText = cleanText(body && body.reportText, 4000);
    if (reportText.length < 10) return json({ error: "reportText is required" }, 400, origin);

    const model = cleanText(env.GEMINI_MODEL, 80) || "gemini-2.5-flash";
    const prompt = [
      "Extract structured signals from this suspected medicine report.",
      "Return only the requested JSON fields.",
      "Do not decide whether a medicine is counterfeit, do not accuse any seller,",
      "and do not recommend enforcement. A human reviewer decides.",
      "Use empty strings for unknown fields.",
      "",
      "Report:",
      reportText
    ].join("\n");

    let response;
    try {
      response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" +
          encodeURIComponent(model) + ":generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  medicine: { type: "STRING" },
                  batch: { type: "STRING" },
                  seller: { type: "STRING" },
                  location: { type: "STRING" },
                  category: { type: "STRING" },
                  warningIndicators: { type: "ARRAY", items: { type: "STRING" } },
                  summary: { type: "STRING" },
                  confidence: { type: "NUMBER" }
                },
                required: ["medicine", "batch", "seller", "location", "category",
                           "warningIndicators", "summary", "confidence"]
              }
            }
          })
        }
      );
    } catch {
      return json({ error: "AI unavailable: model request failed" }, 502, origin);
    }
    if (!response.ok) return json({ error: "AI unavailable: model request failed" }, 502, origin);

    let data;
    try { data = await response.json(); } catch { return json({ error: "AI unavailable: invalid model response" }, 502, origin); }
    const text = data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    let parsed;
    try { parsed = JSON.parse(text); } catch { return json({ error: "AI unavailable: invalid model JSON" }, 502, origin); }
    const extraction = validateExtraction(parsed);
    if (!extraction) return json({ error: "AI unavailable: extraction failed validation" }, 502, origin);

    return json({
      source: "gemini",
      model: model,
      extraction: extraction,
      humanReviewRequired: true
    }, 200, origin);
  }
};
