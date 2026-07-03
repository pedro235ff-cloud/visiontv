import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://gkjoltodxwzvyaljcnam.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdram9sdG9keHd6dnlhbGpjbmFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2NjExMTEsImV4cCI6MjA5NzIzNzExMX0.0O8n2CmPzLj9izV1YIwiUef1UcnxE39uJItrSqMP9Uo"
);

export default supabase;