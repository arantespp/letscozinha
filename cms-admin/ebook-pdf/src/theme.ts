import path from 'node:path';

export const THEME = {
  colors: {
    primary: '#fab200',
    secondary: '#d8110d',
    accent: '#4caf50',
    neutral: '#ffffff',
    muted: 'rgb(243 244 246)',
    textLight: '#636363',
    textDark: '#333333',
  },
  fonts: {
    heading: 'Playfair Display',
    body: 'Lora',
  },
  radius: '4px',
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    '2xl': 48,
    '3xl': 64,
    '4xl': 80,
    '5xl': 96,
  },
  fontSize: {
    sm: 11,
    md: 14,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    '4xl': 40,
    '5xl': 48,
    '6xl': 64,
  },
};

export const BONUS_COLORS = {
  gold: '#FFD700',
  darkGold: '#B8860B',
  bronze: '#CD7F32',
};

/** Pasta das fontes e do logo, copiada para a imagem ao lado do código. */
export const ASSETS_DIR =
  process.env.ASSETS_DIR ?? path.join(import.meta.dirname, 'assets');

export const LOGO = path.join(ASSETS_DIR, 'logo.png');
