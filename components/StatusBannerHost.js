import React, { useEffect } from 'react';
import { View, StyleSheet, LayoutAnimation, Platform, UIManager } from 'react-native';
import StatusBanner from './StatusBanner';
import { useStatusBanners } from '../status/StatusBannerProvider';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function StatusBannerHost({ style }) {
  const { banners } = useStatusBanners();

  useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  }, [banners.length]);

  if (!banners.length) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      {banners.map((banner) => (
        <StatusBanner key={banner.id} {...banner} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
