import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ENEMY_ART } from '../art/enemies.ts';
import { ROOM_ART } from '../art/rooms.ts';
import { circuitById } from '../game/circuits.ts';
import { classById, type ClassId, easierClass } from '../game/classes.ts';
import { dayOf } from '../game/dates.ts';
import { openRoom, rewardFor } from '../game/encounter.ts';
import type { Move } from '../game/enemies.ts';
import {
  canPlay,
  canStep,
  chooseTarget,
  CHARGE_PER_TURN,
  endTurn,
  type Fight,
  nextMove,
  type Opponent,
  playCard,
  type Side,
  step,
  STEP_COST,
} from '../game/fight.ts';
import { gearById } from '../game/enemyGear.ts';
import { stackCards } from '../game/items.ts';
import type { Action, Save } from '../game/save.ts';
import { statusLabels, type Statuses, STATUSES, type StatusId } from '../game/statuses.ts';
import { typeById } from '../game/types.ts';
import { AsciiArt } from '../ui/AsciiArt';
import { Backpack } from '../ui/Backpack';
import { BreakTimer } from '../ui/BreakTimer';
import { Body, Button, Title } from '../ui/components';
import { EnemyInfo } from '../ui/EnemyInfo';
import { FadeToBlack } from '../ui/FadeToBlack';
import { Frame } from '../ui/Frame';
import { GameCard } from '../ui/GameCard';
import { HealthBar } from '../ui/HealthBar';
import { colors, fonts } from '../ui/theme';

type Props = { save: Save; classId: ClassId; dispatch: (action: Action) => void };

export function FightScreen({ save, classId, dispatch }: Props) {
  const today = dayOf(Date.now());
  const newFight = () => openRoom(save, today, Math.random)!;
  const [fight, setFight] = useState<Fight>(newFight);
  // Picked once, so a retry happens in the same room.
  const [background] = useState(() => {
    const pictures = ROOM_ART[save.circuit];
    return pictures[Math.floor(Math.random() * pictures.length)];
  });
  const circuit = circuitById(save.circuit);
  const room = `Room ${save.room + 1}`;

  if (fight.result === 'won') {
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
  if (fight.result === 'lost') {
    const easier = easierClass(classId);
    return (
      <View style={styles.result}>
        <Title>You had to retreat</Title>
        <Body>The door stays open, so you can try again without another study session.</Body>
        <Body>Tip: save your block cards for the turn when an enemy is about to hit hard.</Body>
        <Button
          label="Try again"
          onPress={() => setFight(newFight())}
        />
        {easier && (
          <>
            <Button
              kind="secondary"
              label={`Make it ${easier.name} difficulty`}
              onPress={() => dispatch({ type: 'makeEasier' })}
            />
            <Body>An easier room holds fewer parts.</Body>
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
        <View style={styles.enemies}>
          {fight.opponents.map((opponent, index) => (
            <EnemyView
              key={index}
              opponent={opponent}
              move={nextMove(fight, opponent)}
              playerSide={fight.side}
              targeted={index === fight.target}
              onPress={() => setFight(chooseTarget(fight, index))}
            />
          ))}
        </View>
      </View>

      <View style={styles.controls}>
        <View style={styles.player}>
          <HealthBar name="You" health={fight.health} max={fight.maxHealth} block={fight.block} />
          <Text style={styles.charge}>
            Charge {fight.charge} / {CHARGE_PER_TURN}
          </Text>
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
              card={card}
              count={count}
              disabled={!canPlay(fight, card)}
              onPress={() => setFight(playCard(fight, index, Math.random))}
            />
          ))}
        </ScrollView>
        <View style={styles.actions}>
          {circuit.slick && fight.side && (
            <View style={styles.grow}>
              <Button
                kind="secondary"
                label={`Step ${otherSide(fight.side)} (${STEP_COST})`}
                accessibilityLabel={`Step ${otherSide(fight.side)}, costs ${STEP_COST}`}
                disabled={!canStep(fight)}
                onPress={() => setFight(step(fight))}
              />
            </View>
          )}
          <View style={styles.grow}>
            <Button label="End turn" onPress={() => setFight(endTurn(fight, Math.random))} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const otherSide = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/** Bright enough to see the room, dim enough that the enemies stand out. */
const BACKGROUND = '#1d8f3a';

/** Dims the room art behind an enemy so the two drawings don't run together. */
const BEHIND_ENEMY = 'rgba(5, 10, 6, 0.6)';

type EnemyProps = {
  opponent: Opponent;
  move: Move;
  /** Where the player stands on slick floors, or null on normal ones. */
  playerSide: Side | null;
  targeted: boolean;
  onPress: () => void;
};

function EnemyView({ opponent, move, playerSide, targeted, onPress }: EnemyProps) {
  const { enemy, health, block, statuses, reactions, aim } = opponent;
  const beaten = health === 0;
  const kind = [typeById(enemy.type).name, gearById(enemy.gear)?.name].filter(Boolean).join(', ');
  const aimed =
    playerSide && move.damage !== undefined
      ? `Aims ${aim}${aim === playerSide ? '' : ', half damage'}`
      : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        enemy.name,
        kind,
        `${health} of ${enemy.health} health`,
        beaten ? 'beaten' : `next ${describeMove(move)}`,
        aimed,
        ...statusLabels(statuses),
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected: targeted, disabled: beaten }}
      disabled={beaten}
      onPress={onPress}
      style={[styles.enemy, beaten && styles.faded]}
    >
      <HealthBar name={enemy.name} health={health} max={enemy.health} block={block} />
      <Text style={styles.kind}>{kind}</Text>
      <Text style={styles.move}>
        {beaten ? 'Beaten' : describeMove(move)}
        {!beaten && aimed && `\n${aimed}`}
      </Text>
      {!beaten && <StatusLine statuses={statuses} reactions={reactions} />}
      <Frame
        color={targeted ? colors.accent : 'transparent'}
        fill={BEHIND_ENEMY}
        glitching={targeted}
        style={styles.enemyFrame}
      >
        <AsciiArt
          art={ENEMY_ART[enemy.id]}
          color={targeted ? colors.accent : colors.heading}
          style={styles.enemyArt}
        />
      </Frame>
    </Pressable>
  );
}

