import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import Modal from 'react-modal';
import '../styles/Profile.css';

Modal.setAppElement('#root');

export default function Profile() {
  const [profile, setProfile] = useState({
    full_name: '',
    contact_number: '',
    preferred_currency: 'INR',
    default_categories: '',
    email_notifications: false,
    profile_picture: '',
  });
  const [email, setEmail] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ newPassword: '' });
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchUserProfile();
  }, []);

  async function fetchUserProfile() {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
  
    if (userError) {
      console.error('Error fetching user:', userError.message);
      return;
    }
  
    if (!user) {
      navigate('/login');
      return;
    }
  
    setEmail(user.email);
  
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle(); // Handles 0 rows gracefully
  
    if (error) {
      console.error('Error fetching profile:', error.message);
      return;
    }
  
    if (!data) {
      console.warn('No profile found. Creating one now.');
      const { data: newProfile, error: insertError } = await supabase
      .from('profiles')
      .insert({
        user_id: user.id,
        full_name: '',
        contact_number: '',
        preferred_currency: 'INR',
        default_categories: [],
        email_notifications: true,
        profile_picture: '',
        email: user.email,
      })
      .select()
      .maybeSingle();
    
  
      if (insertError) {
        console.error('Error inserting profile:', insertError.message);
        return;
      }
  
      setProfile({
        full_name: data.full_name || '',
        contact_number: data.contact_number || '',
        preferred_currency: data.preferred_currency || 'INR',
        default_categories: Array.isArray(data.default_categories)
          ? data.default_categories.join(', ')
          : '',
        email_notifications: typeof data.email_notifications === 'boolean' ? data.email_notifications : false,
        profile_picture: data.profile_picture || '',
      });
      
    } else {
      setProfile({
        ...data,
        default_categories: Array.isArray(data.default_categories)
          ? data.default_categories.join(', ')
          : '',
      });
    }
  }
  
  const handleProfileChange = (e) => {
    const { name, value, type, checked } = e.target;
    console.log(`${name}:`, type === 'checkbox' ? checked : value);
    setProfile(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };
  

  const handleSaveChanges = async () => {
    setFeedback({ message: '', type: '' });
    const { data: { user } } = await supabase.auth.getUser();

    const categoriesArray = profile.default_categories
      .split(',')
      .map(cat => cat.trim())
      .filter(Boolean);

    const { error } = await supabase
      .from('profiles')
      .update({ ...profile, default_categories: categoriesArray })
      .eq('user_id', user.id);

    if (error) {
      setFeedback({ message: error.message, type: 'error' });
    } else {
      setFeedback({ message: 'Profile updated successfully!', type: 'success' });
      setIsEditing(false);
      fetchUserProfile();
    }
  };
  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
  
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfile(prev => ({
        ...prev,
        profile_picture: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };
  

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      setFeedback({ message: 'Password must be at least 6 characters.', type: 'error' });
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: passwordForm.newPassword,
    });

    if (error) {
      setFeedback({ message: error.message, type: 'error' });
    } else {
      setFeedback({ message: 'Password updated!', type: 'success' });
      setPasswordForm({ newPassword: '' });
    }
  };

  
  const handleDeleteAccount = async () => {
    try {
      const { data: { user }, error: getUserError } = await supabase.auth.getUser();
      if (getUserError) throw getUserError;
      if (!user) {
        console.error('No user logged in');
        return;
      }
  
      const { error: deleteError } = await supabase
        .from('profiles')
        .delete()
        .eq('user_id', user.id);
  
      if (deleteError) throw deleteError;
  
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
  
      navigate('/signupp');
  
    } catch (err) {
      console.error('Error deleting account:', err.message);
    }
  };
  
  

  return (
    <div className="profile-container">
      <Sidebar />
      <div className="profile-main">
        <Navbar />
        <div className="profile-content">
          <h1 className="profile-title">Profile Settings</h1>
          {feedback.message && (
            <div className={`feedback-message ${feedback.type}`}>
              {feedback.message}
            </div>
          )}

          <div className="profile-grid">
            {/* Left Side: User Details */}
            <div className="profile-card">
  {/* Profile Picture Preview and Upload */}
  <div className="form-group profile-picture-upload">
    <label>Profile Picture</label>
    <div className="profile-picture-display">
      <img
        src={profile.profile_picture || "/default-profile.png"}
        alt="Profile"
        className="preview-img"
      />
    </div>
    {isEditing && (
      <input
        type="file"
        accept="image/*"
        onChange={handleProfilePictureChange}
      />
    )}
  </div>

  <h2>User Details</h2>
  <form>
    <div className="form-group">
      <label> Full Name</label>
      <input
        type="text"
        name="full_name"
        value={profile.full_name}
        onChange={handleProfileChange}
        disabled={!isEditing}
      />
    </div>
    <div className="form-group">
      <label>Email Address</label>
      <input type="email" value={email} disabled />
    </div>
    <div className="form-group">
      <label>Contact Number</label>
      <input
        type="text"
        name="contact_number"
        value={profile.contact_number}
        onChange={handleProfileChange}
        disabled={!isEditing}
      />
    </div>
    <div className="form-group">
      <label>Preferred Currency</label>
      <select
        name="preferred_currency"
        value={profile.preferred_currency}
        onChange={handleProfileChange}
        disabled={!isEditing}
      >
        <option value="INR">₹ INR</option>
        <option value="USD">$ USD</option>
        <option value="EUR">€ EUR</option>
      </select>
    </div>
    <div className="form-group">
      <label>Default Categories (comma-separated)</label>
      <input
        type="text"
        name="default_categories"
        value={profile.default_categories}
        onChange={handleProfileChange}
        disabled={!isEditing}
      />
    </div>
    <div className="form-group">
      <label>
        <input
  type="checkbox"
  name="email_notifications"
  checked={profile.email_notifications}
  onChange={handleProfileChange}
  

/>

        Enable Email Notifications
      </label>
    </div>
    <div className="form-actions">
      {!isEditing ? (
        <button type="button" className="edit-btn" onClick={() => setIsEditing(true)}>Edit</button>
      ) : (
        <button type="button" className="save-btn" onClick={handleSaveChanges}>Save Changes</button>
      )}
    </div>
  </form>
</div>

            {/* Right Side: Account Settings */}
            <div className="profile-card">
              <h2>Account Settings</h2>

              


                  
                
              <form onSubmit={handlePasswordChange} className="password-change-form">
                <h3>Change Password</h3>
                <div className="form-group">
                  <input
                    type="password"
                    placeholder="New Password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ newPassword: e.target.value })}
                    required
                  />
                </div>
                <button type="submit" className="save-btn">Change Password</button>
              </form>

              <div className="delete-account-section">
                <h3>Delete Account</h3>
                <p>This will permanently delete your account.</p>
                <button onClick={() => setIsDeleteModalOpen(true)} className="delete-btn">Delete Account</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal for delete confirmation */}
      <Modal
        isOpen={isDeleteModalOpen}
        onRequestClose={() => setIsDeleteModalOpen(false)}
        contentLabel="Confirm Delete"
        className="modal-dialog"
        overlayClassName="modal-overlay"
      >
        <div className="modal-content">
          <h2>Confirm Deletion</h2>
          <p>Are you sure you want to permanently delete your account?</p>
          <div className="modal-actions">
            <button onClick={handleDeleteAccount} className="delete-btn">Yes, Delete</button>
            <button onClick={() => setIsDeleteModalOpen(false)} className="cancel-btn">Cancel</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
