import { memo, useCallback, useEffect, useState } from 'react';
import { BackHandler, FlatList, StyleSheet, Text, View } from 'react-native';

import { type BlockableApp, focusBlocker } from '../../modules/focus-blocker';
import { useBlockerPermissions } from '../hooks/useBlockerPermissions';
import { Body, Button, Note, Panel, Title } from '../ui/shared/components';
import { Frame } from '../ui/shared/Frame';
import { Press } from '../ui/shared/Press';
import { colors, fonts } from '../ui/shared/theme';

type Props = {
  blockedApps: string[];
  onChange: (ids: string[]) => void;
  onDone: () => void;
};

/** Tap apps to select them, then block or unblock all of those at once. */
export function BlockingScreen({ blockedApps, onChange, onDone }: Props) {
  const permissions = useBlockerPermissions();
  const [apps, setApps] = useState<BlockableApp[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    focusBlocker?.getBlockableApps().then(setApps);
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDone();
      return true;
    });
    return () => subscription.remove();
  }, [onDone]);

  const toggle = useCallback(
    (id: string) =>
      setSelected((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id])),
    [],
  );
  const block = (ids: string[]) => onChange([...new Set([...blockedApps, ...ids])]);
  const changeSelected = (change: (ids: string[]) => void) => {
    change(selected);
    setSelected([]);
  };

  const others = (apps ?? []).filter(({ necessary }) => !necessary).map(({ id }) => id);
  const kept = (apps ?? []).filter(({ necessary }) => necessary).map(({ name }) => name);
  const blockedCount = (apps ?? []).filter(({ id }) => blockedApps.includes(id)).length;

  return (
    <View style={styles.screen}>
      <FlatList
        contentContainerStyle={styles.content}
        data={apps ?? []}
        extraData={[selected, blockedApps]}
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
            {permissions && !apps && <Body>Loading apps…</Body>}
            {apps && (
              <>
                <Body>
                  {blockedCount} of {apps.length} apps blocked. Tap apps to select them.
                </Body>
                <View style={styles.actions}>
                  <Button
                    small
                    label="Block all non-necessary"
                    disabled={others.every((id) => blockedApps.includes(id))}
                    onPress={() => block(others)}
                  />
                  <Button
                    small
                    kind="secondary"
                    label="Unblock all"
                    disabled={blockedApps.length === 0}
                    onPress={() => onChange([])}
                  />
                </View>
                <Note>
                  {kept.length > 0 && `Necessary: ${kept.join(', ')}. You can still block these yourself. `}
                  Phone settings can't be blocked, and a call you are on is never covered.
                </Note>
              </>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <AppRow
            app={item}
            selected={selected.includes(item.id)}
            blocked={blockedApps.includes(item.id)}
            onToggle={toggle}
          />
        )}
      />
      <View style={styles.footer}>
        {selected.length > 0 ? (
          <>
            <View style={styles.grow}>
              <Button label={`Block ${selected.length}`} onPress={() => changeSelected(block)} />
            </View>
            <View style={styles.grow}>
              <Button
                kind="secondary"
                label={`Unblock ${selected.length}`}
                onPress={() =>
                  changeSelected((ids) => onChange(blockedApps.filter((id) => !ids.includes(id))))
                }
              />
            </View>
          </>
        ) : (
          <View style={styles.grow}>
            <Button label="Done" onPress={onDone} />
          </View>
        )}
      </View>
    </View>
  );
}

type RowProps = { app: BlockableApp; selected: boolean; blocked: boolean; onToggle: (id: string) => void };

/** Remembered, because a phone can have hundreds of apps and most don't change with a tap. */
const AppRow = memo(function AppRow({ app, selected, blocked, onToggle }: RowProps) {
  return (
    <Press
      sound="toggle"
      accessibilityRole="checkbox"
      accessibilityLabel={`${app.name}, ${blocked ? 'blocked' : 'allowed'}`}
      accessibilityState={{ checked: selected }}
      onPress={() => onToggle(app.id)}
    >
      <Frame
        color={selected ? colors.accent : colors.line}
        fill={selected ? colors.accentFill : colors.panel}
        glitching={selected}
        style={styles.row}
      >
        <Text style={[styles.mark, selected && styles.chosen]}>{selected ? '[x]' : '[ ]'}</Text>
        <Text style={styles.name}>{app.name}</Text>
        <Text style={[styles.state, blocked && styles.blocked]}>{blocked ? 'Blocked' : 'Allowed'}</Text>
      </Frame>
    </Press>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 8 },
  header: { gap: 16, marginBottom: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 20 },
  mark: { color: colors.muted, fontFamily: fonts.bold, fontSize: 16 },
  chosen: { color: colors.accent },
  name: { flex: 1, color: colors.text, fontFamily: fonts.body, fontSize: 16 },
  state: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  blocked: { color: colors.danger, fontFamily: fonts.bold },
  footer: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  grow: { flex: 1 },
});
