import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useSocket } from "@/context/SocketContext";

export default function CallOverlay() {
  const colors = useColors();
  const { callState, answerCall, rejectCall } = useSocket();
  const slideAnim = useRef(new Animated.Value(120)).current;
  const [rendered, setRendered] = useState(false);

  const incoming = callState.status === "incoming";

  useEffect(() => {
    if (incoming) {
      setRendered(true);
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 12,
      }).start();
    } else {
      Animated.spring(slideAnim, {
        toValue: 120,
        useNativeDriver: true,
        tension: 80,
        friction: 12,
      }).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [incoming, slideAnim]);

  if (!rendered) return null;

  const handleAnswer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    answerCall();
    router.push("/call");
  };

  const handleReject = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
      () => {},
    );
    rejectCall();
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.primary + "60",
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.left}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.primary + "20" },
          ]}
        >
          <Feather name="phone-incoming" size={20} color={colors.primary} />
        </View>
        <View>
          <Text style={[styles.callerName, { color: colors.foreground }]}>
            {callState.remoteDevice?.name ?? "Unknown"}
          </Text>
          <Text style={[styles.callLabel, { color: colors.mutedForeground }]}>
            Incoming call
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: colors.destructive }]}
          onPress={handleReject}
        >
          <Feather name="phone-off" size={18} color="#fff" />
        </Pressable>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: colors.callGreen }]}
          onPress={handleAnswer}
        >
          <Feather name="phone" size={18} color="#fff" />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 100,
    left: 16,
    right: 16,
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  left: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  callerName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  callLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  actions: { flexDirection: "row", gap: 10 },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
