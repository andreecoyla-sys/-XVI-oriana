const SUPABASE_URL = "https://lqdltaoexdmghmexviek.supabase.co";
const SUPABASE_KEY = "sb_publishable_Zw5PGpPRp_AvPFucZmGhxQ_If8yFcUb";

window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
window.orianaDb = window.supabaseClient;
window.ORIANA_TABLE = "invitados_oriana";