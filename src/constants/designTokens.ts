/**
 * Design Tokens extracted from Figma
 * File: FITNSS - Node ID: 2847:4434 (Home)
 */

export const colors = {
  // Background colors
  background: {
    primary: '#000000',      // Pure black from Figma (r:0, g:0, b:0)
    secondary: '#111214',    // Dark gray for secondary backgrounds
    card: 'transparent',     // Cards are transparent with borders
  },
  
  // Border colors
  border: {
    card: '#ECB2B2',        // Coral/pink border (r:0.927, g:0.698, b:0.698)
    cardRGB: 'rgba(236, 178, 178, 1)',
  },
  
  // Text colors
  text: {
    primary: '#FFFFFF',      // White for main text
    secondary: '#D1D5DB',    // Light gray for secondary text
    tertiary: 'rgba(255, 255, 255, 0.6)', // Faded white for tertiary text
  },
  
  // Accent colors
  accent: {
    primary: '#FA1216',      // Red accent for active states
    secondary: '#FF6079',    // Pink/coral for icons and highlights
    success: '#4CAF50',      // Green for success states
    warning: '#FF9800',      // Orange for warnings
    info: '#2196F3',         // Blue for info states
  },
  
  // Icon colors
  icon: {
    primary: '#FA1216',      // Red for primary icons
    secondary: '#ECB2B2',    // Coral for secondary icons
    inactive: 'rgba(255, 255, 255, 0.5)',
  },
  
  // Bottom nav colors
  bottomNav: {
    background: '#1F1E1E',   // Dark gray for bottom navigation
    backgroundWeb: 'rgba(31, 30, 30, 0.8)',
  },
};

export const typography = {
  // Font families
  fontFamily: {
    primary: 'System',       // System font
    heading: 'System',
  },
  
  // Font sizes
  fontSize: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 36,
  },
  
  // Font weights
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
  },
  
  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
};

export const borderRadius = {
  sm: 6,
  md: 10,
  lg: 18,
  xl: 20,
  '2xl': 24,
  full: 9999,
};

export const dimensions = {
  // Card dimensions
  card: {
    minHeight: 160,
    borderWidth: 1,
    borderRadius: borderRadius['2xl'], // 24px from Figma reference
    padding: spacing.xl,           // 24px internal padding
  },
  
  // Avatar dimensions
  avatar: {
    size: 56,
    borderRadius: 28,
  },
  
  // Notification dot
  notificationDot: {
    size: 12,
  },
  
  // Icons
  icon: {
    small: 20,
    medium: 24,
    large: 32,
    metric: 24,  // Small icons for metric cards
  },
  
  // Bottom navigation
  bottomNav: {
    height: 80,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    centerButtonSize: 60,
  },
  
  // Hero section
  hero: {
    height: 256,
  },
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 10,
  },
};

// Metric card gradients (from Figma)
export const gradients = {
  calories: ['rgba(255, 96, 121, 0.2)', 'rgba(255, 96, 121, 0.05)'] as [string, string],
  steps: ['rgba(255, 215, 0, 0.2)', 'rgba(255, 215, 0, 0.05)'] as [string, string],
  sleep: ['rgba(149, 173, 254, 0.2)', 'rgba(149, 173, 254, 0.05)'] as [string, string],
  heartrate: ['rgba(255, 0, 13, 0.2)', 'rgba(255, 0, 13, 0.05)'] as [string, string],
};
