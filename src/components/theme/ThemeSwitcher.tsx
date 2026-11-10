import { Check, Moon, Palette, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { darkThemes, lightThemes, themes } from '../../themes/themes';

export function ThemeSwitcher() {
  const { themeName, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setIsOpen(false); triggerRef.current?.focus(); } };
    const another = (event: Event) => { if ((event as CustomEvent).detail !== 'theme-palette') setIsOpen(false); };
    if (isOpen) {
      document.addEventListener('keydown', escape);
      document.addEventListener('mousedown', handleClick);
      document.addEventListener('typinghorse-select-open', another);
      return () => { document.removeEventListener('mousedown', handleClick); document.removeEventListener('keydown', escape); document.removeEventListener('typinghorse-select-open', another); };
    }
  }, [isOpen]);

  const currentTheme = themes[themeName];

  return (
    <div className="theme-switcher-root" ref={dropdownRef} data-dropdown-open={isOpen}>
      {/* ─── Trigger Button (Matches Settings Panel) ─── */}
      <button
        ref={triggerRef}
        onClick={() => { if (!isOpen) document.dispatchEvent(new CustomEvent('typinghorse-select-open', {detail:'theme-palette'})); setIsOpen(!isOpen); }}
        className="theme-trigger"
        title="Theme Palette"
        aria-label="Choose theme"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <Palette size={17} />
        <span>
          {currentTheme?.label ?? 'Theme'}
        </span>
      </button>

      {/* ─── Popover Palette ─── */}
      {isOpen && (
        <div
          className="theme-popover"
          role="dialog"
          aria-label="Choose a theme"
        >
          <div className="theme-popover-header">
             <h3>Choose theme</h3>
             <span>{darkThemes.length + lightThemes.length} themes</span>
          </div>
          
          {/* Scrollable Grid Area */}
          <div className="theme-popover-content">
            
            {/* Dark Themes */}
            <div className="theme-group">
              <div className="theme-group-heading">
                <Moon size={14} />
                <h4>Dark themes</h4>
                <span />
              </div>
              <div className="theme-options-grid">
                {darkThemes.map((key) => (
                  <ThemeOption
                    key={key}
                    theme={themes[key]!}
                    isActive={key === themeName}
                    onClick={() => { setTheme(key); setIsOpen(false); }}
                  />
                ))}
              </div>
            </div>

            {/* Light Themes */}
            <div className="theme-group">
              <div className="theme-group-heading">
                <Sun size={14} />
                <h4>Light themes</h4>
                <span />
              </div>
              <div className="theme-options-grid">
                {lightThemes.map((key) => (
                  <ThemeOption
                    key={key}
                    theme={themes[key]!}
                    isActive={key === themeName}
                    onClick={() => { setTheme(key); setIsOpen(false); }}
                  />
                ))}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

// ─── Theme Option Component ──────────────────────────────────────────────

function ThemeOption({
  theme,
  isActive,
  onClick,
}: {
  theme: { label: string; accent: string; background: string; surface: string; textPrimary: string };
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={isActive}
      className="theme-option"
    >
      {/* Geometric Color Swatch */}
      <div className="theme-swatch" aria-hidden="true" style={{ borderColor: 'var(--th-divider)' }}>
        <div style={{ backgroundColor: theme.background }} />
        <div>
          <span style={{ backgroundColor: theme.surface }} />
          <span style={{ backgroundColor: theme.accent }} />
        </div>
      </div>

      {/* Label */}
      <span className="theme-option-label">{theme.label}</span>
      {isActive && <Check size={15} className="theme-option-check" aria-label="Selected" />}
    </button>
  );
}
