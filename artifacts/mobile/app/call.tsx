import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useSocket } from "@/context/SocketContext";

export default function CallScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { callState, answerCall, rejectCall, endCall } = useSocket();
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const remoteDevice = callState.remoteDevice;
  const isActive = callState.status === "active";
  const isOutgoing = callState.status === "outgoing";
  const isIncoming = callState.status === "incoming";

  useEffect(() => {
    if (!isActive) return;
    setElapsed(0);
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, [isActive]);

  useEffect(() => {
    if (callState.status === "idle") {
      router.back();
    }
  }, [callState.status]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleEnd = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
      () => {},
    );
    endCall();
  };

  const handleReject = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    rejectCall();
  };

  const handleAnswer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    answerCall();
  };

  const toggleMute = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setMuted((m) => !m);
  };

  const toggleSpeaker = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSpeaker((s) => !s);
  };

  const initials = (remoteDevice?.name ?? "?")
    .split(" ")
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 24,
        },
      ]}
    >
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-down" size={28} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <View style={styles.callerSection}>
        <View
          style={[
            styles.avatarRing,
            { borderColor: colors.primary + "40", backgroundColor: colors.primary + "12" },
          ]}
        >
          <Text style={[styles.avatarText, { color: colors.primary }]}>
            {initials}
          </Text>
        </View>
        <Text style={[styles.callerName, { color: colors.foreground }]}>
          {remoteDevice?.name ?? "Unknown"}
        </Text>
        <Text style={[styles.callStatus, { color: colors.mutedForeground }]}>
          {isIncoming
            ? "Incoming call..."
            : isOutgoing
              ? "Calling..."
              : formatTime(elapsed)}
        </Text>
      </View>

      <View style={styles.controlsSection}>
        {isActive && (
          <View style={styles.controlsRow}>
            <View style={styles.controlItem}>
              <Pressable
                style={[
                  styles.controlBtn,
                  {
                    backgroundColor: muted ? colors.primary : colors.secondary,
                  },
                ]}
                onPress={toggleMute}
              >
                <Feather
                  name={muted ? "mic-off" : "mic"}
                  size={24}
                  color={muted ? colors.primaryForeground : colors.foreground}
                />
              </Pressable>
              <Text
                style={[styles.controlLabel, { color: colors.mutedForeground }]}
              >
                {muted ? "Unmute" : "Mute"}
              </Text>
            </View>

            <View style={styles.controlItem}>
              <Pressable
                style={[
                  styles.controlBtn,
                  {
                    backgroundColor: speaker ? colors.primary : colors.secondary,
                  },
                ]}
                onPress={toggleSpeaker}
              >
                <Feather
                  name="volume-2"
                  size={24}
                  color={
                    speaker ? colors.primaryForeground : colors.foreground
                  }
                />
              </Pressable>
              <Text
                style={[styles.controlLabel, { color: colors.mutedForeground }]}
              >
                Speaker
              </Text>
            </View>
          </View>
        )}

        {isIncoming && (
          <View style={styles.incomingRow}>
            <View style={styles.controlItem}>
              <Pressable
                style={[
                  styles.bigActionBtn,
                  { backgroundColor: colors.destructive },
                ]}
                onPress={handleReject}
              >
                <Feather name="phone-off" size={28} color="#fff" />
              </Pressable>
              <Text
                style={[styles.controlLabel, { color: colors.mutedForeground }]}
              >
                Decline
              </Text>
            </View>
            <View style={styles.controlItem}>
              <Pressable
                style={[
                  styles.bigActionBtn,
                  { backgroundColor: colors.callGreen },
                ]}
                onPress={handleAnswer}
              >
                <Feather name="phone" size={28} color="#fff" />
              </Pressable>
              <Text
                style={[styles.controlLabel, { color: colors.mutedForeground }]}
              >
                Accept
              </Text>
            </View>
          </View>
        )}

        {(isActive || isOutgoing) && (
          <View style={styles.endRow}>
            <View style={styles.controlItem}>
              <Pressable
                style={[
                  styles.bigActionBtn,
                  { backgroundColor: colors.destructive },
                ]}
                onPress={handleEnd}
              >
                <Feather name="phone-off" size={28} color="#fff" />
              </Pressable>
              <Text
                style={[styles.controlLabel, { color: colors.mutedForeground }]}
              >
                End Call
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { paddingHorizontal: 20 },
  callerSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  avatarRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  avatarText: { fontSize: 40, fontFamily: "Inter_700Bold" },
  callerName: { fontSize: 28, fontFamily: "Inter_700Bold" },
  callStatus: { fontSize: 15, fontFamily: "Inter_400Regular" },
  controlsSection: { paddingHorizontal: 32, gap: 24 },
  controlsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 40,
  },
  controlItem: { alignItems: "center", gap: 8 },
  controlBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  controlLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  incomingRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 60,
  },
  bigActionBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  endRow: { alignItems: "center" },
});
