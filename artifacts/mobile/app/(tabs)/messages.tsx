import React, { useMemo, useRef, useState } from "react";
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

interface Conversation {
  partnerName: string;
  messages: Message[];
  lastMessage: Message;
}

function useConversations(myName: string, messages: Message[]): Conversation[] {
  return useMemo(() => {
    const map = new Map<string, Message[]>();
    for (const msg of messages) {
      if (!msg.isDirect) continue;
      const partner = msg.isOwn ? (msg.toName ?? "Unknown") : msg.fromName;
      if (!map.has(partner)) map.set(partner, []);
      map.get(partner)!.push(msg);
    }
    return [...map.entries()]
      .map(([partnerName, msgs]) => ({
        partnerName,
        messages: msgs,
        lastMessage: msgs[msgs.length - 1]!,
      }))
      .sort((a, b) => b.lastMessage.timestamp - a.lastMessage.timestamp);
  }, [messages, myName]);
}

function formatTime(ts: number) {
  const now = Date.now();
  const diff = now - ts;
  if (diff < 60_000) return "now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" });
}

function ConversationRow({
  conv,
  onPress,
}: {
  conv: Conversation;
  onPress: () => void;
}) {
  const colors = useColors();
  const initials = conv.partnerName
    .split(" ")
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.convRow,
        { backgroundColor: pressed ? colors.secondary : "transparent" },
      ]}
      onPress={onPress}
    >
      <View style={[styles.convAvatar, { backgroundColor: colors.primary + "22" }]}>
        <Text style={[styles.convAvatarText, { color: colors.primary }]}>
          {initials}
        </Text>
      </View>
      <View style={styles.convBody}>
        <View style={styles.convTop}>
          <Text style={[styles.convName, { color: colors.foreground }]}>
            {conv.partnerName}
          </Text>
          <Text style={[styles.convTime, { color: colors.mutedForeground }]}>
            {formatTime(conv.lastMessage.timestamp)}
          </Text>
        </View>
        <Text
          style={[styles.convPreview, { color: colors.mutedForeground }]}
          numberOfLines={1}
        >
          {conv.lastMessage.isOwn ? "You: " : ""}
          {conv.lastMessage.content}
        </Text>
      </View>
      <Feather name="chevron-right" size={16} color={colors.border} />
    </Pressable>
  );
}

function ChatView({
  partnerName,
  onBack,
}: {
  partnerName: string;
  onBack: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { messages, devices, sendDirectMessage } = useSocket();
  const [draft, setDraft] = useState("");
  const listRef = useRef<FlatList>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const chatMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          m.isDirect &&
          (m.fromName === partnerName || m.toName === partnerName),
      ),
    [messages, partnerName],
  );

  const partnerDevice = devices.find((d) => d.name === partnerName);

  const handleSend = () => {
    if (!draft.trim() || !partnerDevice) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    sendDirectMessage(partnerDevice.socketId, partnerDevice.name, draft.trim());
    setDraft("");
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const initials = partnerName
    .split(" ")
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View
        style={[
          styles.chatHeader,
          {
            paddingTop: topPad + 12,
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={onBack} hitSlop={12} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={[styles.chatAvatar, { backgroundColor: colors.primary + "22" }]}>
          <Text style={[styles.chatAvatarText, { color: colors.primary }]}>
            {initials}
          </Text>
        </View>
        <View style={styles.chatHeaderInfo}>
          <Text style={[styles.chatHeaderName, { color: colors.foreground }]}>
            {partnerName}
          </Text>
          <Text style={[styles.chatHeaderStatus, { color: partnerDevice ? colors.online : colors.mutedForeground }]}>
            {partnerDevice ? "Online" : "Offline"}
          </Text>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={chatMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.chatList, { paddingBottom: 12 }]}
        scrollEnabled={!!chatMessages.length}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: false })
        }
        renderItem={({ item }) => {
          const time = new Date(item.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
          return (
            <View
              style={[
                styles.bubbleWrap,
                item.isOwn ? styles.bubbleRight : styles.bubbleLeft,
              ]}
            >
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: item.isOwn ? colors.primary : colors.card,
                    borderColor: item.isOwn ? "transparent" : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    {
                      color: item.isOwn
                        ? colors.primaryForeground
                        : colors.foreground,
                    },
                  ]}
                >
                  {item.content}
                </Text>
              </View>
              <Text style={[styles.bubbleTime, { color: colors.mutedForeground }]}>
                {time}
              </Text>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.chatEmpty}>
            <View style={[styles.chatEmptyIcon, { backgroundColor: colors.secondary }]}>
              <Feather name="message-circle" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.chatEmptyText, { color: colors.mutedForeground }]}>
              Start a conversation with {partnerName}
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
            paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8,
          },
        ]}
      >
        <TextInput
          style={[
            styles.textInput,
            {
              backgroundColor: colors.input,
              borderColor: draft.trim() ? colors.primary + "60" : colors.border,
              color: colors.foreground,
            },
          ]}
          placeholder={
            partnerDevice
              ? `Message ${partnerName}...`
              : `${partnerName} is offline`
          }
          placeholderTextColor={colors.mutedForeground}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          multiline
          maxLength={500}
          editable={!!partnerDevice}
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            {
              backgroundColor:
                draft.trim() && partnerDevice
                  ? colors.primary
                  : colors.secondary,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          onPress={handleSend}
          disabled={!draft.trim() || !partnerDevice}
        >
          <Feather
            name="send"
            size={18}
            color={
              draft.trim() && partnerDevice
                ? colors.primaryForeground
                : colors.mutedForeground
            }
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { messages, deviceName } = useSocket();
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);

  const conversations = useConversations(deviceName, messages);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (selectedPartner) {
    return (
      <>
        <ChatView
          partnerName={selectedPartner}
          onBack={() => setSelectedPartner(null)}
        />
        <CallOverlay />
      </>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Messages
        </Text>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.partnerName}
        contentContainerStyle={[
          styles.convList,
          {
            paddingBottom:
              (Platform.OS === "web" ? 84 : insets.bottom) + 90,
          },
        ]}
        scrollEnabled={!!conversations.length}
        ItemSeparatorComponent={() => (
          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />
        )}
        renderItem={({ item }) => (
          <ConversationRow
            conv={item}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {},
              );
              setSelectedPartner(item.partnerName);
            }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}>
              <Feather
                name="message-circle"
                size={36}
                color={colors.mutedForeground}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No conversations yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Tap the message icon on a device to start a private chat
            </Text>
          </View>
        }
      />

      <CallOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold" },

  convList: { paddingTop: 4 },
  convRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
  },
  convAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  convAvatarText: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  convBody: { flex: 1 },
  convTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  convName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  convTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  convPreview: { fontSize: 14, fontFamily: "Inter_400Regular" },
  separator: { height: 1, marginLeft: 86 },

  empty: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },

  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  chatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  chatAvatarText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  chatHeaderInfo: { flex: 1 },
  chatHeaderName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  chatHeaderStatus: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },

  chatList: { paddingHorizontal: 16, paddingTop: 12, gap: 4 },
  bubbleWrap: { marginVertical: 2 },
  bubbleRight: { alignItems: "flex-end" },
  bubbleLeft: { alignItems: "flex-start" },
  bubble: {
    maxWidth: "78%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21 },
  bubbleTime: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    marginTop: 3,
    marginHorizontal: 4,
  },
  chatEmpty: { alignItems: "center", paddingTop: 60, gap: 12, paddingHorizontal: 40 },
  chatEmptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  chatEmptyText: {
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
