import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { colors, radii, spacing } from "../lib/theme";

type Props = { visible: boolean; onDismiss: () => void };

const { width } = Dimensions.get("window");

export default function WelcomeOverlay({ visible, onDismiss }: Props) {
  const scale = useRef(new Animated.Value(0.3)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
        Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, scale, opacity]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(scale, { toValue: 0.8, duration: 300, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => onDismiss());
  };

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconEmoji}>🕌</Text>
          </View>

          <Text style={styles.title}>Bienvenue à IlmQuest !</Text>
          <Text style={styles.subtitle}>
            Quiz islamique multijoueur – Testez vos connaissances avec vos amis !
          </Text>

          <View style={styles.features}>
            <Text style={styles.featureText}>🎯  25 niveaux • 5 questions chacun</Text>
            <Text style={styles.featureText}>👥  Jusqu'à 4 joueurs simultanément</Text>
            <Text style={styles.featureText}>🏆  Difficulté croissante</Text>
            <Text style={styles.featureText}>📚  250+ questions de savoir islamique</Text>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleDismiss} activeOpacity={0.85}>
            <Text style={styles.buttonText}>✨ Bismillah, commencer</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(255,245,249,0.95)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: width - 48,
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: radii.xxl,
    borderWidth: 2,
    borderColor: colors.rose200,
    padding: spacing.xxxl,
    alignItems: "center",
    shadowColor: colors.rose700,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xl,
    backgroundColor: colors.rose500,
    shadowColor: colors.rose600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  iconEmoji: { fontSize: 36 },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.rose700,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: colors.rose700,
    opacity: 0.8,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  features: { marginBottom: spacing.xxl, alignSelf: "stretch" },
  featureText: {
    fontSize: 13,
    color: colors.rose700,
    textAlign: "center",
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  button: {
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
  },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: "700" },
});
