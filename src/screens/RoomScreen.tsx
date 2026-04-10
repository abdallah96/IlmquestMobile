import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  AppState,
  AppStateStatus,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { getSocket } from "../lib/socket";
import { RoomSnapshot } from "../lib/roomStore";
import RoomLobby from "../components/RoomLobby";
import QuestionCard from "../components/QuestionCard";
import { colors, radii, spacing } from "../lib/theme";

type Props = NativeStackScreenProps<RootStackParamList, "Room">;

export default function RoomScreen({ route, navigation }: Props) {
  const code = (route.params?.code || "-----").toUpperCase();
  const [username, setUsername] = useState("");
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [myAnswer, setMyAnswer] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);

  const socket = useMemo(() => getSocket(), []);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const usernameRef = useRef(username);
  usernameRef.current = username;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, [fadeAnim]);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem("ilmquest_username");
        if (saved) setUsername(saved);
      } catch {}
    })();
  }, []);

  const joinRoom = useCallback(() => {
    const name = usernameRef.current;
    if (!name) return;
    socket.emit("room:join", { code, name });
    socket.emit("room:snapshot", { code });
  }, [socket, code]);

  // Socket event handling + reconnection
  useEffect(() => {
    if (!username) return;

    const onConnect = () => {
      setConnected(true);
      joinRoom();
    };
    const onDisconnect = () => setConnected(false);

    const onUpdate = (snap: RoomSnapshot) => {
      setSnapshot(snap);
      if (snap.phase === "active" && !snap.reveal && snap.answeredCount === 0) {
        setMyAnswer(null);
      }
    };

    const onError = (reason: string) => {
      if (reason === "room-not-found") {
        socket.emit("room:create", { code, name: username });
      } else if (reason === "room-full") {
        Alert.alert("Salle pleine", "Cette salle a déjà 4 joueurs.");
      } else if (reason === "room-started") {
        Alert.alert("Partie en cours", "Cette partie a déjà commencé.");
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:update", onUpdate);
    socket.on("room:error", onError);

    if (socket.connected) {
      setConnected(true);
    }

    joinRoom();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:update", onUpdate);
      socket.off("room:error", onError);
    };
  }, [username, code, socket, joinRoom]);

  // AppState: rejoin room when app comes back to foreground
  useEffect(() => {
    const handleAppState = (next: AppStateStatus) => {
      if (next === "active" && usernameRef.current) {
        if (!socket.connected) {
          socket.connect();
        } else {
          joinRoom();
        }
      }
    };
    const sub = AppState.addEventListener("change", handleAppState);
    return () => sub.remove();
  }, [socket, joinRoom]);

  // Leave room properly when navigating away
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", () => {
      socket.emit("room:leave", { code });
    });
    return unsubscribe;
  }, [navigation, socket, code]);

  const isHost = useMemo(
    () => snapshot?.hostId === (socket?.id ?? ""),
    [snapshot, socket?.id]
  );

  const myChoice = useMemo(() => {
    if (!snapshot) return null;
    const myId = socket?.id ?? "";
    const chosen = snapshot.reveal?.choices?.find?.((c) => c.playerId === myId)?.chosenIndex;
    return typeof chosen === "number" ? chosen : null;
  }, [snapshot, socket?.id]);

  const startGame = useCallback(() => {
    socket.emit("room:start", { code });
  }, [socket, code]);

  const submitAnswer = useCallback(
    (index: number) => {
      if (myAnswer !== null) return;
      setMyAnswer(index);
      socket.emit("room:answer", { code, optionIndex: index });
    },
    [myAnswer, socket, code]
  );

  const goHome = useCallback(() => {
    navigation.navigate("Home");
  }, [navigation]);

  const phaseLabel =
    snapshot?.phase === "active"
      ? "Partie en cours"
      : snapshot?.phase === "ended"
      ? "Partie terminée"
      : "En attente des joueurs…";

  return (
    <View style={styles.wrapper}>
      <StatusBar style="dark" />
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={goHome} style={styles.backButton} activeOpacity={0.7}>
            <Text style={styles.backText}>← Retour</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Salle {code}</Text>
            <Text style={styles.headerSubtitle}>{phaseLabel}</Text>
          </View>
          <View style={styles.connectionDot}>
            <View style={[styles.dot, connected ? styles.dotConnected : styles.dotDisconnected]} />
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {!snapshot || snapshot.phase === "lobby" ? (
            <RoomLobby
              code={code}
              players={(snapshot?.players ?? []).map((p) => ({
                id: p.id,
                name: p.displayName,
              }))}
              isHost={isHost}
              onStart={startGame}
              selectedLevelIndex={snapshot?.selectedLevelIndex ?? null}
              onSelectLevel={(levelIndex) =>
                socket.emit("room:select-level", { code, levelIndex })
              }
            />
          ) : snapshot.phase === "active" ? (
            <View>
              <View style={styles.progressBar}>
                <Text style={styles.progressText}>
                  Niveau {snapshot.levelIndex + 1} • Question{" "}
                  {snapshot.questionInLevel + 1}/{snapshot.questionsPerLevel}
                </Text>
              </View>
              <QuestionCard
                question={{
                  id: snapshot.activeQuestion?.id ?? "",
                  prompt: snapshot.activeQuestion?.prompt ?? "",
                  options: snapshot.activeQuestion?.options ?? [],
                }}
                onSelect={submitAnswer}
                disabled={!!snapshot.reveal || myAnswer !== null}
                reveal={
                  snapshot.reveal
                    ? { correctIndex: snapshot.reveal.correctIndex, chosenIndex: myChoice }
                    : null
                }
                myAnswer={myAnswer}
              />
              {myAnswer !== null && !snapshot.reveal && (
                <Text style={styles.waitingForOthers}>
                  En attente des autres joueurs ({snapshot.answeredCount}/
                  {snapshot.players.length})…
                </Text>
              )}
              {isHost && snapshot.reveal && (
                <TouchableOpacity
                  onPress={() => socket.emit("room:next-question", { code })}
                  style={styles.nextButton}
                  activeOpacity={0.85}
                >
                  <Text style={styles.nextButtonText}>Question suivante →</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : snapshot.phase === "level-complete" ? (
            <LevelCompleteView
              snapshot={snapshot}
              isHost={isHost}
              onNextLevel={() => socket.emit("room:next-level", { code })}
              onGoHome={goHome}
            />
          ) : (
            <EndedView snapshot={snapshot} onGoHome={goHome} />
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function LevelCompleteView({
  snapshot,
  isHost,
  onNextLevel,
  onGoHome,
}: {
  snapshot: RoomSnapshot;
  isHost: boolean;
  onNextLevel: () => void;
  onGoHome: () => void;
}) {
  return (
    <View style={styles.resultCard}>
      <View style={styles.resultIconCircle}>
        <Text style={styles.resultEmoji}>🎉</Text>
      </View>
      <Text style={styles.resultTitle}>
        Niveau {snapshot.levelIndex + 1} terminé !
      </Text>
      <Text style={styles.resultScores}>
        {snapshot.players.map((p) => `${p.displayName}: ${p.score}`).join(" · ")}
      </Text>

      {isHost && snapshot.levelIndex < snapshot.totalLevels - 1 && (
        <TouchableOpacity style={styles.primaryButton} onPress={onNextLevel} activeOpacity={0.85}>
          <Text style={styles.primaryButtonText}>Démarrer le niveau suivant</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.secondaryButton} onPress={onGoHome} activeOpacity={0.85}>
        <Text style={styles.secondaryButtonText}>🏠 Retour au menu principal</Text>
      </TouchableOpacity>
      {!isHost && snapshot.levelIndex < snapshot.totalLevels - 1 && (
        <Text style={styles.hostWait}>En attente de l'hôte…</Text>
      )}
    </View>
  );
}

function EndedView({
  snapshot,
  onGoHome,
}: {
  snapshot: RoomSnapshot;
  onGoHome: () => void;
}) {
  const sorted = [...(snapshot?.players ?? [])].sort((a, b) => b.score - a.score);

  const medalColors = [
    { bg1: colors.yellow50, bg2: "#fef9c3", border: colors.yellow400, text: colors.yellow800, badge: colors.yellow400, badge2: colors.yellow600 },
    { bg1: colors.gray50, bg2: colors.gray100, border: colors.gray400, text: colors.gray800, badge: colors.gray400, badge2: colors.gray600 },
    { bg1: colors.orange50, bg2: colors.orange100, border: colors.orange400, text: colors.orange800, badge: colors.orange400, badge2: colors.orange600 },
  ];

  const medals = ["🥇", "🥈", "🥉"];
  const titles = ["Champion", "Vice-champion", "Troisième place"];

  return (
    <View style={styles.resultCard}>
      <View style={[styles.resultIconCircle, { backgroundColor: colors.yellow400 }]}>
        <Text style={styles.resultEmoji}>🏆</Text>
      </View>
      <Text style={styles.resultTitle}>Partie terminée !</Text>
      <Text style={styles.resultSubtitle}>Félicitations à tous les participants</Text>

      <View style={styles.podium}>
        {sorted.map((player, index) => {
          const mc = medalColors[index] || {
            bg1: colors.rose50,
            bg2: colors.rose100,
            border: colors.rose300,
            text: colors.rose800,
            badge: colors.rose400,
            badge2: colors.rose600,
          };
          const isWinner = index === 0;

          return (
            <View
              key={player.id}
              style={[
                styles.podiumRow,
                { borderColor: mc.border, backgroundColor: mc.bg1 },
              ]}
            >
              <View style={[styles.podiumBadge, { backgroundColor: mc.badge }]}>
                <Text style={styles.podiumBadgeText}>
                  {index < 3 ? medals[index] : `${index + 1}`}
                </Text>
              </View>
              <View style={styles.podiumInfo}>
                <Text style={[styles.podiumName, { color: mc.text }]} numberOfLines={1}>
                  {player.displayName}
                </Text>
                <Text style={styles.podiumRank}>
                  {index < 3 ? titles[index] : `${index + 1}ème place`}
                </Text>
              </View>
              <View style={styles.podiumScoreContainer}>
                <Text style={[styles.podiumScore, { color: mc.text }]}>{player.score}</Text>
                <Text style={styles.podiumPointsLabel}>points</Text>
              </View>
              {isWinner && (
                <View style={styles.crownBadge}>
                  <Text style={styles.crownEmoji}>👑</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      <TouchableOpacity style={styles.primaryButton} onPress={onGoHome} activeOpacity={0.85}>
        <Text style={styles.primaryButtonText}>🏠 Retour au menu principal</Text>
      </TouchableOpacity>
      <Text style={styles.thankYou}>Merci d'avoir joué à IlmQuest !</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: colors.rose50 },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 54,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  backButton: { paddingVertical: 8 },
  backText: { fontSize: 14, fontWeight: "600", color: colors.rose600 },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "700", color: colors.rose700 },
  headerSubtitle: { fontSize: 12, color: colors.rose700, opacity: 0.7, marginTop: 2 },
  connectionDot: { paddingVertical: 8, paddingHorizontal: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotConnected: { backgroundColor: colors.green400 },
  dotDisconnected: { backgroundColor: colors.red400 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.xl, paddingBottom: 40 },
  progressBar: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.8)",
    borderRadius: radii.md,
    marginBottom: spacing.md,
    alignSelf: "center",
  },
  progressText: { fontSize: 13, fontWeight: "600", color: colors.rose700 },
  waitingForOthers: {
    marginTop: spacing.md,
    textAlign: "center",
    fontSize: 12,
    color: colors.rose700,
    opacity: 0.7,
  },
  nextButton: {
    marginTop: spacing.lg,
    height: 48,
    borderRadius: radii.lg,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.rose600,
    shadowColor: colors.rose700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  nextButtonText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  resultCard: {
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: radii.xl,
    padding: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.rose100,
    alignItems: "center",
    shadowColor: colors.rose700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  resultIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.rose500,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.lg,
    shadowColor: colors.rose600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  resultEmoji: { fontSize: 32 },
  resultTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.rose800,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  resultSubtitle: {
    fontSize: 13,
    color: colors.rose700,
    opacity: 0.8,
    marginBottom: spacing.xl,
  },
  resultScores: {
    fontSize: 14,
    color: colors.rose700,
    opacity: 0.8,
    marginBottom: spacing.xl,
    textAlign: "center",
  },
  primaryButton: {
    width: "100%",
    height: 52,
    borderRadius: radii.xl,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.rose500,
    shadowColor: colors.rose600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: spacing.md,
  },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  secondaryButton: {
    width: "100%",
    height: 52,
    borderRadius: radii.xl,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.gray500,
    marginBottom: spacing.md,
  },
  secondaryButtonText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  hostWait: {
    fontSize: 12,
    color: colors.rose700,
    opacity: 0.7,
    marginTop: spacing.sm,
  },
  podium: { width: "100%", gap: 12, marginBottom: spacing.xl },
  podiumRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.xl,
    borderWidth: 2,
    padding: spacing.lg,
    position: "relative",
  },
  podiumBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  podiumBadgeText: { fontSize: 16, fontWeight: "700", color: colors.white },
  podiumInfo: { flex: 1 },
  podiumName: { fontSize: 15, fontWeight: "700" },
  podiumRank: { fontSize: 11, color: colors.gray600, marginTop: 2 },
  podiumScoreContainer: { alignItems: "flex-end" },
  podiumScore: { fontSize: 24, fontWeight: "800" },
  podiumPointsLabel: { fontSize: 10, color: colors.gray600 },
  crownBadge: {
    position: "absolute",
    top: -10,
    right: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.yellow400,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.yellow600,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  crownEmoji: { fontSize: 14 },
  thankYou: {
    fontSize: 12,
    color: colors.rose700,
    opacity: 0.7,
    marginTop: spacing.sm,
  },
});
