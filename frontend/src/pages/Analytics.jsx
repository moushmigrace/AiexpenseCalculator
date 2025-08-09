import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import Sidebar from '../components/sidebar';
import Navbar from '../components/navbar';
import '../styles/Analytics.css';
import {
  PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, LineChart, Line, Legend, ResponsiveContainer
} from 'recharts';
import { format, parseISO } from 'date-fns';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#845EC2'];

export default function Analytics() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const currentUserId = user?.id;
    if (!currentUserId) return;

    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', currentUserId);

    if (error) console.error('Fetch error:', error);
    else setExpenses(data || []);
    setLoading(false);
  };

  const categoryData = Object.values(
    expenses.reduce((acc, expense) => {
      if (!acc[expense.category])
        acc[expense.category] = { name: expense.category, value: 0 };
      acc[expense.category].value += parseFloat(expense.amount);
      return acc;
    }, {})
  );

  const monthlyData = Object.values(
    expenses.reduce((acc, exp) => {
      const date = new Date(exp.expense_date);
      const label = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!acc[label]) acc[label] = { month: label, total: 0 };
      acc[label].total += parseFloat(exp.amount);
      return acc;
    }, {})
  ).sort((a, b) => new Date(a.month) - new Date(b.month));

  const dailyAverageData = Object.values(
    expenses.reduce((acc, exp) => {
      const date = format(parseISO(exp.expense_date), 'yyyy-MM-dd');
      if (!acc[date]) acc[date] = { date, total: 0, count: 0 };
      acc[date].total += parseFloat(exp.amount);
      acc[date].count += 1;
      return acc;
    }, {})
  ).map(item => ({
    date: item.date,
    avg: (item.total / item.count).toFixed(2)
  })).sort((a, b) => new Date(a.date) - new Date(b.date));

  const totalSpent = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const avgMonthly = totalSpent / (new Set(monthlyData.map(d => d.month)).size || 1);
  const highestCategory = categoryData.reduce((max, curr) =>
    curr.value > max.value ? curr : max, { name: '', value: 0 });

  return (
    <div className="analytics-container">
      <Sidebar />
      <div className="analytics-main">
        <Navbar />
        <div className="analytics-content">
          <h1>📊 Analytics Dashboard</h1>

          {loading ? (
            <p>Loading...</p>
          ) : (
            <>
              {/* Key Metrics */}
              <div className="key-metrics">
                <div>Total Spending: ₹{totalSpent.toFixed(2)}</div>
                <div>Avg Monthly: ₹{avgMonthly.toFixed(2)}</div>
                <div>Top Category: {highestCategory.name} (₹{highestCategory.value.toFixed(2)})</div>
              </div>

              {/* Row 1: Pie + Doughnut */}
              <div className="chart-row">
                {/* Pie Chart */}
                

                {/* Doughnut Chart */}
                <div className="chart-box">
                  <h2>Category Percentage</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        dataKey="value"
                        label
                      >
                        {categoryData.map((_, index) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Row 2: Monthly + Daily Average */}
              <div className="chart-row">
                {/* Bar Chart */}
                <div className="chart-box">
                  <h2>Monthly Spending</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="total" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Line Chart for Daily Average */}
                <div className="chart-box">
                  <h2>Daily Average Spend</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dailyAverageData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="avg" stroke="#FF8042" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
