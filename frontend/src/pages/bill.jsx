import { useState, useRef } from 'react';
import { FaUpload, FaSave } from 'react-icons/fa';
import crypto from 'crypto-js'; // correct import
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import '../styles/bill.css';
import { supabase } from '../lib/supabaseClient';

export default function Bill() {
  const [file, setFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [extractedData, setExtractedData] = useState({
    vendor: '',
    amount: '',
    expense_date: '',
    category: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // State to hold saved receipt image data for preview
  const [savedReceiptBase64, setSavedReceiptBase64] = useState(null);
  const [savedReceiptMime, setSavedReceiptMime] = useState(null);

  const originalFileRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
    originalFileRef.current = selectedFile;
    setError(null);
    setSuccessMessage(null);
    setSavedReceiptBase64(null);
    setSavedReceiptMime(null);

    if (selectedFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setImagePreviewUrl(null);
    }

    setExtractedData({
      vendor: '',
      amount: '',
      expense_date: '',
      category: '',
    });
  };

  const getCurrentUser = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error('User not logged in.');
    return data.user;
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!file) {
      setError('Please select a file to upload.');
      return;
    }

    setLoading(true);
    try {
      await getCurrentUser();

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://127.0.0.1:5000/ocr', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Failed to process OCR');

      const ocrData = await response.json();

      setExtractedData({
        vendor: ocrData.vendor || '',
        amount: ocrData.amount || '',
        expense_date: ocrData.expense_date || '',
        category: ocrData.category || '',
      });

      setSuccessMessage('Details extracted successfully! You can edit and save.');
    } catch (err) {
      setError(err.message);
      setExtractedData({
        vendor: '',
        amount: '',
        expense_date: '',
        category: '',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setExtractedData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Function to compute SHA-256 hash of base64 string
  const computeHash = (base64Str) => {
    return crypto.SHA256(base64Str).toString();
  };

  const handleSave = async () => {
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      const user = await getCurrentUser();

      if (!originalFileRef.current) throw new Error('No file selected to upload.');

      // Convert file to base64 string (strip prefix)
      const base64String = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64Data = reader.result.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(originalFileRef.current);
      });

      // Compute hash of image data
      const receiptHash = computeHash(base64String);

      // Check if same image hash already exists for user
      const { data: existing, error: checkError } = await supabase
        .from('expenses')
        .select('id')
        .eq('user_id', user.id)
        .eq('receipt_hash', receiptHash)
        .limit(1);

      if (checkError) throw checkError;

      if (existing.length > 0) {
        setError('This bill image has already been uploaded.');
        setLoading(false);
        return;
      }

      const mimeType = originalFileRef.current.type; // get MIME type from file input

      const insertData = {
        receipt: base64String,
        receipt_mime: mimeType, // save MIME type
        user_id: user.id,
        vendor: extractedData.vendor,
        amount: extractedData.amount,
        expense_date: extractedData.expense_date,
        category: extractedData.category,
        receipt_hash: receiptHash,
      };

      const { error: supabaseError } = await supabase
        .from('expenses')
        .insert([insertData]);

      if (supabaseError) throw supabaseError;

      setSuccessMessage('Expense saved successfully!');

      // Clear file & extracted data after save
      setFile(null);
      setImagePreviewUrl(null);
      setExtractedData({
        vendor: '',
        amount: '',
        expense_date: '',
        category: '',
      });
      originalFileRef.current = null;

      // Show saved image preview
      setSavedReceiptBase64(base64String);
      setSavedReceiptMime(mimeType);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bill-container" style={{ display: 'flex' }}>
      <Sidebar />
      <div className="bill-main" style={{ flex: 1, padding: 20 }}>
        <Navbar />
        <div className="bill-content" style={{ display: 'flex', gap: 40 }}>
          {/* Left side: Upload form + extracted fields */}
          <div style={{ flex: 1 }}>
            <h1 className="bill-title">Bill OCR Extractor</h1>

            <form onSubmit={handleUpload} className="bill-form">
              <label className="file-input-label">
                <input
                  type="file"
                  name="bill_image"
                  onChange={handleFileChange}
                  required
                  className="file-input"
                  accept="image/*"
                />
                <span className="file-input-text">{file ? file.name : 'Choose a bill image...'}</span>
              </label>
              <button type="submit" className="uploade-btn" disabled={loading}>
                <FaUpload className="uploade-icon" />
                {loading ? 'Processing...' : 'Upload and Extract'}
              </button>
            </form>

            {error && <div className="error-message" style={{ marginTop: 10 }}>{error}</div>}
            {successMessage && <div className="success-message" style={{ marginTop: 10 }}>{successMessage}</div>}

            {/* Extracted editable fields below the upload button */}
            {(extractedData.vendor ||
              extractedData.amount ||
              extractedData.expense_date ||
              extractedData.category) && (
              <div
                className="extracted-details-container"
                style={{ marginTop: 30, border: '1px solid #ccc', padding: 20, borderRadius: 8 }}
              >
                <h2 style={{ marginBottom: 20 }}>Extracted Details (Editable)</h2>

                <label>
                  Vendor:
                  <input
                    type="text"
                    name="vendor"
                    value={extractedData.vendor}
                    onChange={handleInputChange}
                    style={{ width: '100%', marginBottom: 10 }}
                  />
                </label>
                <label>
                  Amount:
                  <input
                    type="number"
                    step="0.01"
                    name="amount"
                    value={extractedData.amount}
                    onChange={handleInputChange}
                    style={{ width: '100%', marginBottom: 10 }}
                  />
                </label>
                <label>
                  Date:
                  <input
                    type="date"
                    name="expense_date"
                    value={extractedData.expense_date}
                    onChange={handleInputChange}
                    style={{ width: '100%', marginBottom: 10 }}
                  />
                </label>
                <label>
                  Category:
                  <input
                    type="text"
                    name="category"
                    value={extractedData.category}
                    onChange={handleInputChange}
                    style={{ width: '100%', marginBottom: 10 }}
                  />
                </label>

                <button
                  onClick={handleSave}
                  disabled={loading}
                  style={{ marginTop: 20, padding: '10px 15px', fontSize: 16, cursor: 'pointer' }}
                >
                  <FaSave style={{ marginRight: 5 }} />
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>

          {/* Right side: Image preview */}
          {(imagePreviewUrl || savedReceiptBase64) && (
            <div
              style={{
                flex: 1,
                border: '1px solid #ccc',
                padding: 20,
                borderRadius: 8,
                marginRight: 20,
                marginTop: 100,
                maxHeight: 450,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <img
                src={
                  imagePreviewUrl
                    ? imagePreviewUrl
                    : `data:${savedReceiptMime};base64,${savedReceiptBase64}`
                }
                alt="Bill Preview"
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
