import React, { useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useColors } from "@/hooks/useColors";
import { useSocket, type Message } from "@/context/SocketContext";
import CallOverlay from "@/components/CallOverlay";

function MessageBubble({ message }: { message: Message }) {
  const colors = useColors();
  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View
      style={[
        styles.bubbleContainer,
        message.isOwn ? styles.ownContainer : styles.otherContainer,
      ]}
    >
      {!message.isOwn && (
        <Text style={[styles.senderName, { color: colors.primary }]}>
          {message.fromName}
        </Text>
      )}
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: message.isOwn
              ? colors.primary
              : colors.card,
            borderColor: message.isOwn ? "transparent" : colors.border,
          },
        ]}
      >
        <Text
          style={[
            styles.bubbleText,
            {
              color: message.isOwn ? colors.primaryForeground : colors.foreground,
            },
          ]}
        >
          {message.content}
        </Text>
      </View>
      <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
        {time}
      </Text>
    </View>
  );
}

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { messages, sendMessage, isConnected } = useSocket();
  const [draft, setDraft] = useState("");
  const listRef = useRef<FlatList>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleSend = () => {
    if (!draft.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    sendMessage(draft.trim());
    setDraft("");
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Messages
        </Text>
        <View style={styles.statusBadge}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: isConnected
                  ? colors.online
                  : colors.destructive,
              },
            ]}
          />
          <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
            {isConnected ? "Broadcast" : "Offline"}
          </Text>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.messagesList,
          { paddingBottom: 16 },
        ]}
        scrollEnabled={!!messages.length}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: false })
        }
        renderItem={({ item }) => <MessageBubble message={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather
              name="message-circle"
              size={48}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No messages yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Messages are broadcast to all devices on the network
            </Text>
          </View>
        }
      />

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom:
              Platform.OS === "web"
                ? 34
                : insets.bottom + 8,
          },
        ]}
      >
        <TextInput
          style={[
            styles.textInput,
            {
              backgroundColor: colors.input,
              borderColor: colors.border,
              color: colors.foreground,
            },
          ]}
          placeholder="Message everyone..."
          placeholderTextColor={colors.mutedForeground}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          multiline
          maxLength={500}
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            {
              backgroundColor: draft.trim() ? colors.primary : colors.secondary,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          onPress={handleSend}
          disabled={!draft.trim()}
        >
          <Feather
            name="send"
            size={18}
            color={
              draft.trim() ? colors.primaryForeground : colors.mutedForeground
            }
          />
        </Pressable>
      </View>

      <CallOverlay />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  messagesList: { paddingHorizontal: 16, paddingTop: 8, gap: 4 },
  bubbleContainer: { marginVertical: 3 },
  ownContainer: { alignItems: "flex-end" },
  otherContainer: { alignItems: "flex-start" },
  senderName: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginBottom: 3,
    marginHorizontal: 4,
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21 },
  timeText: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    marginTop: 3,
    marginHorizontal: 4,
  },
  empty: { flex: 1, alignItems: "center", paddingTop: 80, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  textInput: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
