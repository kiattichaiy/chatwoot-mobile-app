import React from 'react';
import { Image, Text, View } from 'react-native';
import { useTailwind } from '@/theme/useTailwind';

// SmartBiz brand block of the sign-in screens: the logo tile and the word mark,
// centred (SMARTBIZ.md). Logo colour #0870F8 is the brand logo colour.
export const BrandHeader = () => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('items-center gap-3')}>
      <Image
        // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
        source={require('@/assets/images/logo.png')}
        style={tailwind.style('w-[72px] h-[72px]')}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text
        accessibilityRole="header"
        style={tailwind.style('text-[28px] leading-[34px] font-inter-semibold-20 text-gray-950')}>
        Smart<Text style={tailwind.style('text-[#0870F8]')}>Biz</Text>
      </Text>
    </View>
  );
};
