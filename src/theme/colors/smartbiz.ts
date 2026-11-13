// SmartBiz palette: the same colours as the SmartBiz web dashboard
// (smartbiz repo, app/javascript/dashboard/assets/scss/_smartbiz-theme.scss).
// Mobile shade keys 50…950 are Radix steps 2…12, the web uses the same steps:
//   50=2 100=3 200=4 300=5 400=6 500=7 600=8 700=9 800=10 900=11 950=12
// so `blue-700` is the web primary (#465FFF), `gray-950` the heading ink
// (#1D2939) and `gray-900` the body ink (#667085). See SMARTBIZ.md.

// Cool grey neutrals (web slate scale).
const neutralLight = {
  50: '#F9FAFB',
  100: '#F2F4F7',
  200: '#EAECF0',
  300: '#E4E7EC',
  400: '#D0D5DD',
  500: '#BEC4CE',
  600: '#98A2B3',
  700: '#8690A3',
  800: '#757E90',
  900: '#667085',
  950: '#1D2939',
};

// Indigo-blue primary (web blue scale).
const primaryLight = {
  50: '#F2F7FF',
  100: '#ECF3FF',
  200: '#DDE9FF',
  300: '#C2D6FF',
  400: '#9CB9FF',
  500: '#7592FF',
  600: '#5F78FF',
  700: '#465FFF',
  800: '#3641F5',
  900: '#2A31D8',
  950: '#262E89',
};

// Dark mode: deep navy surfaces (web canvas #0C111D, cards #161D2C,
// borders #1F293A / #344054).
const neutralDark = {
  50: '#0C111D',
  100: '#161D2C',
  200: '#1B2333',
  300: '#1F293A',
  400: '#283246',
  500: '#344054',
  600: '#475467',
  700: '#667085',
  800: '#8A94A6',
  900: '#A1A9B8',
  950: '#F2F4F7',
};

const primaryDark = {
  50: '#101734',
  100: '#16204A',
  200: '#1B2860',
  300: '#213178',
  400: '#283C92',
  500: '#344CB4',
  600: '#3E58D7',
  700: '#465FFF',
  800: '#6278FF',
  900: '#9CB9FF',
  950: '#DDE9FF',
};

export const SMARTBIZ_COLORS = {
  primary: primaryLight[700],
  canvas: neutralLight[50],
  canvasDark: neutralDark[50],
  card: '#FFFFFF',
  cardDark: neutralDark[100],
  border: neutralLight[300],
  borderDark: neutralDark[300],
};

export const smartbizLight = {
  gray: neutralLight,
  slate: neutralLight,
  blue: primaryLight,
};

export const smartbizDark = {
  grayDark: neutralDark,
  slateDark: neutralDark,
  blueDark: primaryDark,
};
