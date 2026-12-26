import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { type Move, ROOM_ENEMIES } from '../game/enemies.ts';
import {
  canPlay,
  CHARGE_PER_TURN,
  endTurn,
  nextMove,
  type Opponent,
  partsDropped,
  playCard,
  PLAYER_HEALTH,
  startFight,
  validTarget,
} from '../game/fight.ts';
import { buildDeck, type Card, describeCard, type OwnedItems } from '../game/items.ts';
import { Backpack } from '../ui/Backpack';
import { Body, Button, Placeholder, Title } from '../ui/components';
import { FadeToBlack } from '../ui/FadeToBlack';
import { Frame } from '../ui/Frame';
import { HealthBar } from '../ui/HealthBar';
import { colors, fonts } from '../ui/theme';

type Props = {
  /** The room's number on the circuit map. */
  room: number;
  items: OwnedItems;
  onWin: (parts: number) => void;
};

export function FightScreen({ room, items, onWin }: Props) {
  const newFight = () => startFight(buildDeck(items), ROOM_ENEMIES, Math.random);
  const [fight, setFight] = useState(newFight);
  const [chosen, setChosen] = useState(0);
  const target = validTarget(fight, chosen);

  if (fight.result === 'won') {
    const parts = partsDropped(fight);
    return (
      <View style={styles.result}>
        <Title>Room {room} won</Title>
        <Placeholder label="Loot art" height={180} />
        <Body>You found {parts} parts. Use them to upgrade your gear.</Body>
        <Button label="Collect parts" onPress={() => onWin(parts)} />
      </View>
    );
  }
  if (fight.result === 'lost') {
    return (
      <View style={styles.result}>
        <Title>You had to retreat</Title>
        <Body>The door stays open, so you can try again without another study session.</Body>
        <Body>Tip: save Brace cards for the turn when an enemy is about to hit hard.</Body>
        <Button
          label="Try again"
          onPress={() => {
            setFight(newFight());
            setChosen(0);
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.room}>
        <View style={styles.background}>
          <Frame dashed fill="none" glitching={false} style={styles.backgroundFrame}>
            <Text style={styles.backgroundLabel}>Room background art</Text>
          </Frame>
        </View>
        <FadeToBlack from={0.75} />
        <View style={styles.top}>
          <Title>Room {room}</Title>
          <Backpack items={items} />
        </View>
        <View style={styles.enemies}>
          {fight.opponents.map((opponent, index) => (
            <EnemyView
              key={index}
              opponent={opponent}
              move={nextMove(fight, opponent)}
              targeted={index === target}
              onPress={() => setChosen(index)}
            />
          ))}
        </View>
      </View>

      <View style={styles.controls}>
        <View style={styles.player}>
          <HealthBar name="You" health={fight.health} max={PLAYER_HEALTH} block={fight.block} />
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
        <Button label="End turn" onPress={() => setFight(endTurn(fight, Math.random))} />
      </View>
    </View>
  );
}

type EnemyProps = { opponent: Opponent; move: Move; targeted: boolean; onPress: () => void };

function EnemyView({ opponent: { enemy, health, block }, move, targeted, onPress }: EnemyProps) {
  const beaten = health === 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${enemy.name}, ${health} of ${enemy.health} health, ${
        beaten ? 'beaten' : `next ${describeMove(move)}`
      }`}
      accessibilityState={{ selected: targeted, disabled: beaten }}
      disabled={beaten}
      onPress={onPress}
      style={[styles.enemy, beaten && styles.faded]}
    >
      <HealthBar name={enemy.name} health={health} max={enemy.health} block={block} />
      <Text style={styles.move}>{beaten ? 'Beaten' : describeMove(move)}</Text>
      <Frame
        dashed
        color={targeted ? colors.accent : colors.line}
        glitching={targeted}
        style={styles.enemyArt}
      >
        <Text style={styles.artLabel}>{enemy.name} art</Text>
        {targeted && <Text style={styles.target}>Target</Text>}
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
        <Text style={styles.cardText}>{describeCard(card)}</Text>
        <Text style={styles.cardCost}>Cost {card.cost}</Text>
      </Frame>
    </Pressable>
  );
}

function describeMove(move: Move) {
  const effects = [move.damage && `${move.damage} damage`, move.block && `${move.block} block`];
  return `${move.name}: ${effects.filter(Boolean).join(', ')}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  result: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  room: { flex: 1 },
  background: { ...StyleSheet.absoluteFill, padding: 6 },
  backgroundFrame: { flex: 1, alignItems: 'center', paddingTop: 72 },
  backgroundLabel: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  enemies: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  enemy: { flex: 1, maxWidth: 220, gap: 6 },
  enemyArt: { height: 130, alignItems: 'center', justifyContent: 'center', gap: 4 },
  artLabel: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  target: { color: colors.accent, fontFamily: fonts.bold, fontSize: 14 },
  move: { color: colors.danger, fontFamily: fonts.bold, fontSize: 14, minHeight: 36 },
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
  cardFrame: { minHeight: 100, padding: 14, gap: 2 },
  faded: { opacity: 0.4 },
  cardName: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  cardText: { color: colors.text, fontFamily: fonts.body, fontSize: 14 },
  cardCost: { color: colors.accent, fontFamily: fonts.body, fontSize: 13, marginTop: 'auto' },
});
