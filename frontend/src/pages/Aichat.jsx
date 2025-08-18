import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import Navbar from "../components/navbar";
import Sidebar from "../components/sidebar";
import "./../styles/Aichat.css";

export default function Aichat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);

  // ✅ Load user + chat history on mount
  useEffect(() => {
    const loadUserAndMessages = async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (!userError && user) {
        setUserId(user.id);
        const { data: history, error: historyError } = await supabase
          .from("chat_conversations")
          .select("role, message")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true });

        if (!historyError && history) {
          setMessages(
            history.map((m) => ({
              sender: m.role === "assistant" ? "bot" : "user",
              text: m.message,
            }))
          );
        }
      }
    };

    loadUserAndMessages();
  }, []);

  // ✅ Save a message to Supabase
  const saveMessage = async (role, message) => {
    if (!userId) return;
    await supabase.from("chat_conversations").insert([
      {
        user_id: userId,
        role,
        message,
      },
    ]);
  };

  // ✅ Send a message to AI
  const sendMessage = async () => {
    if (!input.trim() || !userId) return;

    // Add user's message to UI and DB
    setMessages((prev) => [...prev, { sender: "user", text: input }]);
    await saveMessage("user", input);

    setLoading(true);
    try {
      const res = await fetch("http://localhost:5050/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          userId,
        }),
      });

      if (!res.ok) throw new Error(`Server responded with ${res.status}`);

      const data = await res.json();
      const reply = data.reply || "No reply from server.";

      // Add bot's reply to UI and DB
      setMessages((prev) => [...prev, { sender: "bot", text: reply }]);
      await saveMessage("assistant", reply);
    } catch (err) {
      console.error("Error contacting AI:", err);
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Error: Could not reach AI server." },
      ]);
    } finally {
      setLoading(false);
      setInput("");
    }
  };

  // ✅ Clear chat history
  const clearChat = async () => {
    if (!userId) return;
    await supabase.from("chat_conversations").delete().eq("user_id", userId);
    setMessages([]);
  };

  return (
    <div className="aichat-container">
      <Sidebar />
      <div className="aichat-main">
        <Navbar />
        <div className="aichat-content">
          <h2>Expenso AI Chat</h2>

          <button
            onClick={clearChat}
            style={{
              background: "#ff4d4f",
              color: "white",
              padding: "5px 10px",
              borderRadius: "5px",
              marginBottom: "10px",
              border: "none",
              cursor: "pointer",
              width:200,
            }}
          >
            Clear Chat
          </button>

          <div className="chat-box">
            {messages.map((m, i) => (
              <div key={i} className={`message ${m.sender}`}>
                {m.text}
              </div>
            ))}
            {loading && <div className="message bot">Thinking...</div>}
          </div>

          <div className="chat-input">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me about your expenses..."
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
            <button onClick={sendMessage} disabled={loading}>
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
