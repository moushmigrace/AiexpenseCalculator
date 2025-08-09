import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSignup = async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: 'http://localhost:5173/dashboard',
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Check your email for the magic login link!');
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
      <h2>Sign Up / Login</h2>
      <input
        type="email"
        placeholder="Enter your email"
        onChange={(e) => setEmail(e.target.value)}
      />
      <button onClick={handleSignup}>Send Magic Link</button>
      <button onClick={handleGoogleLogin} style={{ marginTop: '10px' }}>
        Continue with Google
      </button>
      {message && <p style={{ marginTop: '10px', color: '#2575fc' }}>{message}</p>}
      <a href="/login" className="link">Already have a link? Check your inbox</a>
    </div>
  );
}
