import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { DjConsole } from '@/components/decor/DjConsole';
import { HeroRays } from '@/components/decor/HeroRays';
import { RadialGlow } from '@/components/decor/RadialGlow';
import { ScatterAccents } from '@/components/decor/ScatterAccents';
import { colors } from '@/theme/tokens';

/**
 * The login artwork, brand and headline.
 *
 * The stacked version is transcribed from the `isLogin` block in
 * ui_example/claude_design_ui/Circle Scanner.html (lines 220-281); those
 * measurements are the reference's own. The reference is phone-only, so the
 * split version's sizes are ours: the same pieces, scaled to fill a tall pane
 * beside the form on laptop and desktop screens.
 */

const HERO_HEIGHT = 330;
const GLOW_SIZE = 260;
const CONSOLE_WIDTH = 330;
/** What the tilted console measures on screen, not its untransformed box. */
const CONSOLE_VISUAL_HEIGHT = 150;

const HERO_ACCENTS = [
  { leftPct: 18, topPct: 29, width: 7, height: 14, color: colors.primary, rotationDeg: 30 },
  { leftPct: 40, topPct: 45, width: 5, height: 11, color: colors.secondary, rotationDeg: -25 },
  { leftPct: 10, topPct: 64, width: 6, height: 6, color: colors.onSurface, rotationDeg: 45 },
  { leftPct: 92, topPct: 82, width: 8, height: 8, color: colors.secondary, rotationDeg: 20 },
  { leftPct: 48, topPct: 18, width: 4, height: 10, color: colors.onSurface, rotationDeg: 70 },
] as const;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

interface LoginHeroProps {
  /** Fill the pane beside the form, instead of sitting as a banner above it. */
  readonly split: boolean;
  /** Keeps the brand and headline lined up with the form below (stacked only). */
  readonly columnMaxWidth: number;
}

export function LoginHero({ split, columnMaxWidth }: LoginHeroProps): React.JSX.Element {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const handleLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  // Limited by height as well as width, so a short, wide window shrinks the
  // art rather than pushing it under the headline.
  const consoleScale = clamp(
    Math.min((size.width * 0.66) / CONSOLE_WIDTH, (size.height * 0.42) / CONSOLE_VISUAL_HEIGHT),
    0.6,
    2.4,
  );
  const glowSize = split
    ? clamp(Math.min(size.width, size.height) * 0.7, GLOW_SIZE, 640)
    : GLOW_SIZE;
  const titleSize = clamp(Math.min(size.width * 0.2, size.height * 0.15), 56, 128);

  return (
    <View style={split ? styles.heroSplit : styles.hero} onLayout={handleLayout}>
      <HeroRays width={size.width} height={size.height} />
      <View style={styles.heroGlow}>
        <RadialGlow width={glowSize} height={glowSize} color={colors.primary} stopOpacity={0.22} />
      </View>

      <View
        style={[
          styles.consoleWrap,
          split && styles.consoleWrapSplit,
          split && { transform: [{ scale: consoleScale }] },
        ]}
      >
        <DjConsole />
      </View>

      <ScatterAccents accents={HERO_ACCENTS} />

      <View style={[StyleSheet.absoluteFill, styles.columnLayer]}>
        <View style={[styles.column, split ? styles.columnSplit : { maxWidth: columnMaxWidth }]}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkLabel}>C</Text>
            </View>
            <View>
              <Text style={styles.brandName}>THE C1RCLE</Text>
              <Text style={styles.brandSub}>SCANNER</Text>
            </View>
          </View>

          <Text
            style={[
              styles.heroTitle,
              // Same 59/66 line-height ratio as the phone headline.
              split && { fontSize: titleSize, lineHeight: Math.round(titleSize * 0.894) },
            ]}
          >
            Let the{'\n'}
            <Text style={styles.heroTitleAccent}>night in.</Text>
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    position: 'relative',
    height: HERO_HEIGHT,
    overflow: 'hidden',
    flexShrink: 0,
  },
  heroSplit: {
    position: 'relative',
    flex: 1,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    right: -60,
    top: 40,
  },
  consoleWrap: {
    position: 'absolute',
    left: '50%',
    top: 40,
    width: CONSOLE_WIDTH,
    marginLeft: -CONSOLE_WIDTH / 2,
    zIndex: 1,
  },
  consoleWrapSplit: {
    top: '40%',
    marginTop: -CONSOLE_VISUAL_HEIGHT / 2,
  },
  // Centres `column` from a full-size parent. Putting `alignSelf: 'center'` on
  // an absolutely positioned column instead also centres it vertically on web.
  columnLayer: {
    alignItems: 'center',
    zIndex: 2,
  },
  column: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  columnSplit: {
    paddingHorizontal: 40,
    paddingTop: 32,
    paddingBottom: 36,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkLabel: {
    fontFamily: 'Anton_400Regular',
    fontSize: 18,
    color: colors.onPrimary,
  },
  brandName: {
    fontFamily: 'Archivo_800ExtraBold',
    fontSize: 14,
    letterSpacing: 0.28,
    color: colors.onSurface,
  },
  brandSub: {
    fontFamily: 'Archivo_600SemiBold',
    fontSize: 10,
    letterSpacing: 2,
    color: colors.onSurfaceMuted,
  },
  heroTitle: {
    fontFamily: 'Anton_400Regular',
    fontSize: 66,
    lineHeight: 59,
    textTransform: 'uppercase',
    color: colors.onSurface,
  },
  heroTitleAccent: {
    color: colors.primary,
  },
});
