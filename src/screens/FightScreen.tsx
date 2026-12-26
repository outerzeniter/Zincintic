import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  canPlay,
  CHARGE_PER_TURN,
  endTurn,
  type Move,
  nextMove,
  playCard,
  PLAYER_HEALTH,
  SENTRY,
  startFight,
} from '../game/fight.ts';
import { buildDeck, type Card, type OwnedItems } from '../game/items.ts';
import { Body, Button, HealthBar, Panel, Placeholder, Title } from '../ui/components';
import { Frame } from '../ui/Frame';
import { colors, fonts } from '../ui/theme';

type Props = { room: number; items: OwnedItems; onWin: (parts: number) => void };

export function FightScreen({ room, items, onWin }: Props) {
  const newFight = () => startFight(buildDeck(items), SENTRY, Math.random);
  const [fight, setFight] = useState(newFight);
  const { enemy } = fight;

  if (fight.result === 'won') {
    return (
      <View style={styles.result}>
        <Title>{enemy.name} beaten</Title>
        <Placeholder label="Loot art" height={180} />
        <Body>It dropped {enemy.parts} parts. Use them to upgrade your gear.</Body>
        <Button label="Collect parts" onPress={() => onWin(enemy.parts)} />
      </View>
    );
  }
  if (fight.result === 'lost') {
    return (
      <View style={styles.result}>
        <Title>You had to retreat</Title>
        <Body>The door stays open, so you can try again without another study session.</Body>
        <Body>Tip: save Brace cards for the turn when {enemy.name} uses Overload.</Body>
        <Button label="Try again" onPress={() => setFight(newFight())} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>
          Room {room}: {enemy.name}
        </Title>
        <Placeholder label={`${enemy.name} art`} />
        <Panel>
          <HealthBar label={enemy.name} value={fight.enemyHealth} max={enemy.health} />
          {fight.enemyBlock > 0 && <Body>Blocks the next {fight.enemyBlock} damage.</Body>}
          <Text style={styles.warning}>Next: {describeMove(nextMove(fight))}</Text>
        </Panel>
        <Panel>
          <HealthBar label="You" value={fight.health} max={PLAYER_HEALTH} />
          <Text style={styles.stat}>
            Block {fight.block} · Charge {fight.charge} / {CHARGE_PER_TURN}
          </Text>
        </Panel>
        <View style={styles.hand}>
          {fight.hand.map((card, index) => (
            <CardButton
              key={index}
              card={card}
              disabled={!canPlay(fight, card)}
              onPress={() => setFight(playCard(fight, index, Math.random))}
            />
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label="End turn" onPress={() => setFight(endTurn(fight, Math.random))} />
      </View>
    </View>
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

function describeCard(card: Card) {
  return [
    card.damage && `${card.damage} damage`,
    card.block && `${card.block} block`,
    card.draw && `Draw ${card.draw} cards`,
  ]
    .filter(Boolean)
    .join(', ');
}

function describeMove(move: Move) {
  const effects = [move.damage && `${move.damage} damage`, move.block && `gains ${move.block} block`];
  return `${move.name}, ${effects.filter(Boolean).join(', ')}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 16 },
  result: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  warning: { color: colors.danger, fontFamily: fonts.bold, fontSize: 16 },
  stat: { color: colors.text, fontFamily: fonts.body, fontSize: 15 },
  hand: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { width: '31%' },
  cardFrame: { minHeight: 112, padding: 14, gap: 4 },
  faded: { opacity: 0.4 },
  cardName: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  cardText: { color: colors.text, fontFamily: fonts.body, fontSize: 14 },
  cardCost: { color: colors.accent, fontFamily: fonts.body, fontSize: 13, marginTop: 'auto' },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
});
