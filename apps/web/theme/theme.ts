/** The Google (Material 3) look, light and dark. */
'use client';
import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  // The design stylesheets own `color-scheme`; Material UI reads it to pick light or dark.
  cssVariables: { colorSchemeSelector: 'class', disableCssColorScheme: true },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#0B57D0' },
        background: { default: '#FFFFFF', paper: '#FFFFFF' },
        text: { primary: '#1F1F1F', secondary: '#444746' },
        divider: '#E1E3E1',
      },
    },
    dark: {
      palette: {
        primary: { main: '#A8C7FA' },
        background: { default: '#131314', paper: '#1E1F20' },
        text: { primary: '#E3E3E3', secondary: '#C4C7C5' },
        divider: '#333537',
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'var(--font-sans), Roboto, system-ui, sans-serif',
    fontWeightRegular: 450,
    fontWeightMedium: 550,
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 999, textTransform: 'none' } } },
  },
});
