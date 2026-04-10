import express from "express";
import http from "http";
import cors from "cors";
import { Server as IOServer } from "socket.io";
import { roomStore } from "./roomStore";

const app = express();
app.use(cors({ origin: true, credentials: true }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, rooms: "active" });
});

const server = http.createServer(app);
const io = new IOServer(server, {
  path: "/api/socket",
  cors: { origin: "*", credentials: true },
});

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);

  socket.on("room:create", ({ code, name }: { code: string; name: string }) => {
    const snapshot = roomStore.createRoom(socket.id, name, code);
    socket.join(snapshot.code);
    io.to(snapshot.code).emit("room:update", snapshot);
  });

  socket.on("room:join", ({ code, name }: { code: string; name: string }) => {
    const result = roomStore.joinRoom(code, socket.id, name);
    if (!result.ok) { socket.emit("room:error", result.reason); return; }
    socket.join(result.snapshot.code);
    io.to(result.snapshot.code).emit("room:update", result.snapshot);
  });

  socket.on("room:start", ({ code }: { code: string }) => {
    const o = roomStore.startGame(code, socket.id);
    if (!o.ok) { socket.emit("room:error", o.reason); return; }
    io.to(code).emit("room:update", o.snapshot);
  });

  socket.on("room:answer", ({ code, optionIndex }: { code: string; optionIndex: number }) => {
    const o = roomStore.submitAnswer(code, socket.id, optionIndex);
    if (!o.ok) { socket.emit("room:error", o.reason); return; }
    io.to(code).emit("room:update", o.snapshot);
  });

  socket.on("room:next-question", ({ code }: { code: string }) => {
    const o = roomStore.nextQuestion(code, socket.id);
    if (!o.ok) { socket.emit("room:error", o.reason); return; }
    io.to(code).emit("room:update", o.snapshot);
  });

  socket.on("room:next-level", ({ code }: { code: string }) => {
    const o = roomStore.nextLevel(code, socket.id);
    if (!o.ok) { socket.emit("room:error", o.reason); return; }
    io.to(code).emit("room:update", o.snapshot);
  });

  socket.on("room:select-level", ({ code, levelIndex }: { code: string; levelIndex: number }) => {
    const o = roomStore.selectLevel(code, socket.id, levelIndex);
    if (!o.ok) { socket.emit("room:error", o.reason); return; }
    io.to(code).emit("room:update", o.snapshot);
  });

  socket.on("room:snapshot", ({ code }: { code: string }) => {
    const snap = roomStore.snapshot(code);
    if (snap) { socket.emit("room:update", snap); }
    else { socket.emit("room:error", "room-not-found"); }
  });

  socket.on("room:leave", ({ code }: { code: string }) => {
    const left = roomStore.leaveRoom(socket.id);
    if (left?.snapshot) io.to(left.code).emit("room:update", left.snapshot);
    socket.leave(code);
  });

  socket.on("disconnect", () => {
    console.log(`[disconnect] ${socket.id}`);
    const left = roomStore.leaveRoom(socket.id);
    if (left?.snapshot) io.to(left.code).emit("room:update", left.snapshot);
  });
});

const PORT = Number(process.env.PORT || 8080);
server.listen(PORT, () => {
  console.log(`IlmQuest server listening on :${PORT}`);
});
