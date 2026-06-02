import { createServer } from "http";
import { Server } from "socket.io";
import app from "./app";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const httpServer = createServer(app);

const io = new Server(httpServer, {
  path: "/api/socket.io",
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

interface DeviceInfo {
  name: string;
  socketId: string;
}

declare module "socket.io" {
  interface SocketData {
    deviceInfo?: DeviceInfo;
  }
}

io.on("connection", (socket) => {
  logger.info({ addr: socket.handshake.address }, "Device connected");

  socket.on("register-device", (data: DeviceInfo) => {
    logger.info({ name: data.name }, "Device registered");
    socket.data.deviceInfo = { name: data.name, socketId: socket.id };
    socket.broadcast.emit("device-online", socket.data.deviceInfo);
  });

  socket.on("get-devices", () => {
    const online: DeviceInfo[] = [];
    for (const [id, s] of io.sockets.sockets) {
      if (id !== socket.id && s.data.deviceInfo) {
        online.push({ name: s.data.deviceInfo.name, socketId: id });
      }
    }
    socket.emit("device-list", online);
  });

  socket.on(
    "call-offer",
    (data: { fromName: string; fromSocketId: string; targetSocketId: string }) => {
      logger.info({ from: data.fromName }, "Call offer");
      socket.broadcast.emit("call-offer", {
        fromName: data.fromName,
        fromSocketId: data.fromSocketId,
      });
    },
  );

  socket.on("call-answer", (data: { fromName: string }) => {
    logger.info({ from: data.fromName }, "Call answered");
    socket.broadcast.emit("call-answer", data);
  });

  socket.on("call-reject", (data: { fromName: string }) => {
    logger.info({ from: data.fromName }, "Call rejected");
    socket.broadcast.emit("call-reject", data);
  });

  socket.on("call-end", (data: { fromName: string }) => {
    logger.info({ from: data.fromName }, "Call ended");
    socket.broadcast.emit("call-end", data);
  });

  socket.on("ice-candidate", (data: unknown) => {
    socket.broadcast.emit("ice-candidate", data);
  });

  socket.on("private-message", (data: { fromName: string; content: string }) => {
    logger.info({ from: data.fromName }, "Broadcast message");
    socket.broadcast.emit("private-message", data);
  });

  socket.on(
    "direct-message",
    (data: { toSocketId: string; fromName: string; content: string }) => {
      logger.info({ from: data.fromName, to: data.toSocketId }, "Direct message");
      io.to(data.toSocketId).emit("direct-message", {
        fromName: data.fromName,
        content: data.content,
      });
    },
  );

  socket.on("disconnect", () => {
    logger.info({ device: socket.data.deviceInfo?.name }, "Device disconnected");
    if (socket.data.deviceInfo) {
      socket.broadcast.emit("device-offline", {
        socketId: socket.id,
        name: socket.data.deviceInfo.name,
      });
    }
  });
});

httpServer.listen(port, (err?: Error) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }
  logger.info({ port }, "Server listening");
});
