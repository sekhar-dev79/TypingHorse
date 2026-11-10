import {
  ArrowLeft,
  Ban,
  Eye,
  EyeOff,
  LineChart,
  MousePointer2,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  Type,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import type {
  CaretSmoothness,
  CaretStyle,
  ConfidenceMode,
  Difficulty,
  StopOnError,
} from "../../core/settingsStore";
import { useSettings } from "../../core/settingsStore";

const DIFFICULTY_OPTIONS: Array<{ value: Difficulty; label: string }> = [
  { value: "normal", label: "Normal" },
  { value: "expert", label: "Expert" },
  { value: "master", label: "Master" },
];

const STOP_ON_ERROR_OPTIONS: Array<{ value: StopOnError; label: string }> = [
  { value: "off", label: "Off" },
  { value: "letter", label: "Letter" },
  { value: "word", label: "Word" },
];

const CONFIDENCE_OPTIONS: Array<{ value: ConfidenceMode; label: string }> = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
  { value: "max", label: "Max" },
];

const CARET_OPTIONS: Array<{ value: CaretStyle; label: string }> = [
  { value: "line", label: "Line" },
  { value: "block", label: "Block" },
  { value: "underline", label: "Under" },
  { value: "outline", label: "Outline" },
];

const SMOOTHNESS_OPTIONS: Array<{ value: CaretSmoothness; label: string }> = [
  { value: "off", label: "Off" },
  { value: "normal", label: "Normal" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const FONT_SIZES = [1, 1.5, 2, 2.5, 3];

// const TYPO_OPTIONS: Array<{ value: IndicateTypos; label: string }> = [
//   { value: "off", label: "Off" },
//   { value: "below", label: "Below" },
//   { value: "replace", label: "Replace" },
// ];

export function SettingsPanel({onOpen}:{onOpen:()=>void}) {
  return <button onClick={onOpen} className="p-2.5 rounded-xl transition-all duration-300 hover:bg-(--th-surface) hover:text-(--th-accent) active:scale-90 text-(--th-text-secondary) border border-transparent hover:border-(--th-divider)" title="Settings" aria-label="Open settings"><SettingsIcon size={18}/></button>;
}

export function SettingsPage({onBack}:{onBack:()=>void}) {
  const { settings, updateSettings, resetSettings } = useSettings();
  return <section className="settings-page" aria-labelledby="settings-page-title">
    <header className="settings-page-header">
      <button className="text-button" onClick={onBack}><ArrowLeft size={16}/> Back</button>
      <div className="settings-page-title"><SettingsIcon size={20}/><div><h1 id="settings-page-title">Settings</h1></div></div>
      <span className="settings-saved"><span/> Auto-saved</span>
    </header>
    <div data-settings-page className="settings-page-content">
          <div className="settings-card">
            <div className="settings-sections">
              <Section title="Workspace" icon={<Type size={16} />}>
                <SettingRow label="Layout density" description="Auto hides introductions on shorter screens."><SegmentedControl options={[{value:'auto',label:'Auto'},{value:'compact',label:'Compact'},{value:'comfortable',label:'Roomy'}]} value={settings.density} onChange={value => updateSettings({density:value as typeof settings.density})} /></SettingRow>
                <SettingRow label="Typeface"><SegmentedControl options={[{value:'mono',label:'Mono'},{value:'system',label:'Sans'}]} value={settings.fontFamily} onChange={value => updateSettings({fontFamily:value as typeof settings.fontFamily})} /></SettingRow>
                <SliderRow label="Visible typing lines" value={settings.visibleLines} min={2} max={5} step={1} unit="" onChange={value => updateSettings({visibleLines:value})} />
                <SliderRow label="Line spacing" value={settings.lineHeight} min={1.3} max={2} step={0.1} unit="" onChange={value => updateSettings({lineHeight:value})} />
                <ToggleRow label="Focus reminder" icon={<Eye size={14}/>} value={settings.focusHint} onChange={value => updateSettings({focusHint:value})} />
                <ToggleRow label="Highlight current word" icon={<Type size={14}/>} value={settings.highlightWord} onChange={value => updateSettings({highlightWord:value})} />
                <ToggleRow label="Reverse typing colors" icon={<Eye size={14}/>} value={settings.flipTestColors} onChange={value => updateSettings({flipTestColors:value})} />
                <SettingRow label="Typo display"><SegmentedControl options={[{value:'off',label:'Color'},{value:'below',label:'Below'},{value:'replace',label:'Typed'}]} value={settings.indicateTypos} onChange={value => updateSettings({indicateTypos:value as typeof settings.indicateTypos})} /></SettingRow>
                <SettingRow label="Live statistics"><SegmentedControl options={[{value:'text',label:'Full'},{value:'mini',label:'Small'},{value:'hidden',label:'Hidden'}]} value={settings.liveStatsStyle} onChange={value => updateSettings({liveStatsStyle:value as typeof settings.liveStatsStyle})} /></SettingRow>
                <SliderRow label="Statistics opacity" value={settings.liveStatsOpacity} min={0.3} max={1} step={0.1} unit="" onChange={value => updateSettings({liveStatsOpacity:value})} />
              </Section>
              <Section title="Behavior" icon={<Shield size={16} />}>
                <SettingRow
                  label="Difficulty"
                  description="Expert: Fail on word. Master: Fail on key."
                >
                  <SegmentedControl
                    options={DIFFICULTY_OPTIONS}
                    value={settings.difficulty}
                    onChange={(v) =>
                      updateSettings({ difficulty: v as Difficulty })
                    }
                  />
                </SettingRow>

                <SettingRow
                  label="Stop on Error"
                  description="Prevents typing further until corrected."
                >
                  <SegmentedControl
                    options={STOP_ON_ERROR_OPTIONS}
                    value={settings.stopOnError}
                    onChange={(v) =>
                      updateSettings({ stopOnError: v as StopOnError })
                    }
                  />
                </SettingRow>

                <SettingRow
                  label="Confidence"
                  description="On: No backspacing words. Max: No backspace."
                >
                  <SegmentedControl
                    options={CONFIDENCE_OPTIONS}
                    value={settings.confidenceMode}
                    onChange={(v) =>
                      updateSettings({ confidenceMode: v as ConfidenceMode })
                    }
                  />
                </SettingRow>

                <div className="settings-toggle-grid">
                  <ToggleRow
                    label="Blind Mode"
                    icon={<EyeOff size={14} />}
                    value={settings.blindMode}
                    onChange={(v) => updateSettings({ blindMode: v })}
                  />
                  <ToggleRow
                    label="Quick End"
                    icon={<Zap size={14} />}
                    value={settings.quickEnd}
                    onChange={(v) => updateSettings({ quickEnd: v })}
                  />
                  <ToggleRow
                    label="Freedom"
                    icon={<ArrowLeft size={14} />}
                    value={settings.freedomMode}
                    onChange={(v) => updateSettings({ freedomMode: v })}
                  />
                  <ToggleRow
                    label="Smooth Scroll"
                    icon={<LineChart size={14} />}
                    value={settings.smoothLineScroll}
                    onChange={(v) => updateSettings({ smoothLineScroll: v })}
                  />
                </div>
              </Section>

              <Section title="Limits" icon={<Ban size={16} />}>
                <SliderRow
                  label="Min Speed"
                  value={settings.minSpeed}
                  min={0}
                  max={200}
                  step={5}
                  unit="WPM"
                  onChange={(v) => updateSettings({ minSpeed: v })}
                />
                <SliderRow
                  label="Min Accuracy"
                  value={settings.minAccuracy}
                  min={0}
                  max={100}
                  step={5}
                  unit="%"
                  onChange={(v) => updateSettings({ minAccuracy: v })}
                />
              </Section>

              <Section title="Audio" icon={<Volume2 size={16} />}>
                <ToggleRow
                  label="Click Sound"
                  icon={<Volume2 size={14} />}
                  value={settings.soundOnClick}
                  onChange={(v) => updateSettings({ soundOnClick: v })}
                />
                <ToggleRow
                  label="Error Alert"
                  icon={<VolumeX size={14} />}
                  value={settings.soundOnError}
                  onChange={(v) => updateSettings({ soundOnError: v })}
                />
                <SliderRow
                  label="Volume"
                  value={settings.soundVolume}
                  min={0}
                  max={1}
                  step={0.1}
                  unit=""
                  onChange={(v) => updateSettings({ soundVolume: v })}
                />
              </Section>

              <Section title="Visuals" icon={<Eye size={16} />}>
                <SettingRow
                  label="Caret Style"
                  icon={<MousePointer2 size={14} />}
                >
                  <SegmentedControl
                    options={CARET_OPTIONS}
                    value={settings.caretStyle}
                    onChange={(v) =>
                      updateSettings({ caretStyle: v as CaretStyle })
                    }
                  />
                </SettingRow>
                <SettingRow label="Smoothness" description="Off is instant. Normal is quick, Medium is fluid, and High uses a soft 220 ms glide. Respects reduced-motion preferences.">
                  <SegmentedControl
                    options={SMOOTHNESS_OPTIONS}
                    value={settings.caretSmoothness}
                    onChange={(v) =>
                      updateSettings({ caretSmoothness: v as CaretSmoothness })
                    }
                  />
                </SettingRow>
                <SettingRow label="Font Scale" icon={<Type size={14} />}>
                  <SegmentedControl
                    options={FONT_SIZES.map((s) => ({
                      value: String(s),
                      label: `${s}x`,
                    }))}
                    value={String(settings.fontSize)}
                    onChange={(v) => updateSettings({ fontSize: Number(v) })}
                  />
                </SettingRow>
              </Section>
            </div>
          </div>
          <div className="settings-page-footer"><span>Preferences save automatically.</span><button onClick={resetSettings} className="settings-reset"><RotateCcw size={14}/> Reset defaults</button></div>
    </div>
  </section>;
}

// ─── Refined Helper Components ─────────────────────────────────────────────

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return <section className="settings-section">
    <header className="settings-section-heading"><span>{icon}</span><h2>{title}</h2></header>
    <div className="settings-section-body">{children}</div>
  </section>;
}

function SettingRow({
  label,
  description,
  icon,
  children,
}: {
  label: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="settings-row">
      <div className="settings-row-copy">
        <div className="settings-row-label">{icon && <span>{icon}</span>}<span>{label}</span></div>
        {description && <p>{description}</p>}
      </div>
      <div className="settings-row-control">{children}</div>
    </div>
  );
}

function ToggleRow({
  label,
  icon,
  value,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      role="switch" aria-checked={value} aria-label={label} tabIndex={0} onKeyDown={e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onChange(!value); } }}
      className="settings-toggle"
      onClick={() => onChange(!value)}
    >
      <div className="settings-toggle-copy">
        <span className="settings-toggle-icon">{icon}</span>
        <span>{label}</span>
      </div>
      <div className="settings-switch-track" data-checked={value} aria-hidden="true">
        <span className="settings-switch-thumb" />
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  const percentage = ((value - min) / (max - min)) * 100;
  return (
    <div className="settings-slider-row">
      <div className="settings-slider-heading">
        <span>{label}</span>
        <output>{value}{unit ? ` ${unit}` : ''}</output>
      </div>
      <div className="settings-range">
        <div className="settings-range-track"><span style={{ width: `${percentage}%` }} /></div>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="settings-range-input"
        />
        <span className="settings-range-thumb" style={{ left: `${percentage}%` }} aria-hidden="true" />
      </div>
    </div>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="settings-segmented" role="group">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            aria-pressed={active}
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={active ? "active" : ""}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
