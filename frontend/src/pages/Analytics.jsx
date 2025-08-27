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
import { X } from 'lucide-react';

const COLORS = ['#4F46E5', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function Analytics() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [modalChart, setModalChart] = useState(null);

  // Helper function to format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0]; // Returns YYYY-MM-DD
  };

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

  // Filter expenses based on selected month and year
  const filteredExpenses = expenses.filter(expense => {
    const expenseDate = new Date(expense.expense_date);
    const expenseMonth = expenseDate.getMonth() + 1;
    const expenseYear = expenseDate.getFullYear();

    const monthMatch = selectedMonth === 'all' || expenseMonth === parseInt(selectedMonth);
    const yearMatch = selectedYear === 'all' || expenseYear === parseInt(selectedYear);

    return monthMatch && yearMatch;
  });

  const categoryData = Object.values(
    filteredExpenses.reduce((acc, expense) => {
      if (!acc[expense.category])
        acc[expense.category] = { name: expense.category, value: 0 };
      acc[expense.category].value += parseFloat(expense.amount);
      return acc;
    }, {})
  );

  const monthlyData = Object.values(
    filteredExpenses.reduce((acc, exp) => {
      const date = new Date(exp.expense_date);
      const label = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!acc[label]) acc[label] = { month: label, total: 0 };
      acc[label].total += parseFloat(exp.amount);
      return acc;
    }, {})
  ).sort((a, b) => new Date(a.month) - new Date(b.month));

  const dailyAverageData = Object.values(
    filteredExpenses.reduce((acc, exp) => {
      const date = formatDate(exp.expense_date);
      if (!acc[date]) acc[date] = { date, total: 0, count: 0 };
      acc[date].total += parseFloat(exp.amount);
      acc[date].count += 1;
      return acc;
    }, {})
  ).map(item => ({
    date: item.date,
    avg: parseFloat((item.total / item.count).toFixed(2))
  })).sort((a, b) => new Date(a.date) - new Date(b.date));

  const yearlyData = Object.values(
    expenses.reduce((acc, exp) => {
      const year = new Date(exp.expense_date).getFullYear();
      if (!acc[year]) acc[year] = { year: year.toString(), total: 0 };
      acc[year].total += parseFloat(exp.amount);
      return acc;
    }, {})
  ).sort((a, b) => parseInt(a.year) - parseInt(b.year));

  const totalSpent = filteredExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const avgMonthly = totalSpent / (new Set(monthlyData.map(d => d.month)).size || 1);
  const highestCategory = categoryData.reduce((max, curr) =>
    curr.value > max.value ? curr : max, { name: '', value: 0 });

  // Get available years and months for filters
  const availableYears = [...new Set(expenses.map(exp => new Date(exp.expense_date).getFullYear()))].sort();
  const availableMonths = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  const renderChart = (type, data, title) => {
    const chartProps = {
      width: modalChart ? 800 : "100%",
      height: modalChart ? 500 : 280
    };

    switch (type) {
      case 'pie':
        return (
          <ResponsiveContainer {...chartProps}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                outerRadius={modalChart ? 160 : 100}
                dataKey="value"
                label={modalChart}
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`₹${value.toFixed(2)}`, 'Amount']} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );
      case 'doughnut':
        return (
          <ResponsiveContainer {...chartProps}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={modalChart ? 100 : 60}
                outerRadius={modalChart ? 160 : 100}
                dataKey="value"
                label={modalChart}
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`₹${value.toFixed(2)}`, 'Amount']} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );
      case 'yearly':
        return (
          <ResponsiveContainer {...chartProps}>
            <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="year" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip formatter={(value) => [`₹${value.toFixed(2)}`, 'Total']} />
              <Legend />
              <Bar dataKey="total" fill="#06B6D4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      case 'bar':
        return (
          <ResponsiveContainer {...chartProps}>
            <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip formatter={(value) => [`₹${value.toFixed(2)}`, 'Total']} />
              <Legend />
              <Bar dataKey="total" fill="#4F46E5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      case 'line':
        return (
          <ResponsiveContainer {...chartProps}>
            <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip formatter={(value) => [`₹${value}`, 'Average']} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="avg" 
                stroke="#10B981" 
                strokeWidth={3}
                dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#10B981' }}
              />
            </LineChart>
          </ResponsiveContainer>
        );
      default:
        return null;
    }
  };

  const openModal = (chartType, data, title) => {
    setModalChart({ type: chartType, data, title });
  };

  const closeModal = () => {
    setModalChart(null);
  };

  return (
    <div className="analytics-container">
      <Sidebar />
      <div className="analytics-main">
        <Navbar />
        
        {/* Fixed Filters Section */}
        <div className="filters-section">
          <div className="filters-container">
            <h1 className="analytics-title">📊 Analytics Dashboard</h1>
            <div className="filters">
              <select 
                value={selectedYear} 
                onChange={(e) => setSelectedYear(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Years</option>
                {availableYears.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
              <select 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Months</option>
                {availableMonths.map(month => (
                  <option key={month.value} value={month.value}>{month.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Key Metrics - Fixed */}
        <div className="key-metrics-fixed">
          <div className="key-metrics">
            <div className="metric-card">
              <div className="metric-value">₹{totalSpent.toFixed(2)}</div>
              <div className="metric-label">Total Spending</div>
            </div>
            <div className="metric-card">
              <div className="metric-value">₹{avgMonthly.toFixed(2)}</div>
              <div className="metric-label">Avg Monthly</div>
            </div>
            <div className="metric-card">
              <div className="metric-value">{highestCategory.name}</div>
              <div className="metric-sub">₹{highestCategory.value.toFixed(2)}</div>
              <div className="metric-label">Top Category</div>
            </div>
          </div>
        </div>

        <div className="analytics-content">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <div className="charts-grid">
              {/* Category Distribution */}
              <div className="chart-box" onClick={() => openModal('pie', categoryData, 'Category Distribution')}>
                <h2>Category Distribution</h2>
                {renderChart('pie', categoryData, 'Category Distribution')}
              </div>

              {/* Yearly Spending */}
              <div className="chart-box" onClick={() => openModal('yearly', yearlyData, 'Yearly Spending')}>
                <h2>Yearly Spending</h2>
                {renderChart('yearly', yearlyData, 'Yearly Spending')}
              </div>

              {/* Monthly Spending */}
              <div className="chart-box" onClick={() => openModal('bar', monthlyData, 'Monthly Spending')}>
                <h2>Monthly Spending</h2>
                {renderChart('bar', monthlyData, 'Monthly Spending')}
              </div>

              {/* Daily Average Spend */}
              <div className="chart-box" onClick={() => openModal('line', dailyAverageData, 'Daily Average Spend')}>
                <h2>Daily Average Spend</h2>
                {renderChart('line', dailyAverageData, 'Daily Average Spend')}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {modalChart && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modalChart.title}</h2>
              <button className="modal-close" onClick={closeModal}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-chart">
              {renderChart(modalChart.type, modalChart.data, modalChart.title)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}