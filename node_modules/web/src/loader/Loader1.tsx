import type { CSSProperties } from "react";
import { useThemeStore } from "../store/theme.store";
import { getClassGridLogo } from "../config/brandAssets";

type FancyLoaderProps = {
  label?: string;
};

/** Mini timetable: 5 days across, 4 periods down. */
const COLUMNS = 5;
const ROWS = 4;
const CELLS = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
  const col = i % COLUMNS;
  const row = Math.floor(i / COLUMNS);
  return {
    key: i,
    /** Diagonal distance from the top-left cell; drives the animation delay. */
    wave: col + row,
    /** Spreads the 8 subject tones across the grid so it reads like a real timetable. */
    tone: ((col * 2 + row * 3) % 8) + 1,
  };
});

const FancyLoader = ({ label = "Loading…" }: FancyLoaderProps) => {
  const isDark = useThemeStore((state) => state.resolvedTheme === "dark");
  const logo = getClassGridLogo(isDark ? "dark" : "light");

  return (
    // fade-in-delayed keeps quick loads from flashing a loader at all.
    <div className="fade-in-delayed relative flex min-h-dvh w-full flex-col items-center justify-center gap-space-xl bg-background px-space-lg">
      <div className="loader-stage">
        <div aria-hidden="true" className="loader-glow" />

        {/* App-icon style tile holding the timetable that fills in diagonally. */}
        <div aria-hidden="true" className="loader-tile">
          <div
            className="grid gap-space-xs"
            style={{ gridTemplateColumns: `repeat(${COLUMNS}, 0.875rem)` }}
          >
            {CELLS.map(({ key, wave, tone }) => (
              <span
                key={key}
                data-tone={tone}
                className="grid-loader-cell h-3.5 w-3.5 rounded-[4px]"
                style={{ "--wave": wave } as CSSProperties}
              />
            ))}
          </div>
        </div>
      </div>

      <p role="status" className="loader-label text-sm font-medium">
        {label}
      </p>

      {/* Brand sits quietly at the bottom, like a boot screen. */}
      <img
        src={logo}
        alt="ClassGrid"
        className="absolute bottom-space-xl h-6 w-auto max-w-40 object-contain opacity-60"
      />
    </div>
  );
};

/** Same loader; the label is required for full-screen gates. */
const FullScreenLoader = ({ label }: { label: string }) => (
  <FancyLoader label={label} />
);

export { FancyLoader, FullScreenLoader };
