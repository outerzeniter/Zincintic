import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ROOM_ART } from '../../art/rooms.ts';
import { aimOf, canHit, needsEnemy, whyNotHit } from '../../game/fight/aim.ts';
import { openRoom, rewardFor } from '../../game/fight/encounter.ts';
import { nextMove } from '../../game/fight/enemyMoves.ts';
import {
  beatenIn, canPlay, canShoot, CHARGE_PER_TURN, chooseTarget, type Fight, isSeen, SHOT_COST, step, stepCost,
} from '../../game/fight/fight.ts';
import { enemyOrder, isWaiting } from '../../game/fight/order.ts';
import { hasYou } from '../../game/fight/positions.ts';
import { type PlacedProp, propById } from '../../game/fight/props.ts';
import { type Trap, trapTiles } from '../../game/fight/traps.ts';
import { labelsAt } from '../../game/fight/zones.ts';
import { stackCards } from '../../game/items/items.ts';
import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { dayOf } from '../../game/study/dates.ts';
import { classById, type ClassId, easierClass } from '../../game/world/classes.ts';
import { playSound } from '../../sound/player';
import { useLoop } from '../../sound/useLoop';
import { AsciiArt } from '../../ui/AsciiArt';
import { coloredText } from '../../ui/coloredText';
import { Button, Title } from '../../ui/components';
import { FadeToBlack } from '../../ui/FadeToBlack';
import { Frame } from '../../ui/Frame';
import { GameCard } from '../../ui/items/GameCard';
import { colors, fonts } from '../../ui/theme';
import { SettingsButton } from '../settings/SettingsButton';
import { BreakTimer } from '../study/BreakTimer';
import { Backpack } from './Backpack';
import { Battlefield, describeTrap } from './Battlefield';
import { EnemyBox } from './EnemyBox';
import { EnemyInfo } from './EnemyInfo';
import { FightOver } from './FightOver';
import { HealthBar } from './HealthBar';
import { HowToFight } from './HowToFight';
import { offScreen } from './perspective';
import { StatusLine } from './StatusLine';
import { useBattle } from './useBattle';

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
  const [chosen, setSelected] = useState<PlacedProp | Trap | null>(null);
  // It may have been picked up or gone off since.
  const selected = [...fight.props, ...fight.traps].find((thing) => thing === chosen) ?? null;
  const selectedProp = selected && 'id' in selected ? selected : null;
  /** The trap card you are putting down, by its place in your hand. */
  const [holding, setHolding] = useState<number | null>(null);
  const held = holding === null || enemiesMoving ? undefined : fight.hand[holding];
  const placing = held?.trap && canPlay(fight, held) ? trapTiles(fight) : [];
  const play = (index: number) => {
    if (!fight.hand[index].trap) {
      setHolding(null);
      return battle.playCard(index);
    }
    playSound('toggle');
    setSelected(null);
    setHolding(index === holding ? null : index);
  };
  const target = (index: number) => !enemiesMoving && battle.set(chooseTarget(fight, index));
  const order = enemyOrder(fight);
  // Artillery gives itself away by firing, even when you can't see it.
  const known = order.filter((index) => hasYou(fight, fight.opponents[index]));
  const arrived = fight.arrivedOn === fight.turn && !selected ? fight.opponents.findLast(({ enemy }) => enemy.rank)?.enemy : undefined;
  useLoop(fight.arrivedOn === null ? save.circuit : 'boss');
  const room = `Room ${save.room + 1}`;

  if (battle.over && fight.result !== 'fighting') {
    return (
      <FightOver
        won={fight.result === 'won'}
        room={room}
        easier={easierClass(classId)}
        onSearch={() => dispatch({ type: 'winFight', reward: rewardFor(save, today, Math.random)! })}
        onRetry={() => battle.set(newFight())}
        onEasier={() => dispatch({ type: 'makeEasier' })}
      />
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
            <Text style={styles.class}>
              {classById(classId).name}
              {`\nBeaten ${beatenIn(fight)} of ${fight.opponents.length}`}
              {/* On a line of its own, so the buttons fit next to it. */}
              {fight.coming && `\n${fight.coming.rank === 'boss' ? 'Boss' : 'Mini-boss'} next`}
            </Text>
            <BreakTimer endsAt={save.breakEndsAt} />
          </View>
          <View style={styles.topRight}>
            <HowToFight />
            <EnemyInfo opponents={fight.opponents} />
            <SettingsButton
              settings={save.settings}
              onChange={(changes) => dispatch({ type: 'changeSettings', changes })}
            />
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
              outOfReach={REASONS[whyNotHit(fight, fight.reach, fight.opponents[index]) ?? 'none']}
              zone={labelsAt(fight, fight.opponents[index].tile)}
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
          settings={save.settings}
          selected={selected}
          placing={placing}
          onPlace={(tile) => {
            setHolding(null);
            battle.playCard(holding!, tile);
          }}
          disabled={enemiesMoving}
          onStep={(tile) => battle.set(step(fight, tile, Math.random))}
          onTarget={target}
          onSelect={(prop) => setSelected(prop === selected ? null : prop)}
        />
      </View>

      <View style={styles.controls}>
        {fight.result !== 'fighting' ? (
          <Text style={styles.arrival} accessibilityLiveRegion="polite">
            {fight.result === 'won' ? describeWin(fight) : 'You are down.'}
          </Text>
        ) : arrived ? (
          <Text style={styles.arrival} accessibilityLiveRegion="polite">
            {arrived.name} steps in! You catch your breath and act first.
          </Text>
        ) : placing.length > 0 ? (
          <View style={styles.placing}>
            <Text style={[styles.arrival, styles.grow]} accessibilityLiveRegion="polite">
              Tap an orange tile to put down {held!.name}. It goes off when an enemy comes near.
            </Text>
            <Button small kind="secondary" label="Cancel" onPress={() => setHolding(null)} />
          </View>
        ) : selected ? (
          <Text style={styles.tip}>
            {selectedProp ? (
              <>
                {propById(selectedProp.id).name}: {coloredText(propById(selectedProp.id).text)}
              </>
            ) : (
              coloredText(describeTrap(selected as Trap))
            )}
          </Text>
        ) : (
          <Tip fight={fight} />
        )}
        <Frame
          color={PLAYER_COLOR}
          fill={PLAYER_FILL}
          glitching="lightly"
          style={styles.player}
          header={
            <View style={styles.playerHeader} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <Text style={styles.playerText}>You</Text>
              <Text style={styles.playerText}>
                {fight.block > 0 && `+${fight.block} block   `}
                {fight.health}/{fight.maxHealth}
              </Text>
            </View>
          }
        >
          <HealthBar bare name="You" health={fight.health} max={fight.maxHealth} block={fight.block} />
          <StatusLine statuses={fight.statuses} place={labelsAt(fight, fight.tile)} reactions={fight.reactions} />
        </Frame>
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
              onPress={() => play(index)}
            />
          ))}
        </ScrollView>
        <View style={styles.actions}>
          <View accessible accessibilityLabel={`Charge ${fight.charge} of ${CHARGE_PER_TURN}, ${stepCost(fight) === 0 ? 'free step' : `a step costs ${stepCost(fight)}`}`}>
            <Text style={styles.chargeName}>
              Charge{' '}
              <Text style={styles.charge}>
                {fight.charge}/{CHARGE_PER_TURN}
              </Text>
            </Text>
            <Text style={styles.stepCost}>{stepCost(fight) === 0 ? 'Free step' : `Step costs ${stepCost(fight)}`}</Text>
          </View>
          {selectedProp && propById(selectedProp.id).blast && (
            <View style={styles.grow}>
              <Button
                kind="secondary"
                label={`Shoot it (${SHOT_COST})`}
                accessibilityLabel={`Shoot the ${propById(selectedProp.id).name} for ${SHOT_COST} charge`}
                disabled={enemiesMoving || !canShoot(fight, selectedProp)}
                onPress={() => battle.shoot(selectedProp)}
              />
            </View>
          )}
          <View style={styles.grow}>
            <Button
              label="End turn"
              disabled={enemiesMoving || fight.result !== 'fighting'}
              onPress={() => {
                setHolding(null);
                battle.endTurn();
              }}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const describeWin = ({ opponents }: Fight) =>
  opponents.length === 1 ? `${opponents[0].enemy.name} is beaten.` : `All ${opponents.length} enemies are beaten.`;

