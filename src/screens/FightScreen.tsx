import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TINTS } from '../art/art.ts';
import { ROOM_ART } from '../art/rooms.ts';
import { cardAt, isInReach } from '../game/actions.ts';
import { circuitById } from '../game/circuits.ts';
import { classById, type ClassId, easierClass } from '../game/classes.ts';
import { dayOf } from '../game/dates.ts';
import { openRoom, rewardFor } from '../game/encounter.ts';
import { describeMove, type Move } from '../game/enemies.ts';
import {
  canPlay,
  canShoot,
  chooseTarget,
  type Fight,
  CHARGE_PER_TURN,
  isSeen,
  nextMove,
  type Opponent,
  SHOT_COST,
  step,
} from '../game/fight.ts';
import { gearById } from '../game/enemyGear.ts';
import { stackCards } from '../game/items.ts';
import { enemyOrder, isWaiting } from '../game/order.ts';
import { hasYou } from '../game/positions.ts';
import { type PlacedProp, propById } from '../game/props.ts';
import type { Action, Save } from '../game/save.ts';
import { statusLabels, type Statuses } from '../game/statuses.ts';
import { type EnemyType, typeById } from '../game/types.ts';
import { AsciiArt } from '../ui/AsciiArt';
import { Backpack } from '../ui/Backpack';
import { Battlefield } from '../ui/Battlefield';
import { BreakTimer } from '../ui/BreakTimer';
import { coloredText } from '../ui/coloredText';
import { Body, Button, Title } from '../ui/components';
import { EnemyInfo } from '../ui/EnemyInfo';
import { FadeToBlack } from '../ui/FadeToBlack';
import { Frame } from '../ui/Frame';
import { GameCard } from '../ui/GameCard';
import { HealthBar } from '../ui/HealthBar';
import { offScreen } from '../ui/perspective';
import { colors, fonts } from '../ui/theme';
import { useBattle } from '../ui/useBattle';

type Props = { save: Save; classId: ClassId; dispatch: (action: Action) => void };

