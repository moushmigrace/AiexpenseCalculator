import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { FaTrash, FaEdit } from 'react-icons/fa';
import Modal from 'react-modal';
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import { useNavigate } from 'react-router-dom';
import '../styles/Dashboard.css';

Modal.setAppElement('#root');

export default function Dashboard() {
  const [expenses, setExpenses] = useState([]);
  const [editExpense, setEditExpense] = useState(null);
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    expense_date: '',
    category: '',
    vendor: '',
    amount: ''
  });
  const [filters, setFilters] = useState({
    category: '',
    vendor: '',
    month: '',
    year: '',
    date: '',
    amountMin: '',
    amountMax: '',
    searchQuery: ''
  });
  const [totalAmount, setTotalAmount] = useState(0);
  const [allCategories, setAllCategories] = useState([]);
  const [allVendors, setAllVendors] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    fetchExpenses();
  }, [filters]);

  async function fetchExpenses() {
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();
    
    const currentUserId = user?.id;
    
    if (!currentUserId) {
      console.error('User not authenticated or user ID not found');
      return;
    }
    
    let query = supabase.from('expenses').select('*').eq('user_id', currentUserId);
  
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.vendor) query = query.ilike('vendor', `%${filters.vendor}%`);
    if (filters.date) query = query.eq('expense_date', filters.date);
    if (filters.amountMin) query = query.gte('amount', filters.amountMin);
    if (filters.amountMax) query = query.lte('amount', filters.amountMax);
    if (filters.searchQuery) {
      query = query.or(`vendor.ilike.%${filters.searchQuery}%,category.ilike.%${filters.searchQuery}%`);
    }
  
    const { data, error } = await query;
  
    if (error) {
      console.error('Error fetching expenses:', error.message);
      return;
    }
  
    let filtered = data;
    if (filters.month) {
      filtered = filtered.filter(exp => new Date(exp.expense_date).getMonth() + 1 === parseInt(filters.month));
    }
    if (filters.year) {
      filtered = filtered.filter(exp => new Date(exp.expense_date).getFullYear() === parseInt(filters.year));
    }
  
    setExpenses(filtered);
    const total = filtered.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    setTotalAmount(total.toFixed(2));
  
    // Populate dropdowns
    const categories = [...new Set(data.map(exp => exp.category))];
    const vendors = [...new Set(data.map(exp => exp.vendor))];
    setAllCategories(categories);
    setAllVendors(vendors);
  }
  

  const openUpdateModal = (expense) => {
    setEditExpense(expense);
    setFormData({
      expense_date: expense.expense_date,
      category: expense.category,
      vendor: expense.vendor,
      amount: expense.amount
    });
    setModalIsOpen(true);
  };

  const handleUpdate = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
  
    console.log('🔍 editExpense.id:', editExpense.id);
    console.log('👤 Current user ID:', user.id);
  
    const { data, error } = await supabase
      .from('expenses')
      .update(formData)
      .eq('id', editExpense.id)
      .eq('user_id', user.id); // This line ensures the row belongs to the user
  
    if (error) {
      console.error('❌ Update failed:', error);
    } else {
      console.log('✅ Update successful:', data);
      setModalIsOpen(false);
      setEditExpense(null);
      fetchExpenses();
    }
  };
  
  
  
  const handleDelete = async (id) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) console.error('Delete error:', error);
    else fetchExpenses();
  };

  return (
    <div className="dashboard-container">
      <Sidebar />
      <div className="dashboard-main">
        <Navbar />
        <div className="dashboard-content">
          <div className="head-board">
          <h1 className="dashboard-title">Expense Dashboard</h1>

          {/* Filter Section */}
          <div className="filters">
            <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option value="">All Categories</option>
              {allCategories.map((cat, idx) => (
                <option key={idx} value={cat}>{cat}</option>
              ))}
            </select>

            <select value={filters.vendor} onChange={(e) => setFilters({ ...filters, vendor: e.target.value })}>
              <option value="">All Vendors</option>
              {allVendors.map((ven, idx) => (
                <option key={idx} value={ven}>{ven}</option>
              ))}
            </select>

            <input
              type="month"
              onChange={(e) => {
                const [year, month] = e.target.value.split('-');
                setFilters({ ...filters, month, year });
              }}
            />
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
            <input
              type="number"
              placeholder="Min Amount"
              onChange={(e) => setFilters({ ...filters, amountMin: e.target.value })}
            />
            <input
              type="number"
              placeholder="Max Amount"
              onChange={(e) => setFilters({ ...filters, amountMax: e.target.value })}
            />
            <input
              placeholder="Search (Vendor/Category)"
              value={filters.searchQuery}
              onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
            />
          </div>

          {/* Total Amount */}
          <h2 className="total-amount">Total: ₹{totalAmount}</h2>
        </div>
          {/* Table Section */}
          {Array.isArray(expenses) && expenses.length > 0 ? (
            <div className="expense-table-wrapper">
            <table className="expense-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Vendor</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => (
                  <tr key={expense.id}>
                    <td>{expense.expense_date}</td>
                    <td>{expense.category}</td>
                    <td>{expense.vendor}</td>
                    <td>₹{expense.amount}</td>
                    <td className="action-buttons">
                      <button onClick={() => openUpdateModal(expense)} className="edit-btn">
                        <FaEdit />
                      </button>
                      <button onClick={() => handleDelete(expense.id)} className="delete-btn">
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          ) : (
            <p>No expenses found.</p>
          )}
        </div>
      </div>

      {/* Modal for editing */}
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setModalIsOpen(false)}
        contentLabel="Edit Expense"
        className="edit-modal"
      >
        <h2>Edit Expense</h2>
        <div className="modal-fields">
          <input
            type="date"
            value={formData.expense_date}
            onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
          />
          <input
            type="text"
            value={formData.category}
            placeholder="Category"
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          />
          <input
            type="text"
            value={formData.vendor}
            placeholder="Vendor"
            onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
          />
          <input
            type="number"
            value={formData.amount}
            placeholder="Amount"
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
          />
        </div>
        <button onClick={handleUpdate} className="modal-update-btn">Update</button>
      </Modal>
    </div>
  );
}
