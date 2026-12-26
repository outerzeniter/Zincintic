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
  CHARGE_PER_TURN,
  endTurn,
  type Fight,
  nextMove,
  type Opponent,
  playCard,
  type Side,
  step,
  STEP_COST,
  validTarget,
} from '../game/fight.ts';
import { type Card, describeCard } from '../game/items.ts';
import type { Action, Save } from '../game/save.ts';
import { AsciiArt } from '../ui/AsciiArt';
import { Backpack } from '../ui/Backpack';
import { BreakTimer } from '../ui/BreakTimer';
import { Body, Button, Title } from '../ui/components';
import { FadeToBlack } from '../ui/FadeToBlack';
import { Frame } from '../ui/Frame';
import { HealthBar } from '../ui/HealthBar';
import { colors, fonts } from '../ui/theme';

type Props = { save: Save; classId: ClassId; dispatch: (action: Action) => void };

export function FightScreen({ save, classId, dispatch }: Props) {
  const today = dayOf(Date.now());
  const newFight = () => openRoom(save, today, Math.random)!;
  const [fight, setFight] = useState<Fight>(newFight);
  const [chosen, setChosen] = useState(0);
  const target = validTarget(fight, chosen);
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
          onPress={() => {
            setFight(newFight());
            setChosen(0);
          }}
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
    <View style={styles.screen}>
      <View style={styles.room}>
        <AsciiArt art={ROOM_ART[save.circuit]} color={colors.line} style={styles.background} />
        <FadeToBlack from={0.75} />
        <View style={styles.top}>
          <View>
            <Title>{room}</Title>
            <Text style={styles.class}>{classById(classId).name}</Text>
          </View>
          <View style={styles.topRight}>
            <BreakTimer endsAt={save.breakEndsAt} />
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
              targeted={index === target}
              onPress={() => setChosen(index)}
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
        </View>
        <ScrollView contentContainerStyle={styles.hand}>
          {fight.hand.map((card, index) => (
            <CardButton
              key={index}
              card={card}
              disabled={!canPlay(fight, card)}
              onPress={() => setFight(playCard(fight, index, target, Math.random))}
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
    </View>
  );
}

const otherSide = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/** Dims the room art behind an enemy so the two drawings don't run together. */
const BEHIND_ENEMY = 'rgba(5, 10, 6, 0.85)';

type EnemyProps = {
  opponent: Opponent;
  move: Move;
  /** Where the player stands on slick floors, or null on normal ones. */
  playerSide: Side | null;
  targeted: boolean;
  onPress: () => void;
};

function EnemyView({ opponent, move, playerSide, targeted, onPress }: EnemyProps) {
  const { enemy, health, block, burn, weaken, aim } = opponent;
  const beaten = health === 0;
  const effects = [burn > 0 && `Burn ${burn}`, weaken > 0 && `Weak ${weaken}`].filter(Boolean);
  const aimed =
    playerSide && move.damage !== undefined
      ? `Aims ${aim}${aim === playerSide ? '' : ', half damage'}`
      : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        enemy.name,
        `${health} of ${enemy.health} health`,
        beaten ? 'beaten' : `next ${describeMove(move)}`,
        aimed,
        ...effects,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected: targeted, disabled: beaten }}
      disabled={beaten}
      onPress={onPress}
      style={[styles.enemy, beaten && styles.faded]}
    >
      <HealthBar name={enemy.name} health={health} max={enemy.health} block={block} />
      <Text style={styles.move}>
        {beaten ? 'Beaten' : describeMove(move)}
        {!beaten && aimed && `\n${aimed}`}
      </Text>
      {effects.length > 0 && !beaten && <Text style={styles.effects}>{effects.join(', ')}</Text>}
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

type CardButtonProps = { card: Card; disabled: boolean; onPress: () => void };

function CardButton({ card, disabled, onPress }: CardButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${card.name}, costs ${card.cost}, ${describeCard(card)}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.card, (pressed || disabled) && styles.faded]}
    >
      <Frame color={colors.accent} glitching={!disabled} style={styles.cardFrame}>
        <Text style={styles.cardName}>{card.name}</Text>
        <Text style={styles.cardText}>{sentence(describeCard(card))}</Text>
        <Text style={styles.cardCost}>Cost {card.cost}</Text>
      </Frame>
    </Pressable>
  );
}

const sentence = (text: string) => text[0].toUpperCase() + text.slice(1);

function describeMove(move: Move) {
  const effects = [
    move.damage !== undefined && `${move.damage} damage`,
    move.block && `${move.block} block`,
    move.heal && `heals ${move.heal}`,
  ];
  return `${move.name}: ${effects.filter(Boolean).join(', ')}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  result: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  room: { flex: 1 },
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
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  enemy: { flex: 1, maxWidth: 260, gap: 4 },
  enemyFrame: { flex: 1, padding: 10 },
  enemyArt: { flex: 1 },
  move: { color: colors.danger, fontFamily: fonts.bold, fontSize: 14 },
  effects: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14 },
  controls: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
  },
  player: { gap: 6 },
  charge: { color: colors.accent, fontFamily: fonts.bold, fontSize: 15 },
  hand: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { width: '31%' },
  cardFrame: { minHeight: 100, padding: 12, gap: 2 },
  faded: { opacity: 0.4 },
  cardName: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  cardText: { color: colors.text, fontFamily: fonts.body, fontSize: 14 },
  cardCost: { color: colors.accent, fontFamily: fonts.body, fontSize: 13, marginTop: 'auto' },
  actions: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