export function FightScreen({ save, classId, dispatch }: Props) {
  const today = dayOf(Date.now());
  const newFight = () => openRoom(save, today, Math.random)!;
  const battle = useBattle(newFight);
  const { fight, playing, enemiesMoving } = battle;
  // Picked once, so a retry happens in the same room.
  const [background] = useState(() => {
    const pictures = ROOM_ART[save.circuit];
    return pictures[Math.floor(Math.random() * pictures.length)];
  });
  const [chosen, setSelected] = useState<PlacedProp | null>(null);
  // It may have been picked up or blown up since.
  const selected = chosen && fight.props.includes(chosen) ? chosen : null;
  const target = (index: number) => !enemiesMoving && battle.set(chooseTarget(fight, index));
  const order = enemyOrder(fight);
  // Artillery gives itself away by firing, even when you can't see it.
  const known = order.filter((index) => hasYou(fight, fight.opponents[index]));
  const circuit = circuitById(save.circuit);
  const room = `Room ${save.room + 1}`;

  if (battle.over && fight.result === 'won') {
    return (
      <View style={styles.result}>
        <Title>{room} won</Title>
        <Body>The room is quiet. See what it left behind.</Body>
        <Button
          label="Search the room"
          onPress={() => dispatch({ type: 'winFight', reward: rewardFor(save, today, Math.random)! })}
        />
      </View>
    );
  }
  if (battle.over && fight.result === 'lost') {
    const easier = easierClass(classId);
    return (
      <View style={styles.result}>
        <Title>You had to retreat</Title>
        <Body>The door stays open, so you can try again without another study session.</Body>
        <Body>Tip: save your block cards for the turn when an enemy is about to hit hard.</Body>
        <Button label="Try again" onPress={() => battle.set(newFight())} />
        {easier && (
          <>
            <Button
              kind="secondary"
              label={`Make it ${easier.name} difficulty`}
              onPress={() => dispatch({ type: 'makeEasier' })}
            />
            <Body>An easier room holds a quarter fewer parts.</Body>
          </>
        )}
      </View>
    );
  }

  return (
    // Scrolls only when the phone is too small for the room and the cards together.
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={styles.room}>
        <AsciiArt art={background} color={BACKGROUND} style={styles.background} />
        <FadeToBlack from={0.92} />
        <View style={styles.top}>
          <View>
            <Title>{room}</Title>
            <Text style={styles.class}>{classById(classId).name}</Text>
            <BreakTimer endsAt={save.breakEndsAt} />
          </View>
          <View style={styles.topRight}>
            <EnemyInfo opponents={fight.opponents} />
            <Backpack items={save.items} loadout={save.loadout} />
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.enemyRow}
          contentContainerStyle={styles.enemies}
        >
          {known.map((index) => (
            <EnemyBox
              key={index}
              opponent={fight.opponents[index]}
              // While it moves, it shows what it is doing instead of what comes next.
              move={(playing?.scene.actor === index && playing.move) || nextMove(fight, fight.opponents[index])}
              place={isWaiting(fight, index) ? (enemiesMoving ? '' : 'Waits') : order.length > 1 ? `${order.indexOf(index) + 1}` : ''}
              hidden={!isSeen(fight, fight.opponents[index])}
              away={offScreen(fight.size, fight.tile, fight.opponents[index].tile)}
              targeted={index === fight.target}
              onPress={() => target(index)}
            />
          ))}
          {order.length > known.length && (
            <Text style={styles.inFog}>
              {order.length - known.length}
              {known.length > 0 && ' more'} in the fog
            </Text>
          )}
        </ScrollView>
        <Battlefield
          fight={fight}
          playing={playing}
          move={playing?.move ?? null}
          boss={!!circuit.rooms[save.room].boss}
          selected={selected}
          disabled={enemiesMoving}
          onStep={(tile) => battle.set(step(fight, tile, Math.random))}
          onTarget={target}
          onSelect={(prop) => setSelected(prop === selected ? null : prop)}
        />
      </View>

      <View style={styles.controls}>
        {selected ? (
          <Text style={styles.tip}>
            {propById(selected.id).name}: {coloredText(propById(selected.id).text)}
          </Text>
        ) : (
          fight.turn <= 2 && <Text style={styles.tip}>{tipFor(fight)}</Text>
        )}
        <View style={styles.player}>
          <HealthBar name="You" health={fight.health} max={fight.maxHealth} block={fight.block} />
          <StatusLine statuses={fight.statuses} reactions={fight.reactions} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.handRow}
          contentContainerStyle={styles.hand}
        >
          {stackCards(fight.hand).map(({ card, count, index }) => (
            <GameCard
              key={`${card.item} ${card.id}`}
              card={cardAt(fight, card)}
              boosted={isInReach(fight, card.reach, fight.opponents[fight.target])}
              count={count}
              disabled={enemiesMoving || !canPlay(fight, card)}
              onPress={() => battle.playCard(index)}
            />
          ))}
        </ScrollView>
        <View style={styles.actions}>
          <View accessible accessibilityLabel={`Charge ${fight.charge} of ${CHARGE_PER_TURN}`}>
            <Text style={styles.chargeName}>Charge</Text>
            <Text style={styles.charge}>
              {fight.charge} / {CHARGE_PER_TURN}
            </Text>
          </View>
          {selected && propById(selected.id).blast && (
            <View style={styles.grow}>
              <Button
                kind="secondary"
                label={`Shoot it (${SHOT_COST})`}
                accessibilityLabel={`Shoot the ${propById(selected.id).name} for ${SHOT_COST} charge`}
                disabled={enemiesMoving || !canShoot(fight, selected)}
                onPress={() => battle.shoot(selected)}
              />
            </View>
          )}
          <View style={styles.grow}>
            <Button
              label="End turn"
              disabled={enemiesMoving || fight.result !== 'fighting'}
              onPress={battle.endTurn}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

/** One short hint at a time, during the first turns. */
function tipFor({ turn, slick, sight }: Fight) {
  if (sight !== null && turn === 1) return FOG_TIP;
  return slick ? SLICK_TIP : STEP_TIP;
}

