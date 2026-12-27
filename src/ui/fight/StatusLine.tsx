import { StyleSheet, Text } from 'react-native';

import { statusLabels, type Statuses } from '../../game/fight/statuses.ts';
import { coloredText } from '../shared/coloredText';
import { colors, fonts } from '../shared/theme';

type Props = {
  statuses: Statuses;
  /** What the props close to them do. */
  place: string[];
  reactions: string[];
};

/** What someone is under right now, and what just reacted. */
export function StatusLine({ statuses, place, reactions }: Props) {
  const labels = [...statusLabels(statuses), ...place];
  return (
    <>
      {labels.length > 0 && <Text style={styles.effects}>{coloredText(labels.join(', '))}</Text>}
      {reactions.length > 0 && (
        <Text style={styles.reaction} accessibilityLiveRegion="polite">
          {reactions.join('! ')}!
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  effects: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14 },
  reaction: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
});
