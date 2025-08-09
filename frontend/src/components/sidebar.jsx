import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FaTachometerAlt,
  FaChartBar,
  FaUser,
  FaRobot,
  FaBars
} from 'react-icons/fa';
import './Sidebar.css'; // Import external CSS

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const location = useLocation();

  const toggleSidebar = () => setIsOpen(!isOpen);

  const links = [
    { name: 'Dashboard', path: '/dashboard', icon: <FaTachometerAlt /> },
    { name: 'Analytics', path: '/analytics', icon: <FaChartBar /> },
    { name: 'Profile', path: '/profile', icon: <FaUser /> },
    { name: 'AI Guide', path: '/aiguide', icon: <FaRobot /> }
  ];

  return (
    <div className={`sidebar ${isOpen ? 'expanded' : 'collapsed'}`}>
      <div className="sidebar-header">
        <h1 className={`sidebar-title ${isOpen ? 'visible' : 'hidden'}`}></h1>
        <button onClick={toggleSidebar} className="sidebar-toggle">
          <FaBars />
        </button>
      </div>

      <ul className="sidebar-links">
        {links.map((link) => (
          <li
            key={link.name}
            className={`sidebar-link ${location.pathname === link.path ? 'active' : ''}`}
          >
            <Link to={link.path} className="link-content">
              <span className="iconn">{link.icon}</span>
              {isOpen && <span className="label">{link.name}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Sidebar;
