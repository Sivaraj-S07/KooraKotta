import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [roomUpdates, setRoomUpdates] = useState({}); // { [roomId]: { status, version } }
  const [lastEvent, setLastEvent] = useState(null);

  useEffect(() => {
    // In production the backend serves this app from the same domain, so
    // same-origin ("") is the correct default — Socket.IO connects to
    // whatever host the page was loaded from. VITE_SOCKET_URL only needs to
    // be set for local dev (separate Vite/Express ports) or if the frontend
    // is ever deployed on a different origin than the backend.
    const socketUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.DEV ? "http://localhost:5000" : window.location.origin);
    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("room:update", (payload) => {
      setRoomUpdates((prev) => ({ ...prev, [payload.id]: payload }));
    });

    ["booking:locked", "booking:confirmed", "booking:cancelled", "booking:expired"].forEach((evt) => {
      socket.on(evt, (payload) => setLastEvent({ type: evt, payload, at: Date.now() }));
    });

    return () => socket.disconnect();
  }, []);

  return (
    <SocketContext.Provider value={{ connected, roomUpdates, lastEvent }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
