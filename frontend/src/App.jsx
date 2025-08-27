import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Signupp from './pages/Signupp';
import Loginp from './pages/Loginp';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';
import Bill from './pages/bill';
import NewPassword from './pages/newpassword';
import Aichat from './pages/Aichat';
import { Routes, Route } from 'react-router-dom';


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Signupp />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/loginp" element={<Loginp />} />
      <Route path="/signupp" element={<Signupp />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/bill" element={<Bill/>} />
      <Route path="/bill" element={<Bill/>} />
      <Route path="/new-password" element={<NewPassword/>} />
      <Route path="/aichat" element={<Aichat/>} />
      
    </Routes>
  );
}
