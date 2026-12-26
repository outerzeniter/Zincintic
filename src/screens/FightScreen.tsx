import { type ComponentProps, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TINTS } from '../art/art.ts';
import { ENEMY_ART } from '../art/enemies.ts';
import { ROOM_ART } from '../art/rooms.ts';
import { circuitById } from '../game/circuits.ts';
import { classById, type ClassId, easierClass } from '../game/classes.ts';
import { dayOf } from '../game/dates.ts';
import { openRoom, rewardFor } from '../game/encounter.ts';
import { describeMove, type Move } from '../game/enemies.ts';
import {
  canPlay,
  canStep,
  chooseTarget,
  CHARGE_PER_TURN,
  nextMove,
  type Opponent,
  type Side,
  step,
  STEP_COST,
} from '../game/fight.ts';
import { gearById } from '../game/enemyGear.ts';
import { stackCards } from '../game/items.ts';
import type { Action, Save } from '../game/save.ts';
import { statusLabels, type Statuses } from '../game/statuses.ts';
import { type EnemyType, typeById } from '../game/types.ts';
import { AsciiArt } from '../ui/AsciiArt';
import { Backpack } from '../ui/Backpack';
import { Fighter } from '../ui/BattleEffect';
import { BreakTimer } from '../ui/BreakTimer';
import { coloredText } from '../ui/coloredText';
import { Body, Button, Title } from '../ui/components';
import { EnemyInfo } from '../ui/EnemyInfo';
import { FadeToBlack } from '../ui/FadeToBlack';
import { Frame } from '../ui/Frame';
import { GameCard } from '../ui/GameCard';
import { HealthBar } from '../ui/HealthBar';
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
        <View style={styles.enemies}>
          {fight.opponents.map((opponent, index) => (
            <EnemyView
              key={index}
              index={index}
              opponent={opponent}
              // While it moves, it shows what it is doing instead of what comes next.
              move={(playing?.scene.actor === index && playing.move) || nextMove(fight, opponent)}
              playing={playing}
              playerSide={fight.side}
              targeted={index === fight.target}
              onPress={() => !enemiesMoving && battle.set(chooseTarget(fight, index))}
            />
          ))}
        </View>
      </View>

      <View style={styles.controls}>
        <Fighter body="you" playing={playing}>
          <View style={styles.player}>
            <HealthBar name="You" health={fight.health} max={fight.maxHealth} block={fight.block} />
            <Text style={styles.charge}>
              Charge {fight.charge} / {CHARGE_PER_TURN}
            </Text>
            <StatusLine statuses={fight.statuses} reactions={fight.reactions} />
          </View>
        </Fighter>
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
              disabled={enemiesMoving || !canPlay(fight, card)}
              onPress={() => battle.playCard(index)}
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
                disabled={enemiesMoving || !canStep(fight)}
                onPress={() => battle.set(step(fight))}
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

const otherSide = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/** Bright enough to see the room, dim enough that the enemies stand out. */
const BACKGROUND = '#1d8f3a';

/** Dims the room art behind an enemy so the two drawings don't run together. */
const BEHIND_ENEMY = 'rgba(5, 10, 6, 0.6)';

/** Each type has the color of what it does. Machines are plain metal. */
const TYPE_COLORS: Record<EnemyType, string> = {
  machine: '#b9c7c0',
  thermal: TINTS.hot,
  cryo: TINTS.cold,
  toxic: TINTS.poison,
  volt: TINTS.shock,
  void: TINTS.void,
};

type EnemyProps = {
  index: number;
  opponent: Opponent;
  move: Move;
  /** Where the player stands on slick floors, or null on normal ones. */
  playerSide: Side | null;
  targeted: boolean;
  playing: ComponentProps<typeof Fighter>['playing'];
  onPress: () => void;
};

function EnemyView({ index, opponent, move, playerSide, targeted, playing, onPress }: EnemyProps) {
  const { enemy, health, block, statuses, reactions, aim } = opponent;
  const beaten = health === 0;
  const typeColor = TYPE_COLORS[enemy.type];
  const kind = [typeById(enemy.type).name, gearById(enemy.gear)?.name].filter(Boolean).join(' + ');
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
      <Frame color={typeColor} glitching={targeted} style={styles.box}>
        <View style={[styles.kindBar, { backgroundColor: typeColor }]}>
          <Text style={styles.kind}>{kind}</Text>
        </View>
        <HealthBar name={enemy.name} health={health} max={enemy.health} block={block} />
        <Text style={styles.move}>
          {beaten ? 'Beaten' : <MoveText move={move} />}
          {!beaten && aimed && `\n${aimed}`}
        </Text>
        {!beaten && <StatusLine statuses={statuses} reactions={reactions} />}
      </Frame>
      <Fighter body={index} playing={playing} style={styles.fighter}>
        <Frame
          color={targeted ? colors.accent : 'transparent'}
          fill={BEHIND_ENEMY}
          glitching={targeted}
          style={styles.enemyFrame}
        >
          <AsciiArt
            art={ENEMY_ART[enemy.id]}
            animated={!beaten}
            color={targeted ? colors.accent : colors.heading}
            style={styles.enemyArt}
          />
        </Frame>
      </Fighter>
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
  enemy: { flex: 1, maxWidth: 260, gap: 6 },
  enemyFrame: { flexGrow: 1, padding: 10 },
  enemyArt: { flexGrow: 1, minHeight: 90 },
  fighter: { flexGrow: 1 },
  box: { paddingHorizontal: 8, paddingBottom: 8, paddingTop: 6, gap: 4 },
  kindBar: { paddingHorizontal: 6, paddingVertical: 1 },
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
  player: { gap: 6 },
  charge: { color: colors.accent, fontFamily: fonts.bold, fontSize: 15 },
  handRow: { flexGrow: 0, marginHorizontal: -20 },
  hand: { gap: 10, paddingHorizontal: 20 },
  faded: { opacity: 0.4 },
  actions: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
