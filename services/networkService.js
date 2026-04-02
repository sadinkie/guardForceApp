import NetInfo from '@react-native-community/netinfo';

export function subscribeToNetworkStatus(callback) {
	return NetInfo.addEventListener((state) => {
		const isOnline = Boolean(state?.isConnected) && Boolean(state?.isInternetReachable);
		callback(isOnline);
	});
}
