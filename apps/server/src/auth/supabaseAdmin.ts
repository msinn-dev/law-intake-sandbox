import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client used only to verify tokens issued by Supabase Auth
 * (`auth.getUser`). Null when unconfigured so auth-gated routes can respond
 * with a clear 503 instead of throwing at import time.
 */
export const supabaseAdmin =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    : null;
