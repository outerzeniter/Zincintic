import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Save } from '../game/save.ts';
import { Body, Button, Panel, Placeholder, Title } from '../ui/components';
import { colors } from '../ui/theme';
import { useBlockerPermissions } from '../useBlockerPermissions';

// The 1-minute session is only here so the loop can be tested quickly.
const LENGTHS = [1, 15, 25, 50];

type Props = {
  save: Save;
  onStart: (minutes: number) => void;
  onChooseApps: () => void;
};

export function StudyScreen({ save, onStart, onChooseApps }: Props) {
  const [minutes, setMinutes] = useState(25);
  const permissions = useBlockerPermissions();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Room {save.room} is locked</Title>
      <Placeholder label="Locked door art" height={180} />
      <Body>Pick one task, start the timer and put your phone down. Studying charges the door.</Body>

      <View style={styles.lengths} accessibilityRole="radiogroup">
        {LENGTHS.map((length) => (
          <Pressable
            key={length}
            accessibilityRole="radio"
            accessibilityState={{ checked: length === minutes }}
            onPress={() => setMinutes(length)}
            style={[styles.length, length === minutes && styles.selected]}
          >
            <Text style={styles.lengthText}>{length} min</Text>
          </Pressable>
        ))}
      </View>
      <Button label={`Study for ${minutes} min`} onPress={() => onStart(minutes)} />

      <Panel>
        <Body>{blockingSummary(save.blockedApps.length, permissions)}</Body>
        <Button label="Choose apps to block" kind="secondary" onPress={onChooseApps} />
      </Panel>
      <Body>
        Studied so far: {save.studiedMinutes} min. Parts: {save.parts}.
      </Body>
    </ScrollView>
  );
}

function blockingSummary(count: number, permissions: { overlay: boolean; usage: boolean } | null) {
  if (!permissions) return 'App blocking only works in the Android app for now.';
  if (count === 0) return 'No apps are blocked while you study.';
  const apps = count === 1 ? '1 app' : `${count} apps`;
  if (!permissions.overlay || !permissions.usage) {
    return `${apps} chosen, but blocking is off until you finish the setup.`;
  }
  return `${apps} blocked while you study.`;
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 20 },
  lengths: { flexDirection: 'row', gap: 8 },
  length: {
    flex: 1,
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.accent, backgroundColor: colors.panel },
  lengthText: { color: colors.text, fontSize: 15 },
});