/** Shown on an enemy that your weapon can't hit from here. The fog already says so itself. */
const REASONS = { far: 'Out of reach', blocked: 'Behind a prop', fog: null, none: null };

/** One short hint at a time: why you can't attack, or how to play during the first turns. */
function Tip({ fight }: { fight: Fight }) {
  const text = tipFor(fight);
  return text && <Text style={styles.tip}>{text}</Text>;
}

function tipFor(fight: Fight) {
  const { turn, slick, sight, reach, hand, opponents } = fight;
  const seen = opponents.filter((opponent) => isSeen(fight, opponent));
  const stuck = hand.some((card) => card.reach === reach && needsEnemy(card) && aimOf(fight, card) === undefined);
  if (seen.length > 0 && stuck && !seen.some((opponent) => canHit(fight, reach, opponent))) {
    return reach === 'far' ? BLOCKED_TIP : slick ? SLIDE_CLOSER_TIP : CLOSER_TIP;
  }
  if (turn > 2) return null;
  if (sight !== null && turn === 1) return FOG_TIP;
  return slick ? SLICK_TIP : STEP_TIP;
}

const CLOSER_TIP = 'Too far to hit anyone. Step closer: tap a dashed yellow tile.';
const SLIDE_CLOSER_TIP = 'Too far to hit anyone. Slide closer: you stop as soon as an enemy is in reach.';
const BLOCKED_TIP = 'A prop is in the way of every shot. Step aside, or shoot it if it can blow up.';

