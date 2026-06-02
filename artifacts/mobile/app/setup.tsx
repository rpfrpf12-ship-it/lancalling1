import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSocket } from "@/context/SocketContext";
import { useColors } from "@/hooks/useColors";

export default function SetupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { saveDeviceName } = useSocket();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleContinue = async () => {
    if (!name.trim() || loading) return;
    setLoading(true);
    await saveDeviceName(name.trim());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View
        style={[
          styles.content,
          { paddingTop: topPad + 40, paddingBottom: insets.bottom + 32 },
        ]}
      >
        <View style={styles.hero}>
          <View
            style={[
              styles.iconRing,
              { borderColor: colors.primary + "40", backgroundColor: colors.primary + "12" },
            ]}
          >
            <Feather name="radio" size={48} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>
            LAN Calling
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Call and message devices on your local network — no internet
            required
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            DEVICE NAME
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.input,
                borderColor: name.trim() ? colors.primary + "60" : colors.border,
                color: colors.foreground,
              },
            ]}
            placeholder="e.g. MacBook Pro, iPhone 15..."
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={setName}
            autoFocus
            autoCapitalize="words"
            onSubmitEditing={handleContinue}
            returnKeyType="done"
          />
          <Text style={[styles.hint, { color: colors.mutedForeground }]}>
            Other devices will see this name when you appear online
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              {
                backgroundColor: name.trim()
                  ? colors.primary
                  : colors.secondary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            onPress={handleContinue}
            disabled={!name.trim() || loading}
          >
            <Text
              style={[
                styles.continueBtnText,
                {
                  color: name.trim()
                    ? colors.primaryForeground
                    : colors.mutedForeground,
                },
              ]}
            >
              {loading ? "Setting up..." : "Get Started"}
            </Text>
            {!loading && (
              <Feather
                name="arrow-right"
                size={18}
                color={name.trim() ? colors.primaryForeground : colors.mutedForeground}
              />
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  hero: { alignItems: "center", gap: 16 },
  iconRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: { fontSize: 34, fontFamily: "Inter_700Bold", textAlign: "center" },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  form: { gap: 10 },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  input: {
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 18,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  hint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginBottom: 8,
  },
  continueBtn: {
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  continueBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
