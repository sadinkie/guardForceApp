export const TEXT_SIZE_PRESETS = {
  small: 0.9,
  medium: 1.0,
  large: 1.15,
  xlarge: 1.3,
};

export const BASE_FONT_SIZES = {
  display: 32,
  screenTitle: 28,
  heading: 24,
  subheading: 20,
  body: 16,
  caption: 13,
  button: 18,
  input: 18,
  label: 16,
  helper: 14,
};

export const getTypography = (scale = TEXT_SIZE_PRESETS.medium) => {
  const build = (size) => Math.round(size * scale);

  return {
    display: build(BASE_FONT_SIZES.display),
    screenTitle: build(BASE_FONT_SIZES.screenTitle),
    heading: build(BASE_FONT_SIZES.heading),
    subheading: build(BASE_FONT_SIZES.subheading),
    body: build(BASE_FONT_SIZES.body),
    caption: build(BASE_FONT_SIZES.caption),
    button: build(BASE_FONT_SIZES.button),
    input: build(BASE_FONT_SIZES.input),
    label: build(BASE_FONT_SIZES.label),
    helper: build(BASE_FONT_SIZES.helper),
  };
};
