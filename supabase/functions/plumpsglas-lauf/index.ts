// Supabase Edge Function "plumpsglas-lauf" (Deno). Die Logik steht in handler.js (unter Node getestet).
// Deploy: npx supabase functions deploy plumpsglas-lauf --project-ref <ref> --no-verify-jwt (Sitzung prüft handler.js).
// engine.js ist eine Kopie aus public/spiele/plumpsglas/ (node tools/edge-sync.mjs).
import { behandle } from './handler.js';

Deno.serve((req: Request) => behandle(req, {
  url: Deno.env.get('SUPABASE_URL') ?? '',
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
}));
