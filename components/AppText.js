import React from 'react';
import { Text } from 'react-native';
import { useTextSize } from '../hooks/useTextSize';

const VARIANT_MAP = {
  display: 'display',
  screenTitle: 'screenTitle',
  heading: 'heading',
  subheading: 'subheading',
  body: 'body',
  caption: 'caption',
  button: 'button',
  input: 'input',
  label: 'label',
  helper: 'helper',
};

export default function AppText({
  variant = 'body',
  style,
  children,
  allowFontScaling = true,
  ...props
}) {
  const { typography } = useTextSize();
  const resolvedVariant = VARIANT_MAP[variant] || 'body';

  return (
    <Text
      style={[{ fontSize: typography[resolvedVariant] }, style]}
      allowFontScaling={allowFontScaling}
      {...props}
    >
      {children}
    </Text>
  );
}
