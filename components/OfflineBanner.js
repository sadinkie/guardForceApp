import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from './AppText';
import { useTheme } from '../hooks/useTheme';
import { borderRadius, spacing, typography } from '../utils/theme';

export default function OfflineBanner({ visible }) {
	const { theme } = useTheme();
	const styles = useMemo(() => createStyles(theme), [theme]);

	if (!visible) {
		return null;
	}

	return (
		<View pointerEvents="none" style={styles.container}>
			<AppText style={styles.title}>No internet connection</AppText>
			<AppText style={styles.subtitle}>SOS updates may be delayed.</AppText>
		</View>
	);
}

const createStyles = (theme) =>
	StyleSheet.create({
		container: {
			width: '100%',
			alignSelf: 'stretch',
			backgroundColor: theme.colors.semantic.warning,
			paddingVertical: spacing.sm,
			paddingHorizontal: spacing.md,
			borderRadius: borderRadius.sm,
		},
		title: {
			color: theme.colors.onPrimary || '#FFFFFF',
			fontWeight: typography.weights.bold,
		},
		subtitle: {
			color: theme.colors.onPrimary || '#FFFFFF',
			marginTop: spacing.xs,
			fontWeight: typography.weights.medium,
		},
	});
