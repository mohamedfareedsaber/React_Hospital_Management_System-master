import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import { 
  FaEnvelope, 
  FaUser, 
  FaPhone, 
  FaCalendar,
  FaSearch,
  FaReply,
  FaTrash,
  FaExclamationCircle
} from "react-icons/fa";
import "../styles/Messages.css";

const Messages = () => {
  const [messages, setMessages] = useState([]);
  const [filteredMessages, setFilteredMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useContext(Context);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        setLoading(true);
        const { data } = await axios.get(
          "http://localhost:4000/api/v1/message/getall",
          { withCredentials: true }
        );
        const messagesData = data.messages || [];
        setMessages(messagesData);
        setFilteredMessages(messagesData);
      } catch (error) {
        console.error("Failed to fetch messages:", error);
        toast.error("Failed to load messages");
        setMessages([]);
        setFilteredMessages([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = messages.filter(message =>
        message.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        message.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        message.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        message.message.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredMessages(filtered);
    } else {
      setFilteredMessages(messages);
    }
  }, [searchTerm, messages]);

  const handleDeleteMessage = async (messageId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      // Add your delete endpoint here
      // await axios.delete(`http://localhost:4000/api/v1/message/${messageId}`, {
      //   withCredentials: true
      // });
      
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
      setFilteredMessages(prev => prev.filter(msg => msg._id !== messageId));
      
      if (selectedMessage && selectedMessage._id === messageId) {
        setSelectedMessage(null);
      }
      
      toast.success("Message deleted successfully");
    } catch (error) {
      toast.error("Failed to delete message");
    }
  };

  const handleReply = (message) => {
    const subject = `Re: Your message to MediCare Clinic`;
    const body = `Dear ${message.firstName} ${message.lastName},\n\nThank you for your message. `;
    const mailtoLink = `mailto:${message.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink, '_blank');
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <section className="clinic-messages-page">
      <div className="messages-container">
        {/* Header */}
        <div className="messages-header">
          <div className="header-content">
            <div className="header-icon">
              <FaEnvelope />
            </div>
            <div>
              <h1>Patient Messages</h1>
              <p>Manage and respond to patient inquiries and feedback</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat">
              <span className="number">{messages.length}</span>
              <span className="label">Total Messages</span>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="messages-actions">
          <div className="search-box">
            <FaSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search messages by name, email, or content..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        <div className="messages-layout">
          {/* Messages List */}
          <div className="messages-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading messages...</p>
              </div>
            ) : filteredMessages.length > 0 ? (
              filteredMessages.map((message) => (
                <div
                  key={message._id}
                  className={`message-item ${selectedMessage?._id === message._id ? 'selected' : ''}`}
                  onClick={() => setSelectedMessage(message)}
                >
                  <div className="message-avatar">
                    {getInitials(message.firstName, message.lastName)}
                  </div>
                  <div className="message-preview">
                    <div className="message-header">
                      <h4>{message.firstName} {message.lastName}</h4>
                      <span className="message-time">
                        {formatDate(message.createdAt || new Date())}
                      </span>
                    </div>
                    <p className="message-excerpt">
                      {message.message.length > 100 
                        ? `${message.message.substring(0, 100)}...` 
                        : message.message
                      }
                    </p>
                    <div className="message-meta">
                      <span className="email">{message.email}</span>
                      <span className="phone">{message.phone}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <FaEnvelope className="empty-icon" />
                <h3>No Messages</h3>
                <p>
                  {messages.length === 0 
                    ? "No messages have been received yet."
                    : "No messages match your search criteria."
                  }
                </p>
              </div>
            )}
          </div>

          {/* Message Detail */}
          <div className="message-detail">
            {selectedMessage ? (
              <div className="detail-content">
                <div className="detail-header">
                  <div className="sender-info">
                    <div className="sender-avatar">
                      {getInitials(selectedMessage.firstName, selectedMessage.lastName)}
                    </div>
                    <div>
                      <h2>{selectedMessage.firstName} {selectedMessage.lastName}</h2>
                      <p className="sender-contact">
                        <FaEnvelope /> {selectedMessage.email} • <FaPhone /> {selectedMessage.phone}
                      </p>
                    </div>
                  </div>
                  <div className="message-actions">
                    <button
                      className="btn-reply"
                      onClick={() => handleReply(selectedMessage)}
                    >
                      <FaReply />
                      Reply
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteMessage(selectedMessage._id)}
                    >
                      <FaTrash />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="message-content">
                  <div className="content-header">
                    <FaCalendar className="content-icon" />
                    <span>Received {formatDate(selectedMessage.createdAt || new Date())}</span>
                  </div>
                  <div className="message-text">
                    {selectedMessage.message}
                  </div>
                </div>

                <div className="quick-actions">
                  <h4>Quick Responses</h4>
                  <div className="response-templates">
                    <button
                      className="response-btn"
                      onClick={() => {
                        const body = `Dear ${selectedMessage.firstName}, thank you for your message. We will get back to you shortly.`;
                        const mailtoLink = `mailto:${selectedMessage.email}?body=${encodeURIComponent(body)}`;
                        window.open(mailtoLink, '_blank');
                      }}
                    >
                      Acknowledge Receipt
                    </button>
                    <button
                      className="response-btn"
                      onClick={() => {
                        const body = `Dear ${selectedMessage.firstName}, we have received your inquiry and will respond within 24 hours.`;
                        const mailtoLink = `mailto:${selectedMessage.email}?body=${encodeURIComponent(body)}`;
                        window.open(mailtoLink, '_blank');
                      }}
                    >
                      Standard Response
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="no-selection">
                <FaExclamationCircle className="no-selection-icon" />
                <h3>Select a Message</h3>
                <p>Choose a message from the list to view its details and respond.</p>
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        {filteredMessages.length > 0 && (
          <div className="summary-section">
            <p>
              Showing <strong>{filteredMessages.length}</strong> of <strong>{messages.length}</strong> messages
              {searchTerm && ` matching "${searchTerm}"`}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default Messages;