// Example: How to integrate both components in your main layout
// src/layouts/MainLayout.jsx

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import './MainLayout.css';

const MainLayout = ({ children }) => {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth <= 767;
      setIsMobile(mobile);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleSidebarToggle = (isExpanded) => {
    setSidebarExpanded(isExpanded);
  };

  return (
    <div className="main-layout">
      <Sidebar 
        onToggle={handleSidebarToggle}
        isNavbarAware={true}
      />
      
      <Navbar 
        sidebarExpanded={sidebarExpanded}
      />
      
      <main className={`main-content ${
        isMobile 
          ? 'mobile' 
          : sidebarExpanded 
            ? 'sidebar-expanded' 
            : 'sidebar-collapsed'
      }`}>
        {children}
      </main>
    </div>
  );
};

export default MainLayout;