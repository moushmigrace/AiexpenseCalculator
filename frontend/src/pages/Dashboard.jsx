import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { FaTrash, FaEdit } from 'react-icons/fa';
import Modal from 'react-modal';
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import '../styles/Dashboard.css';

Modal.setAppElement('#root');

/* ----- Helper functions ----- */
function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return window.btoa(binary);
}

function detectImageMimeFromBytes(bytes) {
  if (!bytes || bytes.length < 4) return null;
  const sig = bytes.slice(0, 4);
  if (sig[0] === 0xff && sig[1] === 0xd8) return "image/jpeg";
  if (sig[0] === 0x89 && sig[1] === 0x50) return "image/png";
  if (sig[0] === 0x47 && sig[1] === 0x49) return "image/gif";
  return null;
}

function convertReceiptToBase64(receipt) {
  if (!receipt) return null;

  let bytes;

  if (receipt instanceof ArrayBuffer) {
    bytes = new Uint8Array(receipt);
  } else if (receipt instanceof Uint8Array) {
    bytes = receipt;
  } else if (typeof receipt === "string") {
    if (receipt.startsWith("\\x")) {
      const hex = receipt.slice(2);
      bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b => parseInt(b, 16)));
    } else if (/^[A-Za-z0-9+/=]+$/.test(receipt.trim())) {
      return `data:image/*;base64,${receipt.trim()}`;
    }
  } else {
    console.warn("Unknown receipt format:", receipt);
    return null;
  }

  if (!bytes) return null;
  const mimeType = detectImageMimeFromBytes(bytes) || "image/png";
  return `data:${mimeType};base64,${arrayBufferToBase64(bytes)}`;
}

