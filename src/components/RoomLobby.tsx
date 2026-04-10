import React from "react";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { colors, radii, spacing } from "../lib/theme";

type Player = { id: string; name: string };

type Props = {
  code: string;
  players: Player[];
  isHost: boolean;
  onStart: () => void;
  selectedLevelIndex: number | null;
  onSelectLevel: (index: number) => void;
};

const { width } = Dimensions.get("window");

export default function RoomLobby({
  code,
  players,
  isHost,
  onStart,
  selectedLevelIndex,
  onSelectLevel,
}: Props) {
  const canStart = isHost && players.length >= 2 && selectedLevelIndex !== null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Salle {code}</Text>
          <Text style={styles.headerSubtitle}>Partagez le code</Text>
        </View>

        <Text style={styles.sectionTitle}>Sélection du niveau</Text>
        <View style={styles.levelGrid}>
          {Array.from({ length: 25 }, (_, i) => (
            <TouchableOpacity
              key={i}
              disabled={!isHost}
              onPress={() => onSelectLevel(i)}
              style={[
                styles.levelButton,
                selectedLevelIndex === i && styles.levelButtonSelected,
                !isHost && styles.levelButtonDisabled,
              ]}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.levelText,
                  selectedLevelIndex === i && styles.levelTextSelected,
                ]}
              >
                {i + 1}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {!isHost && (
          <Text style={styles.waitingText}>En attente du choix de l'hôte…</Text>
        )}

        <Text style={styles.sectionTitle}>Joueurs</Text>
        <View style={styles.playersGrid}>
          {Array.from({ length: 4 }, (_, i) => {
            const player = players[i];
            return (
              <View
                key={i}
                style={[styles.playerSlot, player && styles.playerSlotFilled]}
              >
                <Text style={styles.playerLabel}>Joueur {i + 1}</Text>
                {player ? (
                  <View style={styles.playerNameRow}>
                    <View style={styles.onlineDot} />
                    <Text style={styles.playerName} numberOfLines={1}>
                      {player.name}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.playerEmpty}>En attente…</Text>
                )}
              </View>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.startButton, !canStart && styles.startButtonDisabled]}
          onPress={onStart}
          disabled={!canStart}
          activeOpacity={0.85}
        >
          <Text style={styles.startButtonText}>
            {selectedLevelIndex !== null ? "🎮  Démarrer la partie" : "Sélectionnez un niveau"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const LEVEL_BUTTON_SIZE = (width - 80 - 4 * 8) / 5;

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 32 },
  card: {
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: radii.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.rose100,
    shadowColor: colors.rose700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: colors.rose700 },
  headerSubtitle: { fontSize: 12, color: colors.rose700, opacity: 0.7 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.rose800,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  levelGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  levelButton: {
    width: LEVEL_BUTTON_SIZE,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.rose200,
    backgroundColor: colors.rose50,
    justifyContent: "center",
    alignItems: "center",
  },
  levelButtonSelected: {
    backgroundColor: colors.rose600,
    borderColor: colors.rose600,
    shadowColor: colors.rose600,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  levelButtonDisabled: { opacity: 0.5 },
  levelText: { fontSize: 13, color: colors.rose800, fontWeight: "500" },
  levelTextSelected: { color: colors.white, fontWeight: "700" },
  waitingText: {
    fontSize: 11,
    color: colors.rose700,
    opacity: 0.7,
    marginTop: spacing.xs,
  },
  playersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  playerSlot: {
    width: (width - 80 - 12) / 2,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.gray200,
    padding: spacing.lg,
    alignItems: "center",
    backgroundColor: colors.gray50,
    opacity: 0.6,
  },
  playerSlotFilled: {
    borderColor: colors.rose300,
    backgroundColor: colors.rose50,
    opacity: 1,
    shadowColor: colors.rose400,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  playerLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.rose700,
    opacity: 0.8,
    marginBottom: 4,
  },
  playerNameRow: { flexDirection: "row", alignItems: "center" },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green400,
    marginRight: 6,
  },
  playerName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.rose800,
    maxWidth: 100,
  },
  playerEmpty: { fontSize: 13, color: colors.gray400 },
  startButton: {
    marginTop: spacing.xxl,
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
  },
  startButtonDisabled: {
    backgroundColor: colors.gray400,
    shadowOpacity: 0,
    elevation: 0,
  },
  startButtonText: { color: colors.white, fontSize: 16, fontWeight: "700" },
});
