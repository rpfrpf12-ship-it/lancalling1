import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useSocket, type Device } from "@/context/SocketContext";
import MessageModal from "@/components/MessageModal";

export default function DeviceCard({ device }: { device: Device }) {
  const colors = useColors();
  const { callDevice } = useSocket();
  const [showMessage, setShowMessage] = useState(false);

  const initials = device.name
    .split(" ")
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleCall = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    callDevice(device);
    router.push("/call");
  };

  const handleMessage = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setShowMessage(true);
  };

  return (
    <>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View
          style={[styles.avatar, { backgroundColor: colors.primary + "22" }]}
        >
          <Text style={[styles.avatarText, { color: colors.primary }]}>
            {initials}
          </Text>
        </View>

        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.foreground }]}>
            {device.name}
          </Text>
          <View style={styles.onlineRow}>
            <View
              style={[styles.onlineDot, { backgroundColor: colors.online }]}
            />
            <Text
              style={[styles.onlineLabel, { color: colors.mutedForeground }]}
            >
              Online
            </Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: colors.secondary,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
          onPress={handleMessage}
          hitSlop={8}
        >
          <Feather name="message-square" size={18} color={colors.foreground} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: colors.callGreen + "20",
              opacity: pressed ? 0.7 : 1,
            },
          ]}
          onPress={handleCall}
          hitSlop={8}
        >
          <Feather name="phone" size={18} color={colors.callGreen} />
        </Pressable>
      </View>

      <MessageModal
        visible={showMessage}
        device={device}
        onClose={() => setShowMessage(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  info: { flex: 1 },
  name: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  onlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 3,
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4 },
  onlineLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
});
