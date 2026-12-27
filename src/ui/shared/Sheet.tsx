import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Button } from './components';
import { colors } from './theme';

type Props = { open: boolean; onClose: () => void; closeLabel?: string; children: ReactNode };

/** A full page on top of the game, with a button to close it. */
export function Sheet({ open, onClose, closeLabel = 'Close', children }: Props) {
  return (
    <Modal visible={open} animationType="fade" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
          <View style={styles.footer}>
            <Button label={closeLabel} sound="close" onPress={onClose} />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 14 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
});