/** What someone is under right now, and what just reacted. */
function StatusLine({ statuses, reactions }: { statuses: Statuses; reactions: string[] }) {
  const labels = statusLabels(statuses);
  return (
    <>
      {labels.length > 0 && <Text style={styles.effects}>{labels.join(', ')}</Text>}
      {reactions.length > 0 && (
        <Text style={styles.reaction} accessibilityLiveRegion="polite">
          {reactions.join('! ')}!
        </Text>
      )}
    </>
  );
}

const describeStatuses = (statuses: Statuses = {}) =>
  (Object.entries(statuses) as [StatusId, number][]).map(([id, amount]) => STATUSES[id].text(amount));

function describeMove(move: Move) {
  const effects = [
    move.damage !== undefined && `${move.damage} damage`,
    move.block && `${move.block} block`,
    move.heal && `heals ${move.heal}`,
    ...describeStatuses(move.gains),
    ...describeStatuses(move.inflicts).map((text) => `${text} on you`),
  ].filter(Boolean);
  return effects.length > 0 ? `${move.name}: ${effects.join(', ')}` : move.name;
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1 },
  result: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  room: { flexGrow: 1 },
  background: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  class: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  enemies: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  enemy: { flex: 1, maxWidth: 260, gap: 4 },
  enemyFrame: { flexGrow: 1, padding: 10 },
  enemyArt: { flexGrow: 1, minHeight: 90 },
  kind: { color: colors.muted, fontFamily: fonts.body, fontSize: 13 },
  move: { color: colors.danger, fontFamily: fonts.bold, fontSize: 14 },
  effects: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14 },
  reaction: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  controls: {
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
  },
  player: { gap: 6 },
  charge: { color: colors.accent, fontFamily: fonts.bold, fontSize: 15 },
  handRow: { flexGrow: 0, marginHorizontal: -20 },
  hand: { gap: 10, paddingHorizontal: 20 },
  faded: { opacity: 0.4 },
  actions: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
