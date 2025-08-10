import React, { useState } from 'react';
import { Eye, EyeOff, DollarSign, TrendingUp, Mail, Lock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import '../styles/Login.css';
import { useNavigate } from 'react-router-dom';

const Loginp = ({ onSwitchToSignup }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [forgotEmail, setForgotEmail] = useState('');
  const [message, setMessage] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleForgotEmailChange = (e) => {
    setForgotEmail(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    const { error } = await supabase.auth.signInWithPassword({
      email: formData.email,
      password: formData.password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Login successful! Redirecting...');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1000);
    }
  };

  // Forgot Password submit handler
  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    if (!forgotEmail) {
      setMessage('Please enter your email address');
      return;
    }

    const { data, error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: 'http://localhost:5173/new-password', // page where user sets new password
    });

    if (error) {
      setMessage('Error sending reset email: ' + error.message);
    } else {
      setMessage('Password reset email sent! Please check your inbox.');
      setShowForgotPassword(false);
      setForgotEmail('');
    }
  };

  const handleGoogleLogin = async () => {
    setMessage('');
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
    <div className="login-container">
      <div className="login-wrapper">
        {/* Logo and Header */}
        <div className="header-section">
          <div className="logo-container">
            <div className="logo-icon">
              <DollarSign className="dollar-icon" />
              <TrendingUp className="trending-icon" />
            </div>
            <h1 className="brand-title">Expenso</h1>
          </div>
          <p className="brand-tagline">Smart spending, smarter savings</p>
        </div>

        {/* Conditionally show login form or forgot password form */}
        {!showForgotPassword ? (
          <div className="form-card">
            <div className="form-header">
              <h2 className="form-title">Welcome back</h2>
              <p className="form-subtitle">Sign in to your account to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {/* Email Input */}
              <div className="input-group">
                <label htmlFor="email" className="input-label">
                  Email Address
                </label>
                <div className="input-wrapper">
                  <div className="input-icon">
                    <Mail className="icon" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="input-group">
                <label htmlFor="password" className="input-label">
                  Password
                </label>
                <div className="input-wrapper">
                  <div className="input-icon">
                    <Lock className="icon" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    className="form-input password-input"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="icon" /> : <Eye className="icon" />}
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="forgot-password">
                <button
                  type="button"
                  className="forgot-link"
                  onClick={() => {
                    setMessage('');
                    setShowForgotPassword(true);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {/* Login Button */}
              <button type="submit" className="login-button">
                Sign In
              </button>

              {/* Divider */}
              <div className="divider">
                <div className="divider-line"></div>
                <span className="divider-text">or</span>
              </div>

              {/* Google Sign In */}
              <button
                type="button"
                className="google-button"
                onClick={handleGoogleLogin}
              >
                <svg className="google-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            </form>

            {/* Sign Up Link */}
            <div className="switch-form">
              <p className="switch-text">
                Don't have an account?{' '}
                <button
                  onClick={() => navigate('/signupp')}
                  className="switch-link"
                  type="button"
                >
                  Sign up here
                </button>
              </p>
            </div>
          </div>
        ) : (
          // Forgot Password Form
          <div className="form-card">
            <div className="form-header">
              <h2 className="form-title">Reset Password</h2>
              <p className="form-subtitle">
                Enter your email to receive a password reset link.
              </p>
            </div>
            <form onSubmit={handleForgotPasswordSubmit} className="login-form">
              <div className="input-group">
                <label htmlFor="forgotEmail" className="input-label">
                  Email Address
                </label>
                <div className="input-wrapper">
                  <div className="input-icon">
                    <Mail className="icon" />
                  </div>
                  <input
                    id="forgotEmail"
                    name="forgotEmail"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={handleForgotEmailChange}
                    className="form-input"
                    placeholder="Enter your email"
                  />
                </div>
              </div>
              <button type="submit" className="login-button">
                Send Reset Link
              </button>
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setShowForgotPassword(false);
                  setMessage('');
                }}
                style={{ marginTop: '10px', backgroundColor: '#ccc', color: '#000' }}
              >
                Cancel
              </button>
            </form>
          </div>
        )}

        {message && (
          <p
            style={{
              marginTop: '10px',
              color: message.includes('error') || message.includes('Error') ? 'red' : '#2575fc',
              fontWeight: 'bold',
              textAlign: 'center',
            }}
          >
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

export default Loginp;