const FOG_TIP = "Enemies in the fog can't attack you, unless they are artillery.";
const STEP_TIP = 'Red tiles get hit next. Tap a dashed tile to step.';
const SLICK_TIP = 'Slick floor: a step slides until something stops you.';

/** Bright enough to see the room, dim enough that the enemies stand out. */
const BACKGROUND = '#1d8f3a';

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

type EnemyProps = {
  opponent: Opponent;
  move: Move;
  /** When it acts, such as "1" for first. */
  place: string;
  /** It fires from the fog, so you only know it is there. */
  hidden: boolean;
  /** Where to look for it when it isn't on the screen. */
  away: string | null;
  targeted: boolean;
  onPress: () => void;
};

/** An enemy's name, health and next move. */
function EnemyBox({ opponent, move, place, hidden, away, targeted, onPress }: EnemyProps) {
  const { enemy, health, block, statuses, reactions } = opponent;
  const beaten = health === 0;
  const typeColor = TYPE_COLORS[enemy.type];
  const kind = [typeById(enemy.type).name, gearById(enemy.gear)?.name].filter(Boolean).join(' + ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        hidden ? 'Hidden enemy' : enemy.name,
        kind,
        !hidden && `${health} of ${enemy.health} health`,
        beaten ? 'beaten' : `next ${describeMove(move)}`,
        place && (place === 'Waits' ? 'acts after your next turn' : `acts in place ${place}`),
        hidden ? 'in the fog' : away,
        ...statusLabels(statuses),
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected: targeted, disabled: beaten || hidden }}
      disabled={beaten || hidden}
      onPress={onPress}
      style={[styles.enemy, beaten && styles.faded]}
    >
      <Frame color={typeColor} glitching={targeted} style={styles.box}>
        <View style={[styles.kindBar, { backgroundColor: typeColor }]}>
          <Text style={[styles.kind, styles.grow]}>{kind}</Text>
          <Text style={styles.kind}>{place}</Text>
        </View>
        {hidden ? (
          <Text style={styles.hidden}>In the fog</Text>
        ) : (
          <HealthBar name={enemy.name} health={health} max={enemy.health} block={block} />
        )}
        <Text style={styles.move}>
          {beaten ? 'Beaten' : <MoveText move={move} />}
        </Text>
        {away && !hidden && <Text style={styles.away}>{away}</Text>}
        {!beaten && !hidden && <StatusLine statuses={statuses} reactions={reactions} />}
      </Frame>
    </Pressable>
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

/** What someone is under right now, and what just reacted. */
function StatusLine({ statuses, reactions }: { statuses: Statuses; reactions: string[] }) {
  const labels = statusLabels(statuses);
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
  screen: { flexGrow: 1 },
  result: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  room: { flexGrow: 1 },
  // Its lower half is behind the floor.
  background: { ...StyleSheet.absoluteFill, bottom: 110, justifyContent: 'flex-end' },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  class: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  enemyRow: { flexGrow: 0, minHeight: 112 },
  enemies: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  enemy: { flexGrow: 1, flexBasis: 0, minWidth: 116, maxWidth: 260 },
  inFog: { alignSelf: 'center', color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  hidden: { color: colors.muted, fontFamily: fonts.body, fontSize: 15 },
  away: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  box: { paddingHorizontal: 8, paddingBottom: 8, paddingTop: 6, gap: 4 },
  kindBar: { flexDirection: 'row', gap: 6, paddingHorizontal: 6, paddingVertical: 1 },
  kind: { color: colors.background, fontFamily: fonts.bold, fontSize: 13 },
  move: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  effects: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14 },
  reaction: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  controls: {
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
  },
  tip: { color: colors.muted, fontFamily: fonts.body, fontSize: 14, lineHeight: 18 },
  player: { gap: 6 },
  chargeName: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  charge: { color: colors.accent, fontFamily: fonts.heading, fontSize: 20 },
  handRow: { flexGrow: 0, marginHorizontal: -20 },
  hand: { gap: 10, paddingHorizontal: 20 },
  faded: { opacity: 0.4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
});
