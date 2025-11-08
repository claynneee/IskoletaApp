import React from 'react';
import { StyleSheet, View, Image, ViewStyle, Pressable, Text, DimensionValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type GradientButtonProps = {
  text: string;
  onPress?: () => void;
  colors?: [string, string];
  width?: DimensionValue;
  height?: DimensionValue;
  rightIconSrc?: any;
  style?: ViewStyle;
  textColor?: string;
};

export const GradientButton: React.FC<GradientButtonProps> = ({
  text,
  onPress,
  colors = ['#FF000D', '#990008'],
  width = 207,
  height = 64,
  rightIconSrc,
  style,
  textColor = '#FFFFFF',
}) => {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={text}>
      <LinearGradient
        colors={colors}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.gradient, { width, height }, style]}
      >
        <View style={styles.content}>
          <Text style={[styles.text, { color: textColor }]}>
            {text}
          </Text>
          {rightIconSrc ? (
            <Image source={rightIconSrc} style={styles.icon} resizeMode="contain" />
          ) : null}
        </View>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  gradient: {
    borderRadius: 21,
    justifyContent: 'center',
  },
  icon: {
    height: 24,
    marginLeft: 8,
    width: 24,
  },
  text: {
    fontSize: 18,
    fontWeight: '600',
  },
});
