/* Alamat proyek Supabase untuk sinkronisasi. Kunci "publishable"/"anon" memang untuk dipakai di browser;
   yang melindungi data adalah login dan aturan RLS di docs/supabase.sql.
   JANGAN pernah menaruh kunci "secret" atau "service_role" di sini.
   null = fitur sinkronisasi disembunyikan. Contoh: { url: 'https://xxxx.supabase.co', key: 'sb_publishable_...' } */
window.MC_SUPABASE = {
  url: 'https://mcnenitifqrkhwqdycqa.supabase.co',
  key: 'sb_publishable_vJiFnDLwyulSR7F3lM7WNA_NEyufU0W'
};