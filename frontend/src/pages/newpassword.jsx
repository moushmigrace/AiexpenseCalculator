import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "../styles/newpassword.css";

export default function NewPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        setMessage("Invalid or expired reset link.");
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (password.length < 6) {
      return setMessage("Password must be at least 6 characters.");
    }
    if (password !== confirmPassword) {
      return setMessage("Passwords do not match.");
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setMessage(`Failed to update password: ${error.message}`);
    } else {
      setMessage("Password updated successfully! Redirecting...");
      setTimeout(() => navigate("/loginp"), 2000);
    }
  };

  return (
    <div className="new-password-container">
      <h2>Set New Password</h2>

      <form onSubmit={handleSubmit}>
        <label>New Password</label>
        <div className="password-field">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password"
            required
          />
          <button
            type="button"
            className="toggle-visibility"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <label>Confirm New Password</label>
        <div className="password-field">
          <input
            type={showConfirmPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            required
          />
          <button
            type="button"
            className="toggle-visibility"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          >
            {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <button type="submit" className="submit-btn">
          Update Password
        </button>
      </form>

      {message && (
        <p
          className={`message ${
            message.includes("Failed") ? "error" : "success"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
