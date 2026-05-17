import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const APP_URL = Constants.expoConfig?.extra?.webviewUrl ?? 'https://kelly.bnv.co.zw/';

export default function IndexScreen() {
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleOpenInBrowser = async () => {
    await Linking.openURL(APP_URL);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <WebView
        source={{ uri: APP_URL }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        onLoadStart={() => {
          setLoading(true);
          setHasError(false);
        }}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setHasError(true);
          setLoading(false);
        }}
        renderLoading={() => (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#1f6f43" />
            <Text style={styles.loadingText}>Opening Zimbabwe Agricultural Market Linkage...</Text>
          </View>
        )}
      />

      {hasError ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Could not load the app</Text>
          <Text style={styles.errorText}>
            Check the internet connection or open the live site in the device browser.
          </Text>
          <Pressable style={styles.button} onPress={handleOpenInBrowser}>
            <Text style={styles.buttonText}>Open in Browser</Text>
          </Pressable>
        </View>
      ) : null}

      {loading && !hasError ? (
        <View pointerEvents="none" style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#1f6f43" />
          <Text style={styles.loadingText}>Opening Zimbabwe Agricultural Market Linkage...</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
  },
  loadingText: {
    color: '#1f2937',
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 24,
    textAlign: 'center',
  },
  errorCard: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    left: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 18,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  errorTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorText: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  button: {
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#1f6f43',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
