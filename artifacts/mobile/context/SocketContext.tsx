import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

export interface Device {
  name: string;
  socketId: string;
}

export interface Message {
  id: string;
  fromName: string;
  toName?: string;
  content: string;
  timestamp: number;
  isOwn: boolean;
  isDirect: boolean;
}

export type CallStatus = "idle" | "incoming" | "outgoing" | "active";

export interface CallState {
  status: CallStatus;
  remoteDevice?: Device;
}

interface SocketContextValue {
  socket: Socket | null;
  devices: Device[];
  messages: Message[];
  callState: CallState;
  deviceName: string;
  isConnected: boolean;
  saveDeviceName: (name: string) => Promise<void>;
  sendMessage: (content: string) => void;
  sendDirectMessage: (toSocketId: string, toName: string, content: string) => void;
  callDevice: (device: Device) => void;
  answerCall: () => void;
  rejectCall: () => void;
  endCall: () => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);
const MESSAGES_KEY = "lan_calling_messages";
const MAX_STORED = 500;

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [callState, setCallState] = useState<CallState>({ status: "idle" });
  const [deviceName, setDeviceName] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const deviceNameRef = useRef(deviceName);
  deviceNameRef.current = deviceName;
  const messagesLoadedRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem("deviceName").then((name) => {
      if (name) setDeviceName(name);
    });
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(MESSAGES_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed: Message[] = JSON.parse(raw);
            setMessages(parsed.slice(-MAX_STORED));
          } catch {
          }
        }
      })
      .finally(() => {
        messagesLoadedRef.current = true;
      });
  }, []);

  useEffect(() => {
    if (!messagesLoadedRef.current) return;
    const sliced = messages.slice(-MAX_STORED);
    AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(sliced)).catch(() => {});
  }, [messages]);

  const saveDeviceName = useCallback(async (name: string) => {
    await AsyncStorage.setItem("deviceName", name);
    setDeviceName(name);
  }, []);

  useEffect(() => {
    if (!deviceName) return;

    const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "localhost";
    const s: Socket = io(`https://${domain}`, {
      path: "/api/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1500,
    });

    socketRef.current = s;
    setSocket(s);

    s.on("connect", () => {
      setIsConnected(true);
      s.emit("register-device", { name: deviceName, socketId: s.id });
      s.emit("get-devices");
    });

    s.on("disconnect", () => {
      setIsConnected(false);
      setDevices([]);
    });

    s.on("device-list", (list: Device[]) => {
      setDevices(list);
    });

    s.on("device-online", (device: Device) => {
      setDevices((prev) => {
        if (prev.find((d) => d.socketId === device.socketId)) return prev;
        return [...prev, device];
      });
    });

    s.on("device-offline", (device: { socketId: string }) => {
      setDevices((prev) => prev.filter((d) => d.socketId !== device.socketId));
    });

    s.on("call-offer", (data: { fromName: string; fromSocketId: string }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setCallState({
        status: "incoming",
        remoteDevice: { name: data.fromName, socketId: data.fromSocketId },
      });
    });

    s.on("call-answer", () => {
      setCallState((prev) => ({ ...prev, status: "active" }));
    });

    s.on("call-reject", () => {
      setCallState({ status: "idle" });
    });

    s.on("call-end", () => {
      setCallState({ status: "idle" });
    });

    s.on("private-message", (data: { fromName: string; content: string }) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          fromName: data.fromName,
          content: data.content,
          timestamp: Date.now(),
          isOwn: false,
          isDirect: false,
        },
      ]);
    });

    s.on("direct-message", (data: { fromName: string; content: string }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          fromName: data.fromName,
          content: data.content,
          timestamp: Date.now(),
          isOwn: false,
          isDirect: true,
        },
      ]);
    });

    return () => {
      s.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [deviceName]);

  const sendMessage = useCallback((content: string) => {
    const s = socketRef.current;
    if (!s || !content.trim()) return;
    const name = deviceNameRef.current;
    s.emit("private-message", { fromName: name, content });
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        fromName: name,
        content,
        timestamp: Date.now(),
        isOwn: true,
        isDirect: false,
      },
    ]);
  }, []);

  const sendDirectMessage = useCallback(
    (toSocketId: string, toName: string, content: string) => {
      const s = socketRef.current;
      if (!s || !content.trim()) return;
      const name = deviceNameRef.current;
      s.emit("direct-message", { toSocketId, fromName: name, content });
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          fromName: name,
          toName,
          content,
          timestamp: Date.now(),
          isOwn: true,
          isDirect: true,
        },
      ]);
    },
    [],
  );

  const callDevice = useCallback((device: Device) => {
    const s = socketRef.current;
    if (!s) return;
    setCallState({ status: "outgoing", remoteDevice: device });
    s.emit("call-offer", {
      fromName: deviceNameRef.current,
      fromSocketId: s.id,
      targetSocketId: device.socketId,
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const answerCall = useCallback(() => {
    const s = socketRef.current;
    if (!s) return;
    s.emit("call-answer", { fromName: deviceNameRef.current });
    setCallState((prev) => ({ ...prev, status: "active" }));
  }, []);

  const rejectCall = useCallback(() => {
    const s = socketRef.current;
    if (!s) return;
    s.emit("call-reject", { fromName: deviceNameRef.current });
    setCallState({ status: "idle" });
  }, []);

  const endCall = useCallback(() => {
    const s = socketRef.current;
    if (!s) return;
    s.emit("call-end", { fromName: deviceNameRef.current });
    setCallState({ status: "idle" });
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        devices,
        messages,
        callState,
        deviceName,
        isConnected,
        saveDeviceName,
        sendMessage,
        sendDirectMessage,
        callDevice,
        answerCall,
        rejectCall,
        endCall,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}
