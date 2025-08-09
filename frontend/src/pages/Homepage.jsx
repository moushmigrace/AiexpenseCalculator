import React, { useState } from 'react';
import { FaTrash, FaEdit } from 'react-icons/fa';
import { supabase } from '../lib/supabaseClient'; // adjust path as needed
import Modal from 'react-modal';

Modal.setAppElement('#root');

const Homepage= ({ expenses, fetchExpenses }) => {
  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);

  const handleDelete = async (id) => {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id);
    if (!error) {
      fetchExpenses(); // refresh after delete
    }
  };

  const openUpdateModal = (expense) => {
    setSelectedExpense(expense);
    setModalIsOpen(true);
  };

  const handleUpdate = async () => {
    const { error } = await supabase
      .from('expenses')
      .update({
        amount: selectedExpense.amount,
        category: selectedExpense.category,
        vendor: selectedExpense.vendor,
        expense_date: selectedExpense.expense_date,
        notes: selectedExpense.notes
      })
      .eq('id', selectedExpense.id);
    if (!error) {
      setModalIsOpen(false);
      fetchExpenses();
    }
  };

  return (
    <div className="overflow-x-auto mt-6">
      <table className="min-w-full bg-white shadow-md rounded-md">
        <thead className="bg-gray-100">
          <tr>
            <th className="py-2 px-4">Date</th>
            <th className="py-2 px-4">Category</th>
            <th className="py-2 px-4">Vendor</th>
            <th className="py-2 px-4">Amount</th>
            <th className="py-2 px-4">Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id} className="border-t">
              <td className="py-2 px-4">{expense.expense_date}</td>
              <td className="py-2 px-4">{expense.category}</td>
              <td className="py-2 px-4">{expense.vendor}</td>
              <td className="py-2 px-4">₹{expense.amount}</td>
              <td className="py-2 px-4 flex gap-3">
                <button onClick={() => openUpdateModal(expense)} className="text-blue-600 hover:text-blue-800">
                  <FaEdit />
                </button>
                <button onClick={() => handleDelete(expense.id)} className="text-red-600 hover:text-red-800">
                  <FaTrash />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Update Modal */}
      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setModalIsOpen(false)}
        contentLabel="Update Expense"
        className="p-6 bg-white rounded-md shadow-md max-w-md mx-auto mt-10"
      >
        <h2 className="text-lg font-semibold mb-4">Update Expense</h2>
        {selectedExpense && (
          <>
            <input
              type="text"
              className="border p-2 mb-2 w-full"
              placeholder="Category"
              value={selectedExpense.category}
              onChange={(e) => setSelectedExpense({ ...selectedExpense, category: e.target.value })}
            />
            <input
              type="text"
              className="border p-2 mb-2 w-full"
              placeholder="Vendor"
              value={selectedExpense.vendor}
              onChange={(e) => setSelectedExpense({ ...selectedExpense, vendor: e.target.value })}
            />
            <input
              type="number"
              className="border p-2 mb-2 w-full"
              placeholder="Amount"
              value={selectedExpense.amount}
              onChange={(e) => setSelectedExpense({ ...selectedExpense, amount: parseFloat(e.target.value) })}
            />
            <input
              type="date"
              className="border p-2 mb-2 w-full"
              value={selectedExpense.expense_date}
              onChange={(e) => setSelectedExpense({ ...selectedExpense, expense_date: e.target.value })}
            />
            <textarea
              className="border p-2 mb-2 w-full"
              placeholder="Notes"
              value={selectedExpense.notes}
              onChange={(e) => setSelectedExpense({ ...selectedExpense, notes: e.target.value })}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setModalIsOpen(false)} className="px-4 py-2 bg-gray-300 rounded-md">
                Cancel
              </button>
              <button onClick={handleUpdate} className="px-4 py-2 bg-blue-600 text-white rounded-md">
                Save
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default Homepage;
