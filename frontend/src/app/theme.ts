/**
 * Central MUI theme aligned with the locally installed DSFR typography and color
 * tokens.
 */
import { createTheme } from '@mui/material/styles';

// DSFR light-theme values. Keep MUI's accessible interaction primitives for
// business widgets, and share the official visual vocabulary across all profiles.
const focus = { outline: '2px solid #0a76f6', outlineOffset: '2px' };
export const theme = createTheme({
  palette: {
    primary: {
      main: '#000091',
      dark: '#1212ff',
      light: '#ececfe',
      contrastText: '#ffffff',
    },
    secondary: { main: '#6a6af4', light: '#e3e3fd', contrastText: '#ffffff' },
    error: { main: '#ce0500', light: '#ffe9e9' },
    warning: { main: '#b34000', light: '#fff4f3' },
    success: { main: '#18753c', light: '#b8fec9' },
    info: { main: '#0063cb', light: '#e8edff' },
    background: { default: '#ffffff', paper: '#ffffff' },
    text: { primary: '#161616', secondary: '#666666', disabled: '#929292' },
    divider: '#dddddd',
    action: {
      hover: '#f6f6f6',
      selected: '#ececfe',
      disabledBackground: '#e5e5e5',
      disabled: '#929292',
    },
  },
  shape: { borderRadius: 0 },
  typography: {
    fontFamily: 'Marianne, Arial, sans-serif',
    h1: { fontSize: '2.5rem', lineHeight: 1.2, fontWeight: 700 },
    h2: { fontSize: '2rem', lineHeight: 1.25, fontWeight: 700 },
    h3: { fontSize: '1.75rem', lineHeight: 1.3, fontWeight: 700 },
    h4: { fontSize: '1.5rem', lineHeight: 1.35, fontWeight: 700 },
    h5: { fontSize: '1.375rem', lineHeight: 1.4, fontWeight: 700 },
    h6: { fontSize: '1.25rem', lineHeight: 1.4, fontWeight: 700 },
    subtitle1: { fontSize: '1rem', lineHeight: 1.5, fontWeight: 700 },
    subtitle2: { fontSize: '.875rem', lineHeight: 1.5, fontWeight: 700 },
    body1: { fontSize: '1rem', lineHeight: 1.5 },
    body2: { fontSize: '.875rem', lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 500, lineHeight: 1.5 },
    overline: { fontSize: '.75rem', letterSpacing: '.03em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { margin: 0 },
        ':focus-visible': focus,
        // Keep the DSFR logo font isolated from MUI's typography reset.
        'button, input, select, textarea': { fontFamily: 'inherit' },
      },
    },
    MuiContainer: {
      styleOverrides: {
        root: {
          '@media (min-width: 1200px)': { paddingLeft: 32, paddingRight: 32 },
        },
      },
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: { root: { '&.Mui-focusVisible': focus } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 0,
          minHeight: 40,
          padding: '8px 16px',
          fontSize: '1rem',
        },
        sizeSmall: { minHeight: 32, padding: '4px 12px', fontSize: '.875rem' },
        containedPrimary: {
          '&:hover': { backgroundColor: '#1212ff' },
          '&:active': { backgroundColor: '#2323ff' },
        },
        outlined: {
          borderWidth: 1,
          '&:hover': { borderWidth: 1, backgroundColor: '#f6f6f6' },
        },
        outlinedPrimary: { borderColor: '#000091' },
        text: { '&:hover': { backgroundColor: '#f6f6f6' } },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 0 } } },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: '#dddddd' },
      },
    },
    MuiCard: { styleOverrides: { root: { border: '1px solid #dddddd' } } },
    MuiTextField: { defaultProps: { variant: 'outlined' } },
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        root: {
          position: 'relative',
          transform: 'none',
          maxWidth: '100%',
          whiteSpace: 'normal',
          overflow: 'visible',
          marginBottom: 8,
          color: '#161616',
          fontSize: '1rem',
          lineHeight: 1.5,
          '&.Mui-focused': { color: '#161616' },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#eeeeee',
          borderRadius: '4px 4px 0 0',
          borderBottom: '2px solid #3a3a3a',
          '&:hover': { backgroundColor: '#e5e5e5' },
          '&.Mui-focused': focus,
          '&.Mui-error': { borderBottomColor: '#ce0500' },
          '&.Mui-disabled': { borderBottomColor: '#929292' },
        },
        notchedOutline: { border: 0 },
        input: {
          padding: '12px 16px',
          '&.MuiInputBase-inputSizeSmall': { padding: '8px 12px' },
        },
        multiline: { padding: '12px 16px', '& textarea': { padding: 0 } },
      },
    },
    MuiSelect: { styleOverrides: { select: { minHeight: '1.5em' } } },
    MuiFormHelperText: {
      styleOverrides: { root: { margin: '8px 0 0', fontSize: '.75rem' } },
    },
    MuiCheckbox: {
      styleOverrides: { root: { color: '#161616', borderRadius: 0 } },
    },
    MuiRadio: { styleOverrides: { root: { color: '#161616' } } },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 40,
          '&.Mui-selected': { backgroundColor: '#ececfe', color: '#000091' },
          '&.Mui-focusVisible': focus,
        },
      },
    },
    MuiPopover: { defaultProps: { elevation: 6 } },
    MuiAutocomplete: {
      styleOverrides: { paper: { boxShadow: '0 4px 12px #00000029' } },
    },
    MuiTableContainer: { styleOverrides: { root: { maxWidth: '100%' } } },
    MuiTableCell: {
      styleOverrides: {
        root: {
          padding: '12px 16px',
          fontSize: '.875rem',
          lineHeight: 1.5,
          borderColor: '#dddddd',
        },
        head: {
          fontWeight: 700,
          color: '#161616',
          backgroundColor: '#eeeeee',
          borderBottom: '2px solid #3a3a3a',
        },
        sizeSmall: { padding: '8px 12px' },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:nth-of-type(even)': { backgroundColor: '#f6f6f6' },
          '&.Mui-selected': { backgroundColor: '#ececfe' },
          '&.MuiTableRow-hover:hover': { backgroundColor: '#e3e3fd' },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        toolbar: { flexWrap: 'wrap' },
        selectLabel: { marginBottom: 0 },
        displayedRows: { marginBottom: 0 },
      },
    },
    MuiTabs: {
      defaultProps: { variant: 'scrollable', scrollButtons: 'auto' },
      styleOverrides: {
        root: { borderBottom: '1px solid #dddddd', minHeight: 48 },
        indicator: { top: 0, height: 3 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontSize: '1rem',
          fontWeight: 500,
          minHeight: 48,
          padding: '12px 16px',
          backgroundColor: '#e3e3fd',
          color: '#161616',
          marginRight: 4,
          '&.Mui-selected': { backgroundColor: '#ffffff', color: '#000091' },
          '&:hover': { backgroundColor: '#ececfe' },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          height: 'auto',
          minHeight: 24,
          fontSize: '.75rem',
          fontWeight: 500,
        },
        label: { padding: '2px 8px', whiteSpace: 'normal' },
        colorPrimary: { color: '#000091', backgroundColor: '#ececfe' },
        colorSuccess: { color: '#18753c', backgroundColor: '#b8fec9' },
        colorError: { color: '#ce0500', backgroundColor: '#ffe9e9' },
        colorWarning: { color: '#b34000', backgroundColor: '#fff4f3' },
        colorInfo: { color: '#0063cb', backgroundColor: '#e8edff' },
      },
    },
    MuiAlert: {
      defaultProps: { variant: 'standard' },
      styleOverrides: {
        root: {
          borderRadius: 0,
          border: '1px solid',
          borderLeftWidth: 4,
          padding: '12px 16px',
          alignItems: 'flex-start',
        },
        standardInfo: {
          backgroundColor: '#f4f6ff',
          color: '#161616',
          borderColor: '#0063cb',
        },
        standardSuccess: {
          backgroundColor: '#f0fff4',
          color: '#161616',
          borderColor: '#18753c',
        },
        standardWarning: {
          backgroundColor: '#fff4f3',
          color: '#161616',
          borderColor: '#b34000',
        },
        standardError: {
          backgroundColor: '#fff4f4',
          color: '#161616',
          borderColor: '#ce0500',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 0, margin: 16, maxWidth: 'calc(100% - 32px)' },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { padding: 24, fontWeight: 700 } },
    },
    MuiDialogContent: { styleOverrides: { root: { padding: 24 } } },
    MuiDialogActions: {
      styleOverrides: { root: { padding: 24, gap: 8, flexWrap: 'wrap' } },
    },
    MuiDrawer: { styleOverrides: { paper: { maxWidth: '100vw' } } },
    MuiAccordion: {
      defaultProps: { disableGutters: true },
      styleOverrides: { root: { borderBottom: '1px solid #dddddd' } },
    },
    MuiAccordionSummary: {
      styleOverrides: { root: { color: '#000091', fontWeight: 700 } },
    },
    MuiLinearProgress: { styleOverrides: { root: { height: 8 } } },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: '#161616',
          borderRadius: 0,
          fontSize: '.75rem',
        },
      },
    },
  },
});
