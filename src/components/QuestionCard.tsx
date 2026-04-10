import React, { useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { colors, radii, spacing } from "../lib/theme";

export type Question = {
  id: string;
  prompt: string;
  options: string[];
};

type Props = {
  question: Question;
  onSelect: (index: number) => void;
  disabled?: boolean;
  reveal?: { correctIndex: number; chosenIndex?: number | null } | null;
  myAnswer?: number | null;
};

export default function QuestionCard({
  question,
  onSelect,
  disabled,
  reveal = null,
  myAnswer = null,
}: Props) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [question.id, fadeAnim]);

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
      <Text style={styles.prompt}>{question.prompt}</Text>

      <View style={styles.options}>
        {question.options.map((opt, idx) => {
          const isCorrect = reveal ? idx === reveal.correctIndex : false;
          const isMine =
            reveal && reveal.chosenIndex != null
              ? idx === reveal.chosenIndex
              : false;
          const isMyAnswer = myAnswer === idx;
          const isWrongChoice = reveal && isMine && !isCorrect;

          let optionStyle = styles.option;
          let textStyle = styles.optionText;

          if (reveal) {
            if (isCorrect) {
              optionStyle = { ...styles.option, ...styles.optionCorrect };
              textStyle = { ...styles.optionText, ...styles.optionTextCorrect };
            } else if (isWrongChoice) {
              optionStyle = { ...styles.option, ...styles.optionWrong };
              textStyle = { ...styles.optionText, ...styles.optionTextWrong };
            } else {
              optionStyle = { ...styles.option, ...styles.optionDimmed };
              textStyle = { ...styles.optionText, ...styles.optionTextDimmed };
            }
          } else if (isMyAnswer) {
            optionStyle = { ...styles.option, ...styles.optionSelected };
            textStyle = { ...styles.optionText, ...styles.optionTextSelected };
          }

          return (
            <TouchableOpacity
              key={idx}
              disabled={disabled}
              onPress={() => onSelect(idx)}
              style={optionStyle}
              activeOpacity={0.7}
            >
              <Text style={textStyle}>{opt}</Text>
              {reveal && isCorrect && (
                <Text style={styles.checkMark}>✓</Text>
              )}
              {reveal && isWrongChoice && (
                <Text style={styles.crossMark}>✗</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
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
  prompt: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.rose800,
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  options: { gap: 12 },
  option: {
    minHeight: 54,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.rose200,
    backgroundColor: colors.rose50,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.rose900,
    textAlign: "center",
    flex: 1,
  },
  optionSelected: {
    borderColor: colors.rose400,
    backgroundColor: colors.rose200,
    shadowColor: colors.rose400,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  optionTextSelected: { color: colors.rose800 },
  optionCorrect: {
    borderColor: colors.green400,
    backgroundColor: colors.green50,
    shadowColor: colors.green400,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  optionTextCorrect: { color: colors.green800 },
  optionWrong: {
    borderColor: colors.red400,
    backgroundColor: colors.red50,
    shadowColor: colors.red400,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  optionTextWrong: { color: colors.red800 },
  optionDimmed: {
    borderColor: colors.gray300,
    backgroundColor: colors.gray50,
    opacity: 0.6,
  },
  optionTextDimmed: { color: colors.gray600 },
  checkMark: {
    fontSize: 20,
    color: colors.green600,
    fontWeight: "800",
    marginLeft: 8,
  },
  crossMark: {
    fontSize: 20,
    color: colors.red600,
    fontWeight: "800",
    marginLeft: 8,
  },
});
