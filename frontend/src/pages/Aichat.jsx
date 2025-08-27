import React, { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabaseClient";
import Navbar from "../components/navbar";
import Sidebar from "../components/sidebar";
import { Send, Bot, User, Trash2 } from 'lucide-react';
import '../styles/Aichat.css';

// Enhanced response formatter component
function FormattedAIResponse({ response }) {
  const formatResponse = (text) => {
    if (!text) return text;

    let formatted = text;

    // Convert emoji headers to JSX-friendly format
    formatted = formatted.replace(
      /(📊|💬|🏷️|📱|👩‍💻|⚠️|💰|📈|🔍|💡)\s*\*\*([^*]+)\*\*:?\s*/g,
      '<div class="response-section"><div class="section-header"><span class="emoji">$1</span><strong class="section-title">$2</strong></div><div class="section-content">'
    );

    // Convert bullet points
    formatted = formatted.replace(
      /•\s*([^\n•]+)/g,
      '</div></div><div class="bullet-point"><span class="bullet">•</span><span class="bullet-text">$1</span></div><div class="section-content">'
    );

    // Highlight dollar amounts - THIS LINE IS NOW CORRECTED
    // Highlight amounts in INR
formatted = formatted.replace(
  /\$(\d+(?:,\d{3})*(?:\.\d{2})?)/g,
  '<span class="amount">₹$1</span>'
);


    // Highlight percentages   
    formatted = formatted.replace(
      /(\d+(?:\.\d+)?%)/g,
      '<span class="percentage">$1</span>'
    );

    // Highlight important keywords
    const keywords = ['Total', 'Average', 'Daily', 'Monthly', 'Budget', 'Category', 'Spent', 'Expenses'];
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b(${keyword})\\b(?![^<]*>)`, 'gi');
      formatted = formatted.replace(regex, '<span class="keyword">$1</span>');
    });

    // Clean up and close divs
    formatted = formatted.replace(/(<div class="section-content">)\s*(<\/div>)/g, '');
    formatted = formatted + '</div></div>';

    return formatted;
  };

  return (
    <div 
      className="formatted-ai-response"
      dangerouslySetInnerHTML={{ __html: formatResponse(response) }}
    />
  );
}

export default function Aichat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load user + chat history on mount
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

  // Save a message to Supabase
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

  // Send a message to AI
  const sendMessage = async () => {
    if (!input.trim() || !userId) return;

    const userMessage = input.trim();
    
    // Add user's message to UI
    setMessages((prev) => [...prev, { sender: "user", text: userMessage }]);
    await saveMessage("user", userMessage);

    setLoading(true);
    setInput("");

    try {
      const res = await fetch("http://localhost:5050/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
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
      const errorMessage = "I'm having trouble connecting right now. Please check your connection and try again.";
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: errorMessage },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Clear chat history
  const clearChat = async () => {
    if (!userId) return;
    await supabase.from("chat_conversations").delete().eq("user_id", userId);
    setMessages([]);
  };

  // Handle Enter key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <div className="aichat-container">
        <Sidebar />
        <div className="aichat-main">
          <Navbar />
          <div className="aichat-content">
            <div className="aichat-header">
              <h2 className="aichat-title">
                <Bot size={32} />
                Expenso AI Chat
              </h2>
              <button onClick={clearChat} className="clear-btn">
                <Trash2 size={16} />
                Clear Chat
              </button>
            </div>

            <div className="chat-box">
              {messages.map((message, index) => (
                <div key={index} className="message-wrapper">
                  <div className={`avatar ${message.sender}`}>
                    {message.sender === 'user' ? <User size={20} /> : <Bot size={20} />}
                  </div>
                  <div className={`message-content ${message.sender}`}>
                    {message.sender === 'bot' ? (
                      <FormattedAIResponse response={message.text} />
                    ) : (
                      <div>{message.text}</div>
                    )}
                  </div>
                </div>
              ))}
              
              {loading && (
                <div className="message-wrapper">
                  <div className="avatar bot">
                    <Bot size={20} />
                  </div>
                  <div className="message-content bot">
                    <div className="thinking-message">
                      <span>Analyzing your expenses</span>
                      <div className="thinking-dots">
                        <div className="thinking-dot"></div>
                        <div className="thinking-dot"></div>
                        <div className="thinking-dot"></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-container">
              <div className="chat-input">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask me about your expenses, categories, trends, or budgeting..."
                  onKeyDown={handleKeyPress}
                  disabled={loading}
                />
                <button 
                  onClick={sendMessage} 
                  disabled={loading || !input.trim()}
                  className="send-btn"
                >
                  <Send size={18} />
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}