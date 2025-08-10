// src/components/Navbar.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSignOutAlt, FaUserCircle, FaUpload } from 'react-icons/fa';
import { supabase } from '../lib/supabaseClient'; 
import './Navbar.css'; // Import the CSS file

const Navbar = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate('/login');
      else setUser(data.session.user);
    });
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/loginp');
  };

  const handleUploadClick = () => {
    navigate('/bill');
  };

  return (
    <nav className="navbar">
      <button onClick={handleUploadClick} className="upload-btn">
        <FaUpload />
        <span>Upload Bill</span>
      </button>

      <div className="profile-section">
        <FaUserCircle className="profile-icon" />
        
        <button onClick={handleLogout} className="logout-btn">
          <FaSignOutAlt />
          <span className="logout-text">Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
