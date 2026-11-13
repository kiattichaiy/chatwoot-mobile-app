import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback } from 'react';
import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { ThemeTailwind } from '@/theme/useTailwind';
import { useHaptic, useScaleAnimation } from '@/utils';

type ButtonProps = {
  isDestructive?: boolean;
  text: string;
  handlePress?: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
};

const getButtonStyles = (tailwind: ThemeTailwind, isPrimary: boolean, pressed: boolean) => {
  // SmartBiz web buttons: solid primary that darkens when pressed; white
  // secondary with a grey border and a light grey press.
  const baseStyles = 'py-[11px] flex items-center justify-center rounded-[10px]';
  const variantStyles = isPrimary
    ? pressed
      ? 'bg-blue-800'
      : 'bg-blue-700'
    : pressed
      ? 'bg-gray-100 border border-gray-400'
      : 'bg-white border border-gray-400';
  return tailwind.style(baseStyles, variantStyles);
};

const getTextStyles = (tailwind: ThemeTailwind, isPrimary: boolean, isDestructive: boolean) => {
  const baseStyles = 'text-base font-inter-medium-24 tracking-[0.16px] leading-[22px]';
  const colorStyles = isPrimary
    ? isDestructive
      ? 'text-tomato-800'
      : 'text-white'
    : isDestructive
      ? 'text-ruby-800'
      : 'text-gray-950';

  return tailwind.style(baseStyles, colorStyles);
};

export const Button = ({
  text,
  isDestructive = false,
  handlePress,
  variant = 'primary',
  disabled = false,
}: ButtonProps) => {
  const tailwind = useTailwind();
  const { handlers, animatedStyle } = useScaleAnimation();
  const haptic = useHaptic(isDestructive ? 'medium' : 'selection');

  const handleButtonPress = useCallback(() => {
    if (!disabled) {
      haptic?.();
      handlePress?.();
    }
  }, [disabled, handlePress, haptic]);

  const isPrimary = variant === 'primary';

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handleButtonPress}
        disabled={disabled}
        accessible
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          getButtonStyles(tailwind, isPrimary, pressed),
          // Faded while it cannot be used (like disabled buttons on the web).
          disabled ? { opacity: 0.45 } : null,
        ]}
        {...handlers}>
        <Animated.Text style={getTextStyles(tailwind, isPrimary, isDestructive)}>
          {text}
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
};
