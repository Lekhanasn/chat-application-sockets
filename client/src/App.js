import React, { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SERVER_URL = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [name, setName] = useState('');
  const [roomId, setRoomId] = useState('general');
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [status, setStatus] = useState('Disconnected');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  const currentUser = useMemo(() => {
    const id = socketRef.current?.id;
    return users.find((user) => user.id === id)?.name || name;
  }, [users, name]);

  useEffect(() => {
    return () => {
      clearTimeout(typingTimerRef.current);
      socketRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const joinChat = (event) => {
    event.preventDefault();
    const safeName = name.trim();
    const safeRoom = roomId.trim().toLowerCase();
    if (!safeName || !safeRoom) return;

    if (!socketRef.current) {
      const socket = io(SERVER_URL, { autoConnect: true });
      socketRef.current = socket;

      socket.on('connect', () => {
        setStatus('Connected');
        socket.emit('join-room', { name: safeName, roomId: safeRoom });
      });

      socket.on('disconnect', () => setStatus('Disconnected'));
      socket.on('connect_error', () => setStatus('Connection error'));

      socket.on('joined-room', ({ roomId: joinedRoom }) => {
        setRoomId(joinedRoom);
        setJoined(true);
      });
      socket.on('chat-history', (history) => setMessages(history));
      socket.on('receive-message', (incoming) => setMessages((prev) => [...prev, incoming]));
      socket.on('system-message', (incoming) => setMessages((prev) => [...prev, { ...incoming, system: true }]));
      socket.on('room-users', (roomUsers) => setUsers(roomUsers));
      socket.on('typing', ({ name: typingName, isTyping }) => {
        setTypingUser(isTyping ? typingName : '');
      });
    } else {
      socketRef.current.emit('join-room', { name: safeName, roomId: safeRoom });
    }
  };

  const sendMessage = (event) => {
    event.preventDefault();
    if (!message.trim() || !socketRef.current) return;
    socketRef.current.emit('send-message', { text: message });
    socketRef.current.emit('typing', false);
    setMessage('');
  };

  const handleTyping = (event) => {
    const nextMessage = event.target.value;
    setMessage(nextMessage);
    if (!socketRef.current) return;
    socketRef.current.emit('typing', Boolean(nextMessage.trim()));
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => socketRef.current?.emit('typing', false), 1200);
  };

  const leaveChat = () => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setJoined(false);
    setMessages([]);
    setUsers([]);
    setStatus('Disconnected');
    setTypingUser('');
  };

  if (!joined) {
    return (
      <main className="landing">
        <div className="landing-card">
          <div className="brand-icon">💬</div>
          <h1>Chat Application</h1>
          <p>Real-time messaging powered by React, Express and Socket.IO.</p>
          <form className="join-form" onSubmit={joinChat}>
            <label>
              Your name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" maxLength={24} required />
            </label>
            <label>
              Room name
              <input value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder="general" maxLength={30} required />
            </label>
            <button type="submit">Join Chat</button>
          </form>
          <div className="feature-row">
            <span>⚡ Real-time</span><span>👥 Rooms</span><span>⌨️ Typing status</span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="chat-card">
        <header className="chat-header">
          <div>
            <h1>💬 {roomId}</h1>
            <div className="subline"><span className={`status-dot ${status === 'Connected' ? 'online' : ''}`}></span>{status} · {users.length} online</div>
          </div>
          <button className="secondary-btn" onClick={leaveChat}>Leave</button>
        </header>

        <div className="chat-body">
          <aside className="members-panel">
            <h3>Members</h3>
            {users.map((user) => (
              <div className="member" key={user.id}>
                <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
                <span>{user.name}{user.name === currentUser ? ' (You)' : ''}</span>
              </div>
            ))}
          </aside>

          <div className="conversation">
            <div className="messages">
              {messages.map((msg) => (
                <div className={`message-row ${msg.system ? 'system' : msg.senderId === socketRef.current?.id ? 'mine' : ''}`} key={msg.id}>
                  {msg.system ? (
                    <div className="system-message">{msg.text}</div>
                  ) : (
                    <div className="message-bubble">
                      <div className="message-meta"><strong>{msg.senderName}</strong><span>{formatTime(msg.timestamp)}</span></div>
                      <div>{msg.text}</div>
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div className="typing-line">{typingUser ? `${typingUser} is typing...` : ' '}</div>
            <form className="message-form" onSubmit={sendMessage}>
              <input value={message} onChange={handleTyping} placeholder="Type a message..." maxLength={500} autoFocus />
              <button type="submit">Send</button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
