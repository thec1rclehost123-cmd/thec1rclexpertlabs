/* eslint-disable @typescript-eslint/no-require-imports -- Metro finds fonts through require. */

/** Lettering for event names and scene tiles. Everything else uses the phone's own font. */
export const FONTS: Record<string, number> = {
  Anton: require('@assets/fonts/Anton.ttf') as number,
  BagelFatOne: require('@assets/fonts/BagelFatOne.ttf') as number,
  BowlbyOne: require('@assets/fonts/BowlbyOne.ttf') as number,
  Chango: require('@assets/fonts/Chango.ttf') as number,
  DelaGothicOne: require('@assets/fonts/DelaGothicOne.ttf') as number,
  GravitasOne: require('@assets/fonts/GravitasOne.ttf') as number,
  InstrumentSerif: require('@assets/fonts/InstrumentSerif.ttf') as number,
  Jacquard24: require('@assets/fonts/Jacquard24.ttf') as number,
  Limelight: require('@assets/fonts/Limelight.ttf') as number,
  Monoton: require('@assets/fonts/Monoton.ttf') as number,
  RampartOne: require('@assets/fonts/RampartOne.ttf') as number,
  RubikGlitch: require('@assets/fonts/RubikGlitch.ttf') as number,
  SedgwickAveDisplay: require('@assets/fonts/SedgwickAveDisplay.ttf') as number,
  SixCaps: require('@assets/fonts/SixCaps.ttf') as number,
  Syncopate: require('@assets/fonts/Syncopate.ttf') as number,
  YatraOne: require('@assets/fonts/YatraOne.ttf') as number,
};

/** How tall each font is by nature, as a share of its size. */
export const TALL: Record<string, number> = {
  Anton: 1.505,
  BagelFatOne: 1.448,
  BowlbyOne: 1.566,
  Chango: 1.211,
  DelaGothicOne: 1.448,
  GravitasOne: 1.272,
  InstrumentSerif: 1.3,
  Jacquard24: 1.0,
  Limelight: 1.217,
  Monoton: 1.557,
  RampartOne: 1.448,
  RubikGlitch: 1.185,
  SedgwickAveDisplay: 1.249,
  SixCaps: 1.316,
  Syncopate: 0.968,
  YatraOne: 1.478,
};
