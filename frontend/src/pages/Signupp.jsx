import React, { useState } from 'react';
import { Eye, EyeOff, DollarSign, TrendingUp, Mail, Lock, User } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import '../styles/Signup.css';
import { useNavigate } from 'react-router-dom';

const Signupp = ({ onSwitchToLogin }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSwitchToLogin = () => {
    if (onSwitchToLogin) {
      onSwitchToLogin();
    } else {
      navigate('/loginp');
    }
  };

  // Signup via magic link (email OTP) — ignoring password fields in backend logic
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (formData.password !== formData.confirmPassword) {
      setMessage('Passwords do not match!');
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: formData.email,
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
    <div className="signup-container">
      <div className="signup-wrapper">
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

        {/* Signup Form */}
        <div className="form-card">
          <div className="form-header">
            <h2 className="form-title">Create Account</h2>
            <p className="form-subtitle">Join thousands managing their finances smarter</p>
          </div>

          <form onSubmit={handleSubmit} className="signup-form">
            {/* Username Input */}
            <div className="input-group">
              <label htmlFor="username" className="input-label">
                Username
              </label>
              <div className="input-wrapper">
                <div className="input-icon">
                  <User className="icon" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Choose a username"
                />
              </div>
            </div>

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
  placeholder="Create a password"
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

            {/* Confirm Password Input */}
            <div className="input-group">
              <label htmlFor="confirmPassword" className="input-label">
                Confirm Password
              </label>
              <div className="input-wrapper">
                <div className="input-icon">
                  <Lock className="icon" />
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className="form-input password-input"
                  placeholder="Confirm your password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="password-toggle"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="icon" /> : <Eye className="icon" />}
                </button>
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="terms-group">
              <input
                id="terms"
                type="checkbox"
                required
                className="terms-checkbox"
              />
              <label htmlFor="terms" className="terms-label">
                I agree to the{' '}
                <a href="#" className="terms-link">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="#" className="terms-link">
                  Privacy Policy
                </a>
              </label>
            </div>

            {/* Signup Button */}
            <button type="submit" className="signup-button">
              Create Account
            </button>

            {/* Display message */}
            {message && (
              <p
                style={{
                  marginTop: '10px',
                  color: message.includes('magic login link') ? '#2575fc' : 'red',
                  textAlign: 'center',
                  fontWeight: 'bold',
                }}
                role="alert"
              >
                {message}
              </p>
            )}

            {/* Divider */}
            <div className="divider">
              <div className="divider-line"></div>
              <span className="divider-text">or</span>
            </div>

            {/* Google Sign Up */}
            <button
              type="button"
              className="google-button"
              onClick={handleGoogleLogin}
            >
              <svg className="google-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Continue with Google</span>
            </button>
          </form>

          {/* Login Link */}
          <div className="switch-form">
            <p className="switch-text">
              Already have an account?{' '}
              <button onClick={handleSwitchToLogin} className="switch-link" type="button">
                Sign in here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signupp;
