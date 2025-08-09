import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Loginp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Login successful! Redirecting...');
      window.location.href = '/dashboard';
    }
  };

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
      <h2>Login</h2>

      <input
        type="email"
        placeholder="Email"
        onChange={(e) => setEmail(e.target.value)}
        value={email}
      />
      <input
        type="password"
        placeholder="Password"
        onChange={(e) => setPassword(e.target.value)}
        value={password}
      />

      <button onClick={handleLogin}>Login</button>

      <hr style={{ margin: '20px 0' }} />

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

      {message && (
        <p style={{ marginTop: '10px', color: '#2575fc' }}>{message}</p>
      )}

      <a href="/signupp" className="link" style={{ marginTop: '10px', display: 'block' }}>
        Don’t have an account? Sign up
      </a>
    </div>
  );
}
