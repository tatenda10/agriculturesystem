import { useEffect, useMemo, useState } from 'react'
import { FiMessageSquare, FiPhone, FiSearch, FiUser } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { messages as messageApi } from '../api/client'
import { formatPersonName, toArray } from '../utils/marketplace'

function getConversationInitial(contact) {
  const label = formatPersonName(contact)
  return label ? label.charAt(0).toUpperCase() : 'U'
}

export default function Messages() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [contacts, setContacts] = useState([])
  const [allMessages, setAllMessages] = useState([])
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [contactSearch, setContactSearch] = useState('')
  const [newMessage, setNewMessage] = useState('')
  const [manualEmail, setManualEmail] = useState('')
  const [manualPhone, setManualPhone] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadContacts(contactSearch)
    }, 250)

    return () => clearTimeout(timeout)
  }, [contactSearch])

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [conversationData, messageData] = await Promise.all([messageApi.conversations(), messageApi.list()])
      setConversations(conversationData)
      setAllMessages(toArray(messageData))
      await loadContacts('')
    } catch (err) {
      setError(err.message || 'Failed to load messages.')
    } finally {
      setLoading(false)
    }
  }

  async function loadContacts(query) {
    try {
      const data = await messageApi.contacts(query)
      setContacts(data)
    } catch (err) {
      setError(err.message || 'Failed to load contacts.')
    }
  }

  const filteredConversations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return conversations.filter((conversation) => {
      const contact = conversation.contact || {}
      return (
        !query ||
        formatPersonName(contact).toLowerCase().includes(query) ||
        (contact.email || '').toLowerCase().includes(query) ||
        (contact.phone || '').toLowerCase().includes(query) ||
        (conversation.last_message || '').toLowerCase().includes(query)
      )
    })
  }, [conversations, searchTerm])

  const visibleMessages = useMemo(() => {
    if (!selectedConversation) return []
    return allMessages
      .filter((message) => message.sender === selectedConversation.id || message.recipient === selectedConversation.id)
      .sort((left, right) => new Date(left.created_at) - new Date(right.created_at))
  }, [allMessages, selectedConversation])

  async function handleSendMessage() {
    if (!newMessage.trim()) return

    setError('')
    try {
      const payload = { content: newMessage.trim() }
      if (selectedConversation?.id) payload.recipient_id = selectedConversation.id
      if (!selectedConversation?.id && manualEmail.trim()) payload.recipient_email = manualEmail.trim()
      if (!selectedConversation?.id && manualPhone.trim()) payload.recipient_phone = manualPhone.trim()

      await messageApi.send(payload)
      setNewMessage('')
      setManualEmail('')
      setManualPhone('')
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to send message.')
    }
  }

  if (loading) {
    return (
      <div className="messages-page-shell">
        <div className="card">
          <p>Loading conversations...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="messages-page-shell">
      <div className="messages-page-header">
        <div>
          <h1 className="page-title">Messages</h1>
          <p className="page-subtitle">
            Chat with {user?.role === 'farmer' ? 'buyers' : 'farmers'}, search conversations, and start a new thread without leaving the page.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="messages-layout">
        <aside className="messages-sidebar-panel">
          <div className="messages-panel-section">
            <label className="messages-section-label">Search conversations</label>
            <div className="search-input-wrapper">
              <FiSearch className="search-icon" />
              <input
                type="text"
                className="filter-input search-input messages-search-input"
                placeholder="Search by name, email, phone, or message..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>

          <div className="messages-panel-section messages-panel-section-border">
            <div className="messages-section-heading-row">
              <h2 className="messages-section-title">Start new conversation</h2>
              <span className="messages-section-caption">
                {user?.role === 'farmer' ? 'Buyers' : 'Farmers'}
              </span>
            </div>

            <input
              type="text"
              className="form-control messages-control"
              placeholder={`Search ${user?.role === 'farmer' ? 'buyers' : 'farmers'}...`}
              value={contactSearch}
              onChange={(event) => setContactSearch(event.target.value)}
            />

            <select
              className="form-control messages-control"
              value={selectedConversation?.id || ''}
              onChange={(event) => {
                const next = contacts.find((contact) => String(contact.id) === event.target.value)
                if (next) setSelectedConversation(next)
              }}
            >
              <option value="">Select a contact</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {formatPersonName(contact)} {contact.email ? `(${contact.email})` : contact.phone ? `(${contact.phone})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="messages-conversation-list">
            {filteredConversations.length === 0 ? (
              <div className="messages-empty-box">
                <FiMessageSquare />
                <p>No conversations found.</p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const contact = conversation.contact || {}
                const isActive = selectedConversation?.id === conversation.id

                return (
                  <button
                    key={conversation.id}
                    type="button"
                    className={`messages-conversation-item ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedConversation(contact)}
                  >
                    <div className="messages-avatar">{getConversationInitial(contact)}</div>
                    <div className="messages-conversation-copy">
                      <div className="messages-conversation-topline">
                        <h3>{formatPersonName(contact)}</h3>
                        <span>
                          {conversation.last_message_at ? new Date(conversation.last_message_at).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p>{conversation.last_message}</p>
                    </div>
                    {conversation.unread_count > 0 && (
                      <span className="messages-unread-pill">{conversation.unread_count}</span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </aside>

        <section className="messages-chat-panel">
          <div className="messages-chat-header">
            {selectedConversation ? (
              <div className="messages-chat-identity">
                <div className="messages-avatar messages-avatar-large">{getConversationInitial(selectedConversation)}</div>
                <div>
                  <h2>{formatPersonName(selectedConversation)}</h2>
                  <div className="messages-identity-meta">
                    <span><FiUser /> {selectedConversation.email || 'No email available'}</span>
                    <span><FiPhone /> {selectedConversation.phone || 'No phone available'}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="messages-chat-placeholder-header">
                <h2>Select or create a conversation</h2>
                <p>Pick a contact from the left or use a new email / phone number below.</p>
              </div>
            )}
          </div>

          <div className="messages-thread">
            {!selectedConversation ? (
              <div className="messages-empty-box messages-empty-box-wide">
                <FiMessageSquare />
                <p>Choose a conversation to view the thread.</p>
              </div>
            ) : visibleMessages.length === 0 ? (
              <div className="messages-empty-box messages-empty-box-wide">
                <FiMessageSquare />
                <p>No messages yet. Send the first one below.</p>
              </div>
            ) : (
              visibleMessages.map((message) => {
                const isMine = message.sender === user?.id
                return (
                  <div key={message.id} className={`messages-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                    <div className={`messages-bubble ${isMine ? 'mine' : 'theirs'}`}>
                      <p>{message.content}</p>
                      <span>
                        {message.created_at ? new Date(message.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          <div className="messages-compose-panel">
            {!selectedConversation && (
              <div className="messages-manual-recipient-grid">
                <input
                  type="email"
                  className="form-control"
                  placeholder="New recipient email"
                  value={manualEmail}
                  onChange={(event) => setManualEmail(event.target.value)}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="New recipient phone number"
                  value={manualPhone}
                  onChange={(event) => setManualPhone(event.target.value)}
                />
              </div>
            )}

            <div className="messages-compose-row">
              <textarea
                className="form-control messages-compose-input"
                value={newMessage}
                onChange={(event) => setNewMessage(event.target.value)}
                placeholder="Type a message..."
                rows="2"
              />
              <button type="button" className="btn btn-primary messages-send-btn" onClick={handleSendMessage} disabled={!newMessage.trim()}>
                Send
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
