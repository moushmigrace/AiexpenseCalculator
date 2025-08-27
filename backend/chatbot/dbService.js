import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

// Basic expense retrieval with pagination and sorting
export async function getExpensesForUser(userId, limit = 10, offset = 0) {
  if (!userId) {
    console.warn("getExpensesForUser called with empty userId");
    return [];
  }

  console.log(`Fetching ${limit} expenses for user ${userId} with offset ${offset}`);

  const { data, error } = await supabase
    .from("expenses")
    .select("id, receipt_id, user_id, amount, category, vendor, expense_date, notes, created_at, receipt")
    .eq("user_id", userId)
    .order("expense_date", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("Supabase query error:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  console.log(`Fetched ${data?.length || 0} expenses for user ${userId}`);
  return data || [];
}

// Get expenses summary with totals and counts
export async function getExpensesSummary(userId, days = 30) {
  if (!userId) {
    console.warn("getExpensesSummary called with empty userId");
    return null;
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await supabase
    .from("expenses")
    .select("amount, expense_date, category")
    .eq("user_id", userId)
    .gte("expense_date", startDate.toISOString().split('T')[0]);

  if (error) {
    console.error("Error fetching expense summary:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return {
      totalAmount: 0,
      totalExpenses: 0,
      avgPerDay: 0,
      period: `${days} days`,
      categories: []
    };
  }

  const totalAmount = data.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
  const avgPerDay = totalAmount / days;
  const categories = [...new Set(data.map(expense => expense.category).filter(Boolean))];

  return {
    totalAmount: Math.round(totalAmount * 100) / 100,
    totalExpenses: data.length,
    avgPerDay: Math.round(avgPerDay * 100) / 100,
    period: `${days} days`,
    categories
  };
}

// Get category breakdown with totals and percentages
export async function getCategoryBreakdown(userId, days = 30) {
  if (!userId) {
    console.warn("getCategoryBreakdown called with empty userId");
    return [];
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await supabase
    .from("expenses")
    .select("amount, category")
    .eq("user_id", userId)
    .gte("expense_date", startDate.toISOString().split('T')[0])
    .not("category", "is", null);

  if (error) {
    console.error("Error fetching category breakdown:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  if (!data || data.length === 0) return [];

  // Group by category and calculate totals
  const categoryTotals = data.reduce((acc, expense) => {
    const category = expense.category || 'Uncategorized';
    const amount = parseFloat(expense.amount || 0);
    
    if (!acc[category]) {
      acc[category] = { total: 0, count: 0 };
    }
    
    acc[category].total += amount;
    acc[category].count += 1;
    
    return acc;
  }, {});

  const totalAmount = Object.values(categoryTotals).reduce((sum, cat) => sum + cat.total, 0);

  // Convert to array and calculate percentages
  const breakdown = Object.entries(categoryTotals).map(([category, data]) => ({
    category,
    total: Math.round(data.total * 100) / 100,
    count: data.count,
    percentage: Math.round((data.total / totalAmount) * 100 * 100) / 100
  })).sort((a, b) => b.total - a.total);

  return breakdown;
}

// Get monthly spending trends
export async function getMonthlyTrends(userId, months = 6) {
  if (!userId) {
    console.warn("getMonthlyTrends called with empty userId");
    return [];
  }

  const { data, error } = await supabase
    .from("expenses")
    .select("amount, expense_date")
    .eq("user_id", userId)
    .gte("expense_date", new Date(new Date().setMonth(new Date().getMonth() - months)).toISOString().split('T')[0])
    .order("expense_date", { ascending: true });

  if (error) {
    console.error("Error fetching monthly trends:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  if (!data || data.length === 0) return [];

  // Group by month-year
  const monthlyTotals = data.reduce((acc, expense) => {
    const date = new Date(expense.expense_date);
    const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const amount = parseFloat(expense.amount || 0);
    
    if (!acc[monthYear]) {
      acc[monthYear] = { total: 0, count: 0, month: date.toLocaleString('default', { month: 'long', year: 'numeric' }) };
    }
    
    acc[monthYear].total += amount;
    acc[monthYear].count += 1;
    
    return acc;
  }, {});

  // Convert to array and sort
  return Object.entries(monthlyTotals).map(([key, data]) => ({
    period: key,
    monthName: data.month,
    total: Math.round(data.total * 100) / 100,
    count: data.count,
    average: Math.round((data.total / data.count) * 100) / 100
  })).sort((a, b) => a.period.localeCompare(b.period));
}

// Search expenses by category, vendor, or notes
export async function searchExpenses(userId, searchTerm, limit = 20) {
  if (!userId || !searchTerm) {
    return [];
  }

  const { data, error } = await supabase
    .from("expenses")
    .select("id, amount, category, vendor, expense_date, notes")
    .eq("user_id", userId)
    .or(`category.ilike.%${searchTerm}%,vendor.ilike.%${searchTerm}%,notes.ilike.%${searchTerm}%`)
    .order("expense_date", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error searching expenses:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  return data || [];
}

// Get expenses by date range
export async function getExpensesByDateRange(userId, startDate, endDate) {
  if (!userId || !startDate || !endDate) {
    return [];
  }

  const { data, error } = await supabase
    .from("expenses")
    .select("id, amount, category, vendor, expense_date, notes")
    .eq("user_id", userId)
    .gte("expense_date", startDate)
    .lte("expense_date", endDate)
    .order("expense_date", { ascending: false });

  if (error) {
    console.error("Error fetching expenses by date range:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  return data || [];
}

// Get top vendors by spending
export async function getTopVendors(userId, days = 30, limit = 10) {
  if (!userId) {
    return [];
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await supabase
    .from("expenses")
    .select("amount, vendor")
    .eq("user_id", userId)
    .gte("expense_date", startDate.toISOString().split('T')[0])
    .not("vendor", "is", null);

  if (error) {
    console.error("Error fetching top vendors:", error);
    throw new Error(`Database error: ${error.message}`);
  }

  if (!data || data.length === 0) return [];

  // Group by vendor and calculate totals
  const vendorTotals = data.reduce((acc, expense) => {
    const vendor = expense.vendor || 'Unknown Vendor';
    const amount = parseFloat(expense.amount || 0);
    
    if (!acc[vendor]) {
      acc[vendor] = { total: 0, count: 0 };
    }
    
    acc[vendor].total += amount;
    acc[vendor].count += 1;
    
    return acc;
  }, {});

  // Convert to array and sort by total spending
  return Object.entries(vendorTotals)
    .map(([vendor, data]) => ({
      vendor,
      total: Math.round(data.total * 100) / 100,
      count: data.count,
      average: Math.round((data.total / data.count) * 100) / 100
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}