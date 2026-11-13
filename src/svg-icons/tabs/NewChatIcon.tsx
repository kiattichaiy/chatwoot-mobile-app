import React from 'react';
import Svg, { Path } from 'react-native-svg';

// Chat bubble with a plus: start a new conversation (tab bar button).
export const NewChatIcon = ({ stroke = '#FFFFFF' }: { stroke?: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 12V6.5A2.5 2.5 0 0 0 17.5 4h-11A2.5 2.5 0 0 0 4 6.5v8A2.5 2.5 0 0 0 6.5 17H7v3l4-3h1"
      stroke={stroke}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M18 14.5v6M15 17.5h6" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);
