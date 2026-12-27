import { StyleSheet, Text, View } from 'react-native';

import { TINTS } from '../../art/art.ts';
import { describeMove, type Move, type Rank } from '../../game/fight/enemies.ts';
import { gearById } from '../../game/fight/enemyGear.ts';
import { isEnraged } from '../../game/fight/enemyMoves.ts';
import { type EnemyType, typeById } from '../../game/fight/enemyTypes.ts';
import type { Opponent } from '../../game/fight/fight.ts';
import { roleById } from '../../game/fight/roles.ts';
import { statusLabels } from '../../game/fight/statuses.ts';
import { coloredText } from '../../ui/coloredText';
import { Frame } from '../../ui/Frame';
import { Press } from '../../ui/Press';
import { colors, fonts } from '../../ui/theme';
import { HealthBar } from './HealthBar';
import { StatusLine } from './StatusLine';

/** Each type has the color of what it does. Machines are plain metal. */
const TYPE_COLORS: Record<EnemyType, string> = {
  machine: '#b9c7c0',
  thermal: TINTS.hot,
  cryo: TINTS.cold,
  toxic: TINTS.poison,
  volt: TINTS.shock,
  void: TINTS.void,
  artillery: TINTS.power,
};

const RANKS: Record<Rank, string> = { boss: 'Boss', mini: 'Mini-boss' };

type Props = {
  opponent: Opponent;
  move: Move;
  /** When it acts, such as "1" for first. */
  place: string;
  /** It fires from the fog, so you only know it is there. */
  hidden: boolean;
  /** Where to look for it when it isn't on the screen. */
  away: string | null;
  /** Why your weapon can't hit it from here. */
  outOfReach: string | null;
  /** What the props close to it do. */
  zone: string[];
  targeted: boolean;
  onPress: () => void;
};

/** An enemy's role, name, health and next move. */
export function EnemyBox({ opponent, move, place, hidden, away, outOfReach, zone, targeted, onPress }: Props) {
  const { enemy, health, block, statuses, reactions } = opponent;
  const beaten = health === 0;
  const typeColor = TYPE_COLORS[enemy.type];
  const role = [enemy.rank && RANKS[enemy.rank], roleById(enemy.role).name].filter(Boolean).join(' · ');
  const extras = isEnraged(opponent) ? ['Enraged', ...zone] : zone;
  const kind = [typeById(enemy.type).name, gearById(enemy.gear)?.name].filter(Boolean).join(' + ');

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={[
        hidden ? 'Hidden enemy' : enemy.name,
        role,
        kind,
        !hidden && `${health} of ${enemy.health} health`,
        beaten ? 'beaten' : `next ${describeMove(move)}`,
        place && (place === 'Waits' ? 'acts after your next turn' : `acts in place ${place}`),
        hidden ? 'in the fog' : away,
        !beaten && !hidden && outOfReach,
        ...statusLabels(statuses),
        ...(hidden ? [] : extras),
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected: targeted, disabled: beaten || hidden }}
      disabled={beaten || hidden}
      onPress={onPress}
      style={[styles.enemy, beaten && styles.faded]}
    >
      <Frame
        color={typeColor}
        glitching={targeted}
        style={styles.box}
        header={
          <View style={styles.header}>
            <Text style={styles.role}>{role}</Text>
            <Text style={styles.role}>{place}</Text>
          </View>
        }
      >
        <Text style={[styles.kind, { color: typeColor }]}>{kind}</Text>
        {hidden ? (
          <Text style={styles.hidden}>In the fog</Text>
        ) : (
          <HealthBar name={enemy.name} health={health} max={enemy.health} block={block} />
        )}
        <Text style={styles.move}>
          {beaten ? 'Beaten' : <MoveText move={move} />}
        </Text>
        {away && !hidden && <Text style={styles.away}>{away}</Text>}
        {!beaten && !hidden && outOfReach && <Text style={styles.away}>{outOfReach}</Text>}
        {!beaten && !hidden && <StatusLine statuses={statuses} place={extras} reactions={reactions} />}
      </Frame>
    </Press>
  );
}

/** Only the effects are colored. A move's name can have words such as "heat" in it that do nothing. */
function MoveText({ move }: { move: Move }) {
  const [name, ...effects] = describeMove(move).split(': ');
  return (
    <>
      {name}
      {effects.length > 0 && ': '}
      {coloredText(effects.join(': '))}
    </>
  );
}

const styles = StyleSheet.create({
  enemy: { flexGrow: 1, flexBasis: 0, minWidth: 124, maxWidth: 260 },
  faded: { opacity: 0.4 },
  box: { paddingHorizontal: 12, paddingBottom: 12, paddingTop: 7, gap: 4 },
  // Clear of the cut corner.
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingLeft: 6, paddingBottom: 2 },
  role: { color: colors.background, fontFamily: fonts.bold, fontSize: 14 },
  kind: { fontFamily: fonts.bold, fontSize: 13 },
  hidden: { color: colors.muted, fontFamily: fonts.body, fontSize: 15 },
  move: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  away: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
});
