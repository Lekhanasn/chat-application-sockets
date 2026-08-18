# Chat Application (Sockets)

A complete real-time chat application built with **React**, **Node.js**, **Express**, and **Socket.IO**.

## Features

- Real-time one-to-many chat using Socket.IO
- Join any room with your name
- Online member list
- Message history retained in memory while the server is running
- Typing indicator
- Join/leave system messages
- Responsive interface for desktop and mobile
- REST health endpoint for the backend

## Requirements

Install:
- Node.js 18+ (Node 20 LTS recommended)
- VS Code

## Project structure

```text
chat-application-sockets/
├── client/             # React frontend
│   ├── src/
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
├── server/             # Express + Socket.IO backend
│   ├── server.js
│   └── package.json
├── package.json
└── README.md
```

## Run in VS Code

### 1. Install dependencies

Open a terminal in the project root and run:

```bash
npm run install-all
```

### 2. Start the backend

Open Terminal 1:

```bash
npm run dev-server
```

The backend runs at:

```text
http://localhost:5000
```

You can check it with:

```text
http://localhost:5000/api/health
```

### 3. Start the frontend

Open Terminal 2:

```bash
npm run dev-client
```

The React app opens at:

```text
http://localhost:3000
```

## Test real-time chat

1. Open `http://localhost:3000`.
2. Enter a name such as `User 1` and room `general`.
3. Open another browser window or an incognito window.
4. Join the same `general` room as `User 2`.
5. Send messages from either window.
6. You should see messages, member updates, join/leave notifications, and typing status in real time.

## Important

The server stores messages only in memory. Restarting the backend clears the chat history. For a production project, connect the server to MongoDB/PostgreSQL and add authentication.

## Optional: production frontend build

```bash
npm run build --prefix client
```

