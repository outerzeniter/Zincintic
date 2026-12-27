import type { ComponentProps, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { colors } from '../shared/theme';
import { CircuitMap } from './CircuitMap';

type Props = ComponentProps<typeof CircuitMap> & {
  children: ReactNode;
  /** Shown in the top right corner. */
  corner: ReactNode;
};

/** The map on the top half of the screen, fading into black controls on the bottom half. */
export function CircuitScreen({ children, corner, ...map }: Props) {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <CircuitMap {...map} />
      <View style={styles.corner}>{corner}</View>
      <View style={styles.controls}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  corner: { position: 'absolute', top: 12, right: 20 },
  controls: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 20, gap: 14 },
});
