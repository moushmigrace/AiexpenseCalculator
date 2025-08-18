import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

export async function getExpensesForUser(userId) {
  if (!userId) {
    console.warn("getExpensesForUser called with empty userId");
    return [];
  }

  console.log("Supabase URL:", process.env.SUPABASE_URL);
  console.log("Supabase Anon Key:", process.env.SUPABASE_ANON_KEY ? "Loaded" : "Missing");
  
  const { data, error } = await supabase
  .from("expenses")
  .select("id, user_id, amount, category, expense_date, notes")
  .eq("user_id", userId);

  console.log("Sample expenses data:", data);
  console.log("Error:", error);

  if (error) {
    console.error("Supabase query error:", error);
    throw error;
  }

  console.log(`Fetched expenses for user ${userId}:`, data);
  return data || [];
}
