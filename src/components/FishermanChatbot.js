import React, { useState, useRef, useEffect } from 'react';
import './FishermanChatbot.css';

const FishermanChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "നമസ്കാരം! ഞാൻ Fisherman Assistant. സുരക്ഷ, കാലാവസ്ഥ, അല്ലെങ്കിൽ മീൻ പിടിക്കാൻ പറ്റിയ സമയം എന്നിവയെക്കുറിച്ച് സംശയങ്ങൾ ചോദിക്കാം.", isBot: true }
  ]);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    // Add user message
    const newMessages = [...messages, { text: inputText, isBot: false }];
    setMessages(newMessages);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: inputText }),
      });
      const data = await response.json();
      setMessages(prev => [...prev, { text: data.reply || "ക്ഷമിക്കണം, ഒരു തെറ്റ് സംഭവിച്ചു.", isBot: true }]);
    } catch (error) {
      console.error('Chat API Error:', error);
      setMessages(prev => [...prev, { text: "ക്ഷമിക്കണം, സെർവറുമായി ബന്ധപ്പെടാൻ കഴിയുന്നില്ല.", isBot: true }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fisherman-chatbot-container">
      {/* Floating Chat Button */}
      {!isOpen && (
        <button className="chat-bot-fab" onClick={() => setIsOpen(true)}>
          <span className="fab-icon">🤖</span>
          <span className="fab-tooltip">Fisherman Assistant</span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <div className="bot-info">
              <span className="bot-avatar">👨‍✈️</span>
              <div>
                <h3 className="bot-name">Fisherman Assistant</h3>
                <span className="bot-status">● Online</span>
              </div>
            </div>
            <button className="close-btn" onClick={() => setIsOpen(false)}>×</button>
          </div>

          <div className="chat-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`message-wrapper ${msg.isBot ? 'bot' : 'user'}`}>
                {msg.isBot && <span className="message-avatar">⛵</span>}
                <div className="message-bubble">
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="message-wrapper bot">
                <span className="message-avatar">⛵</span>
                <div className="message-bubble typing-indicator">
                  <span>.</span><span>.</span><span>.</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-form" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Ask about safety, weather, or time..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="chat-input"
            />
            <button type="submit" className="send-btn" disabled={!inputText.trim() || isLoading}>
              <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default FishermanChatbot;