/* ----- Main Component ----- */
export default function Dashboard() {
  const [expenses, setExpenses] = useState([]);
  const [editExpense, setEditExpense] = useState(null);
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    expense_date: '',
    category: '',
    vendor: '',
    amount: '',
    receipt: null,
    receipt_mime: null,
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
  const [totalAmount, setTotalAmount] = useState("0.00");
  const [allCategories, setAllCategories] = useState([]);
  const [allVendors, setAllVendors] = useState([]);
  const [loading, setLoading] = useState(false);

  // State for enlarged image modal
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageModalSrc, setImageModalSrc] = useState(null);
  const [imageModalAlt, setImageModalAlt] = useState('');

  const monthYearValue = filters.year && filters.month
    ? `${filters.year}-${filters.month.padStart(2, '0')}`
    : '';

  useEffect(() => {
    fetchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  async function fetchExpenses() {
    setLoading(true);

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user?.id) {
      console.error("User not authenticated");
      setLoading(false);
      return;
    }

    let query = supabase.from('expenses').select('*').eq('user_id', user.id);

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
      console.error("Error fetching expenses:", error.message);
      setLoading(false);
      return;
    }

    // Filter by month and year in JS
    let filtered = data;
    if (filters.month) {
      filtered = filtered.filter(exp => new Date(exp.expense_date).getMonth() + 1 === Number(filters.month));
    }
    if (filters.year) {
      filtered = filtered.filter(exp => new Date(exp.expense_date).getFullYear() === Number(filters.year));
    }

    // Process receipts to base64 without data URI prefix
    const processed = filtered.map(exp => {
      let receiptBase64 = null;
      let mime = 'image/png'; // default

      if (exp.receipt) {
        if (typeof exp.receipt === 'string') {
          if (exp.receipt.startsWith('data:image')) {
            const parts = exp.receipt.split(',');
            mime = parts[0].split(':')[1].split(';')[0];
            receiptBase64 = parts[1];
          } else if (exp.receipt.startsWith('\\x')) {
            const converted = convertReceiptToBase64(exp.receipt);
            if (converted) {
              const commaIndex = converted.indexOf(',');
              mime = converted.substring(5, commaIndex - 7);
              receiptBase64 = converted.substring(commaIndex + 1);
            }
          } else if (/^[A-Za-z0-9+/=]+$/.test(exp.receipt.trim())) {
            receiptBase64 = exp.receipt.trim();
            mime = exp.receipt_mime || 'image/png';
          }
        } else {
          const converted = convertReceiptToBase64(exp.receipt);
          if (converted) {
            const commaIndex = converted.indexOf(',');
            mime = converted.substring(5, commaIndex - 7);
            receiptBase64 = converted.substring(commaIndex + 1);
          }
        }
      }

      return {
        ...exp,
        receipt: receiptBase64,
        receipt_mime: mime,
      };
    });

    setExpenses(processed);

    const total = processed.reduce((sum, exp) => sum + parseFloat(exp.amount || 0), 0);
    setTotalAmount(total.toFixed(2));

    setAllCategories([...new Set(processed.map(e => e.category).filter(Boolean))]);
    setAllVendors([...new Set(processed.map(e => e.vendor).filter(Boolean))]);

    setLoading(false);
  }

  const openUpdateModal = (expense) => {
    setEditExpense(expense);
    setFormData({
      expense_date: expense.expense_date,
      category: expense.category,
      vendor: expense.vendor,
      amount: expense.amount,
      receipt: expense.receipt,
      receipt_mime: expense.receipt_mime
    });
    setModalIsOpen(true);
  };

  const handleUpdate = async () => {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user?.id) {
      console.error("User not authenticated");
      return;
    }

    const { error } = await supabase
      .from('expenses')
      .update({
        expense_date: formData.expense_date,
        category: formData.category,
        vendor: formData.vendor,
        amount: formData.amount
      })
      .eq('id', editExpense.id)
      .eq('user_id', user.id);

    if (error) {
      console.error("Update failed:", error);
    } else {
      setModalIsOpen(false);
      setEditExpense(null);
      fetchExpenses();
    }
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) {
      console.error("Delete error:", error);
    } else {
      fetchExpenses();
    }
  };

  // Function to open image modal
  function openImageModal(src, alt = 'Receipt Image') {
    setImageModalSrc(src);
    setImageModalAlt(alt);
    setImageModalOpen(true);
  }

  return (
    <div className="dashboard-container">
      <Sidebar />
      <div className="dashboard-main">
        <Navbar />
        <div className="dashboard-content">
          <div className="head-board">
            <h1 className="dashboard-title">Expense Dashboard</h1>

            {/* Filters */}
            <div className="filters">
              <select
                value={filters.category}
                onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
              >
                <option value="">All Categories</option>
                {allCategories.map((cat, i) => (
                  <option key={i} value={cat}>{cat}</option>
                ))}
              </select>

              <select
                value={filters.vendor}
                onChange={e => setFilters(f => ({ ...f, vendor: e.target.value }))}
              >
                <option value="">All Vendors</option>
                {allVendors.map((ven, i) => (
                  <option key={i} value={ven}>{ven}</option>
                ))}
              </select>

              <input
                type="month"
                value={monthYearValue}
                onChange={e => {
                  if (e.target.value) {
                    const [year, month] = e.target.value.split('-');
                    setFilters(f => ({ ...f, year, month }));
                  } else {
                    setFilters(f => ({ ...f, year: '', month: '' }));
                  }
                }}
              />

              <input
                type="date"
                value={filters.date}
                onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
              />

              <input
                type="number"
                placeholder="Min Amount"
                value={filters.amountMin}
                onChange={e => setFilters(f => ({ ...f, amountMin: e.target.value }))}
              />

              <input
                type="number"
                placeholder="Max Amount"
                value={filters.amountMax}
                onChange={e => setFilters(f => ({ ...f, amountMax: e.target.value }))}
              />
            </div>

            <h2 className="total-amount">Total: ₹{totalAmount}</h2>
          </div>

          {loading ? (
            <p>Loading expenses...</p>
          ) : expenses.length === 0 ? (
            <p>No expenses found.</p>
          ) : (
            <div className="expense-table-wrapper">
              <table className="expense-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Vendor</th>
                    <th>Amount</th>
                    <th>Receipt</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(exp => (
                    <tr key={exp.id}>
                      <td>{exp.expense_date}</td>
                      <td>{exp.category}</td>
                      <td>{exp.vendor}</td>
                      <td>₹{exp.amount}</td>
                      <td>
                        {exp.receipt ? (
                          <img
                            src={`data:${exp.receipt_mime};base64,${exp.receipt}`}
                            alt="Receipt"
                            style={{ height: 50, borderRadius: 4, cursor: 'pointer' }}
                            onClick={() => openImageModal(`data:${exp.receipt_mime};base64,${exp.receipt}`, 'Receipt Image')}
                          />
                        ) : (
                          'No receipt'
                        )}
                      </td>
                      <td className="action-buttons">
                        <button onClick={() => openUpdateModal(exp)} className="edit-btn">
                          <FaEdit />
                        </button>
                        <button onClick={() => handleDelete(exp.id)} className="delete-btn">
                          <FaTrash />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Expense Modal */}
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setModalIsOpen(false)}
        contentLabel="Edit Expense"
        className="edit-modal"
      >
        <h2>Edit Expense</h2>
        <div
          style={{
            display: 'flex',
            gap: '20px',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <input
              type="date"
              value={formData.expense_date}
              onChange={e => setFormData(fd => ({ ...fd, expense_date: e.target.value }))}
              style={{ display: 'block', marginBottom: 10, width: '100%' }}
            />
            <input
              type="text"
              placeholder="Category"
              value={formData.category}
              onChange={e => setFormData(fd => ({ ...fd, category: e.target.value }))}
              style={{ display: 'block', marginBottom: 10, width: '100%' }}
            />
            <input
              type="text"
              placeholder="Vendor"
              value={formData.vendor}
              onChange={e => setFormData(fd => ({ ...fd, vendor: e.target.value }))}
              style={{ display: 'block', marginBottom: 10, width: '100%' }}
            />
            <input
              type="number"
              placeholder="Amount"
              value={formData.amount}
              onChange={e => setFormData(fd => ({ ...fd, amount: e.target.value }))}
              style={{ display: 'block', marginBottom: 10, width: '100%' }}
            />
          </div>

          {formData.receipt && (
            <div
              style={{
                flex: '0 0 60%',
                maxWidth: '600px',
                textAlign: 'center',
                border: '1px solid #ccc',
                borderRadius: 8,
                padding: 10,
                boxSizing: 'border-box',
                marginTop: 15,
              }}
            >
              <h4>Bill Receipt</h4>
              <img
                src={`data:${formData.receipt_mime || 'image/png'};base64,${formData.receipt}`}
                alt="Receipt"
                style={{ width: '100%', height: 'auto', borderRadius: 8 }}
              />
            </div>
          )}
        </div>

        <button onClick={handleUpdate} className="modal-update-btn" style={{ marginTop: 20 }}>
          Update
        </button>
      </Modal>

      {/* Enlarged Image Modal */}
      <Modal
        isOpen={imageModalOpen}
        onRequestClose={() => setImageModalOpen(false)}
        contentLabel="Enlarged Receipt Image"
        className="image-modal"
        style={{
          content: {
            maxWidth: '90vw',
            maxHeight: '90vh',
            margin: 'auto',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          },
        }}
      >
        <button
          onClick={() => setImageModalOpen(false)}
          style={{
            alignSelf: 'flex-end',
            marginBottom: '10px',
            fontSize: '1.5rem',
            cursor: 'pointer',
            background: 'transparent',
            border: 'none',
          }}
          aria-label="Close Image Modal"
        >
          &times;
        </button>
        <img
          src={imageModalSrc}
          alt={imageModalAlt}
          style={{
            maxWidth: '100%',
            maxHeight: '80vh',
            borderRadius: '8px',
            boxShadow: '0 0 10px rgba(0,0,0,0.3)',
          }}
        />
      </Modal>
    </div>
  );
}
