let io = null;

function initSocket(server, corsOrigin) {
  const { Server } = require("socket.io");
  io = new Server(server, {
    cors: { origin: corsOrigin, credentials: true },
  });

  io.on("connection", (socket) => {
    socket.on("disconnect", () => {});
  });

  return io;
}

function getIO() {
  if (!io) throw new Error("Socket.IO not initialized yet");
  return io;
}

// Broadcast that a room's status/availability changed so every connected
// client can update instantly without a page refresh.
function emitRoomUpdate(room) {
  if (!io) return;
  io.emit("room:update", {
    id: room.id,
    roomNumber: room.roomNumber,
    status: room.status,
    version: room.version,
  });
}

function emitBookingEvent(event, payload) {
  if (!io) return;
  io.emit(event, payload);
}

module.exports = { initSocket, getIO, emitRoomUpdate, emitBookingEvent };
