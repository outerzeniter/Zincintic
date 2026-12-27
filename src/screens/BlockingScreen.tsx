import { useEffect, useState } from 'react';
import { BackHandler, FlatList, StyleSheet, Text, View } from 'react-native';
import { Press } from '../ui/shared/Press';

import { type BlockableApp, focusBlocker } from '../../modules/focus-blocker';
import { useBlockerPermissions } from '../hooks/useBlockerPermissions';
import { Body, Button, Panel, Title } from '../ui/shared/components';
import { Frame } from '../ui/shared/Frame';
import { colors, fonts } from '../ui/shared/theme';

type Props = {
  blockedApps: string[];
  onChange: (ids: string[]) => void;
  onDone: () => void;
};

export function BlockingScreen({ blockedApps, onChange, onDone }: Props) {
  const permissions = useBlockerPermissions();
  const [apps, setApps] = useState<BlockableApp[] | null>(null);

  useEffect(() => {
    focusBlocker?.getBlockableApps().then(setApps);
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDone();
      return true;
    });
    return () => subscription.remove();
  }, [onDone]);

  const toggle = (id: string) =>
    onChange(
      blockedApps.includes(id) ? blockedApps.filter((other) => other !== id) : [...blockedApps, id],
    );

  return (
    <View style={styles.screen}>
      <FlatList
        contentContainerStyle={styles.content}
        data={apps ?? []}
        keyExtractor={(app) => app.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <Title>Block apps while you study</Title>
            {!permissions && <Body>App blocking only works in the Android app for now.</Body>}
            {permissions && !permissions.usage && (
              <Panel>
                <Body>Let Zincintic see which app is open. It's only checked while you study.</Body>
                <Button label="Allow usage access" onPress={() => focusBlocker?.openUsageSettings()} />
              </Panel>
            )}
            {permissions && !permissions.overlay && (
              <Panel>
                <Body>Let Zincintic cover a blocked app with a reminder to keep studying.</Body>
                <Button
                  label="Allow display over other apps"
                  onPress={() => focusBlocker?.openOverlaySettings()}
                />
              </Panel>
            )}
            {permissions && (
              <Body>
                {apps ? 'Tap the apps you want blocked. Calls and settings always work.' : 'Loading apps…'}
              </Body>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const blocked = blockedApps.includes(item.id);
          return (
            <Press sound="toggle"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: blocked }}
              onPress={() => toggle(item.id)}
            >
              <Frame
                color={blocked ? colors.accent : colors.line}
                fill={blocked ? colors.accentFill : colors.panel}
                glitching={blocked}
                style={styles.row}
              >
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.state}>{blocked ? 'Blocked' : 'Allowed'}</Text>
              </Frame>
            </Press>
          );
        }}
      />
      <View style={styles.footer}>
        <Button label="Done" onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 8 },
  header: { gap: 16, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 20,
  },
  name: { color: colors.text, fontFamily: fonts.body, fontSize: 16, flexShrink: 1 },
  state: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
});
