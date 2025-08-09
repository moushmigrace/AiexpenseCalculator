import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

export default function Signupp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Email + Password Signup
  const handleSignup = async () => {
    if (password !== confirmPassword) {
      setMessage('Passwords do not match!');
      return;
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: 'http://localhost:5173/dashboard', // Redirect after email confirmation
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Account created! Check your email for verification.');
    }
  };

  // Google Login
  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: 'http://localhost:5173/dashboard',
      },
    });
    if (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="container">
      <h2>Create an Account</h2>
      <input
        type="text"
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />

      <input
        type="email"
        placeholder="Email"
        onChange={(e) => setEmail(e.target.value)}
      />

<div style={{ position: 'relative' }}>
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <span
          style={{ position: 'absolute', right: 10, top: 12, cursor: 'pointer' }}
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? <FaEye /> : <FaEyeSlash />}
        </span>
      </div>

      <div style={{ position: 'relative' }}>
        <input
          type={showConfirmPassword ? 'text' : 'password'}
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <span
          style={{ position: 'absolute', right: 10, top: 12, cursor: 'pointer' }}
          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
        >
          {showConfirmPassword ? <FaEye /> : <FaEyeSlash />}
        </span>
      </div>
      <button onClick={handleSignup}>Sign Up</button>

      <div style={{ textAlign: 'center', margin: '15px 0', color: '#888' }}>OR</div>

      <button
        onClick={handleGoogleLogin}
        style={{
          background: '#DB4437',
          color: '#fff',
          marginTop: '10px',
          fontWeight: 'bold',
        }}
      >
        Continue with Google
      </button>

      {message && <p style={{ marginTop: '10px', color: '#2575fc' }}>{message}</p>}

      <a href="/loginp" className="link">
        Already have an account? Login
      </a>
    </div>
  );
}
