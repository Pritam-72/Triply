import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ style }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      style={{
        padding: '8px 12px',
        border: '1px solid var(--app-border)',
        borderRadius: '999px',
        background: 'var(--app-panel-secondary)',
        color: 'var(--app-text)',
        cursor: 'pointer',
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: '0.04em',
        minWidth: 56,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        ...style,
      }}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      <span aria-hidden="true">{isDark ? '🌙' : '☀️'}</span>
      <span style={{
        width: 14,
        height: 14,
        borderRadius: '50%',
        background: isDark ? '#3b82f6' : '#f59e0b',
        boxShadow: isDark ? '0 0 10px rgba(59,130,246,0.45)' : '0 0 10px rgba(245,158,11,0.45)',
      }} />
    </button>
  );
}