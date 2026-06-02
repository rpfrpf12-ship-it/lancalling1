import { Redirect } from "expo-router";
import { useSocket } from "@/context/SocketContext";

export default function Index() {
  const { deviceName } = useSocket();
  if (!deviceName) return <Redirect href="/setup" />;
  return <Redirect href="/(tabs)" />;
}
