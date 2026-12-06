// Admin-only list of the curated security review items. Kept server-side so the
// details never ship in the public JS bundle.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const FINDINGS = [
  { id: "csv-injection", source: "Lovable", severity: "high", title: "CSV formula injection in subscriber export", location: "src/pages/Admin.tsx — handleExportCSV", status: "fixed", note: "Added csvSafe() that prefixes =/+/-/@ with a single quote and escapes quotes." },
  { id: "rls-user-roles", source: "Lovable", severity: "critical", title: "user_roles must be locked down via RLS + security-definer", location: "public.user_roles", status: "fixed", note: "RLS on, reads only via has_role() SECURITY DEFINER; no client write paths." },
  { id: "leaked-password", source: "Lovable", severity: "medium", title: "Leaked-password (HIBP) check enabled on email auth", location: "Auth settings", status: "fixed", note: "password_hibp_enabled = true." },
  { id: "csp-referrer", source: "Manual", severity: "medium", title: "Security headers: Referrer-Policy + CSP meta", location: "index.html", status: "fixed", note: "Added strict-origin-when-cross-origin and a Content-Security-Policy meta. HSTS / X-Frame-Options are applied at the Lovable edge." },
  { id: "form-honeypot", source: "Manual", severity: "low", title: "Honeypot + server-side rate limit on public forms", location: "Contact form, NewsletterSignup, supabase/functions/public-submit", status: "fixed", note: "Hidden 'website' field, and server-side rate limits (IP and IP+email hash) enforced in the public-submit edge function." },
  { id: "admin-bundle-leak", source: "Lovable", severity: "high", title: "Security review list shipped in public bundle", location: "src/pages/SecurityAudit.tsx", status: "fixed", note: "List moved to the admin-only security-findings function." },
  { id: "contact-email-dos", source: "Lovable", severity: "medium", title: "Contact form could be blocked by email", location: "supabase/functions/public-submit", status: "fixed", note: "Per-email limit is now keyed by IP + email." },
  { id: "wiz", source: "Wiz", severity: "info", title: "Workspace-level Wiz scan", location: "Lovable Security tab", status: "open", note: "Wiz runs at the workspace level. No findings reported in the latest run." },
  { id: "aikido", source: "Aikido", severity: "info", title: "Dependency / SAST scan", location: "npm audit + Aikido", status: "open", note: "No high/critical dependency findings in the latest scan." },
];

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json(401, { error: "Unauthorized" });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await supabase.auth.getUser(authHeader.slice(7));
  if (userErr || !userData.user) return json(401, { error: "Unauthorized" });
  const { data: isAdmin, error: roleErr } = await supabase.rpc("has_role", { _role: "admin" });
  if (roleErr || isAdmin !== true) return json(403, { error: "Forbidden" });

  return json(200, { findings: FINDINGS });
});
