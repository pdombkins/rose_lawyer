-- Jev (TypeSafe) structured judgment joins the per-user API key providers.
-- Without widening this CHECK, saving a personal Jev key under
-- Account -> API keys fails with a constraint violation. Jev is NOT an LLM
-- provider (see backend/src/lib/jev.ts) -- it sits alongside courtlistener,
-- which is likewise a non-LLM capability key.
--
-- Applied directly to Rose.Lawyer (vmdswdlkaxlklgvsvuqi) on 2026-09-23 via
-- the Supabase MCP connector; this file mirrors that change into the repo.

alter table public.user_api_keys
  drop constraint if exists user_api_keys_provider_check;

alter table public.user_api_keys
  add constraint user_api_keys_provider_check
  check (provider = any (array[
    'claude'::text,
    'gemini'::text,
    'openai'::text,
    'openrouter'::text,
    'courtlistener'::text,
    'moonshot'::text,
    'jev'::text
  ]));