const FOG_TIP = "Enemies in the fog can't attack you, unless they are artillery.";
const STEP_TIP = 'Red tiles get hit next. New here? Tap the ? above.';
const SLICK_TIP = 'Slick floor: tap a dotted path and you slide until something stops you.';

/** The same as your picture in the room. */
const PLAYER_COLOR = '#e8fbff';
const PLAYER_FILL = '#0e2027';

/** Bright enough to see the room, dim enough that the enemies stand out. */
const BACKGROUND = '#176e2d';

const styles = StyleSheet.create({
  screen: { flexGrow: 1 },
  room: { flexGrow: 1 },
  // Its lower half is behind the floor.
  background: { ...StyleSheet.absoluteFill, bottom: 110, justifyContent: 'flex-end' },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    rowGap: 6,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  topRight: { flexDirection: 'row', marginLeft: 'auto', alignItems: 'center', gap: 8 },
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
  inFog: { alignSelf: 'center', color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  controls: {
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
  },
  arrival: { color: colors.accent, fontFamily: fonts.bold, fontSize: 15, lineHeight: 19 },
  placing: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tip: { color: colors.muted, fontFamily: fonts.body, fontSize: 14, lineHeight: 18 },
  player: { gap: 8, paddingHorizontal: 16, paddingTop: 7, paddingBottom: 13 },
  playerHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 6, paddingBottom: 3 },
  playerText: { color: colors.background, fontFamily: fonts.bold, fontSize: 15 },
  chargeName: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  charge: { color: colors.accent, fontFamily: fonts.heading, fontSize: 20 },
  stepCost: { color: colors.muted, fontFamily: fonts.body, fontSize: 13 },
  handRow: { flexGrow: 0, marginHorizontal: -20 },
  hand: { gap: 10, paddingHorizontal: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
});
