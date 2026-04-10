import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import WelcomeOverlay from "../components/WelcomeOverlay";
import { colors, radii, spacing } from "../lib/theme";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

const { width } = Dimensions.get("window");

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function HomeScreen({ navigation }: Props) {
  const [username, setUsername] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [showWelcome, setShowWelcome] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    (async () => {
      try {
        const [saved, dismissed] = await Promise.all([
          AsyncStorage.getItem("ilmquest_username"),
          AsyncStorage.getItem("ilmquest_welcome_dismissed"),
        ]);
        if (saved) setUsername(saved);
        if (dismissed !== "1") setShowWelcome(true);
      } catch {}
    })();

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim, scaleAnim]);

  const persistUsername = useCallback(async (name: string) => {
    setUsername(name);
    if (name.trim().length > 0) {
      try { await AsyncStorage.setItem("ilmquest_username", name.trim()); } catch {}
    }
  }, []);

  const handleCreate = useCallback(() => {
    const code = generateCode();
    navigation.navigate("Room", { code });
  }, [navigation]);

  const handleJoin = useCallback(() => {
    const code = joinCode.trim().toUpperCase();
    if (code.length === 5) {
      navigation.navigate("Room", { code });
    }
  }, [joinCode, navigation]);

  const isCreateDisabled = username.trim().length === 0;
  const isJoinDisabled = username.trim().length === 0 || joinCode.trim().length !== 5;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        style={styles.wrapper}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <StatusBar style="dark" />
        <View style={styles.container}>
          <Animated.View
            style={[
              styles.brandSection,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <Animated.View style={[styles.iconCircle, { transform: [{ scale: scaleAnim }] }]}>
              <Text style={styles.iconEmoji}>🕌</Text>
            </Animated.View>
            <Text style={styles.title}>IlmQuest</Text>
            <Text style={styles.subtitle}>
              Quiz islamique multijoueur
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.card,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <Text style={styles.label}>Votre prénom</Text>
            <TextInput
              value={username}
              onChangeText={persistUsername}
              placeholder="Ex: Abdallah, Fatima"
              placeholderTextColor={colors.rose300}
              style={styles.input}
              autoCapitalize="words"
              autoCorrect={false}
            />

            <TouchableOpacity
              style={[styles.createButton, isCreateDisabled && styles.buttonDisabled]}
              onPress={handleCreate}
              disabled={isCreateDisabled}
              activeOpacity={0.85}
            >
              <Text style={styles.createButtonText}>🎮  Créer une salle</Text>
            </TouchableOpacity>

            <View style={styles.joinRow}>
              <TextInput
                value={joinCode}
                onChangeText={(t) => setJoinCode(t.toUpperCase())}
                placeholder="CODE"
                placeholderTextColor={colors.rose300}
                maxLength={5}
                style={styles.codeInput}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={[styles.joinButton, isJoinDisabled && styles.buttonDisabled]}
                onPress={handleJoin}
                disabled={isJoinDisabled}
                activeOpacity={0.85}
              >
                <Text style={styles.joinButtonText}>🚪 Rejoindre</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          <Text style={styles.footer}>Entrez votre prénom pour continuer</Text>
        </View>

        <WelcomeOverlay
          visible={showWelcome}
          onDismiss={async () => {
            setShowWelcome(false);
            try { await AsyncStorage.setItem("ilmquest_welcome_dismissed", "1"); } catch {}
          }}
        />
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: colors.rose50 },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: 60,
    alignItems: "center",
    maxWidth: 420,
    alignSelf: "center",
    width: "100%",
  },
  brandSection: { alignItems: "center", marginBottom: spacing.xxxl },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.rose500,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.lg,
    shadowColor: colors.rose600,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  iconEmoji: { fontSize: 36 },
  title: {
    fontSize: 36,
    fontWeight: "800",
    color: colors.rose700,
    marginBottom: spacing.xs,
  },
  subtitle: { fontSize: 14, color: colors.rose700, opacity: 0.8 },
  card: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: radii.xl,
    padding: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.rose100,
    shadowColor: colors.rose700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.rose800,
    marginBottom: spacing.sm,
  },
  input: {
    height: 50,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.rose200,
    backgroundColor: colors.rose50,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.rose800,
    marginBottom: spacing.xl,
  },
  createButton: {
    height: 50,
    borderRadius: radii.lg,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.rose500,
    marginBottom: spacing.lg,
    shadowColor: colors.rose600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  createButtonText: { color: colors.white, fontSize: 16, fontWeight: "700" },
  buttonDisabled: {
    backgroundColor: colors.gray400,
    shadowOpacity: 0,
    elevation: 0,
  },
  joinRow: { flexDirection: "row", gap: 12 },
  codeInput: {
    flex: 1,
    height: 50,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.rose200,
    backgroundColor: colors.rose50,
    paddingHorizontal: spacing.lg,
    fontSize: 18,
    fontWeight: "700",
    color: colors.rose800,
    textAlign: "center",
    letterSpacing: 4,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  joinButton: {
    height: 50,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.lg,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.rose600,
    shadowColor: colors.rose700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  joinButtonText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  footer: {
    marginTop: spacing.xxl,
    fontSize: 12,
    color: colors.rose700,
    opacity: 0.7,
    textAlign: "center",
  },
});
