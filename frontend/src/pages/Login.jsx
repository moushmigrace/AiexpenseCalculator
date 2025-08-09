import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSignup = async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: 'http://localhost:5173/dashboard', // Where user is sent after clicking magic link
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Check your email for the magic login link!');
    }
  };

  return (
    <div className="container">
      <h2> Login</h2>
      <input
        type="email"
        placeholder="Enter your email"
        onChange={(e) => setEmail(e.target.value)}
      />
      <button onClick={handleSignup}>Send Magic Link</button>
      {message && <p style={{ marginTop: '10px', color: '#2575fc' }}>{message}</p>}
      <a href="/login" className="link">Already have a link? Check your inbox</a>
    </div>
  );
}
