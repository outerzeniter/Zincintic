import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press } from '../shared/Press';

import { isAttack } from '../../game/fight/fight.ts';
import { type Card, describeCard } from '../../game/items/items.ts';
import { coloredText } from '../shared/coloredText';
import { Frame } from '../shared/Frame';
import { colors, fonts } from '../shared/theme';
import { EffectIcons } from './EffectIcon';
import { ItemArt } from './ItemArt';

/** The size of every card in the game. Short phones get smaller ones, so the enemies still fit. */
const SIZE = { width: 146, height: 216 };
const SMALL_SIZE = { width: 132, height: 166 };
const SHORT_SCREEN = 740;
/** How far each card in a stack sticks out behind the one before it. */
const STACK_STEP = 6;
const MOST_BEHIND = 2;
const SPARE = MOST_BEHIND * STACK_STEP;

type Props = {
  card: Card;
  /** How many of this card there are. */
  count: number;
  disabled?: boolean;
  /** You stand at the distance it is made for. */
  boosted?: boolean;
  /** Leave out for a card that is only shown. */
  onPress?: () => void;
};

export function GameCard({ card, count, disabled = false, boosted = false, onPress }: Props) {
  const size = useWindowDimensions().height < SHORT_SCREEN ? SMALL_SIZE : SIZE;
  const cardSize = [
    styles.card,
    { width: size.width + SPARE, height: size.height + SPARE },
  ];
  const isBoosted = boosted && isAttack(card);
  const behind = Math.min(MOST_BEHIND, count - 1);
  const face = (
    <>
      {Array.from({ length: behind }, (_, index) => {
        const shift = (behind - index) * STACK_STEP;
        return (
          <Frame
            key={index}
            color={colors.heading}
            glitching={!!onPress && !disabled && 'lightly'}
            style={[styles.behind, size, { left: shift, top: -shift }]}
          />
        );
      })}
      <Frame
        color={isAttack(card) ? colors.accent : colors.heading}
        fill={colors.panel}
        glitching={!!onPress && !disabled}
        style={[styles.face, size]}
      >
        <View style={styles.top}>
          <View style={styles.cost}>
            <Text style={styles.costText}>{card.cost}</Text>
          </View>
          <Text style={styles.name} numberOfLines={2}>
            {card.name}
          </Text>
        </View>
        <View style={styles.picture}>
          <EffectIcons effects={card.effects} />
          {card.item && <ItemArt id={card.item} maxFontSize={11} style={styles.art} />}
        </View>
        <Text style={styles.text}>{coloredText(describeCard(card))}</Text>
        <View style={styles.bottom}>
          <Text style={[styles.kind, isBoosted && styles.boosted]}>
            {kindOf(card)}
            {isBoosted && ' +25%'}
          </Text>
          {count > 1 && <Text style={styles.count}>× {count}</Text>}
        </View>
      </Frame>
    </>
  );

  const label = `${card.name}, costs ${card.cost}, ${describeCard(card)}${count > 1 ? `, ${count} of them` : ''}`;
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={cardSize}>
        {face}
      </View>
    );
  }
  return (
    <Press sound={null}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [cardSize, disabled && styles.faded, pressed && styles.pressed]}
    >
      {face}
    </Press>
  );
}

function kindOf(card: Card) {
  if (card.trap) return 'Trap';
  if (!isAttack(card)) return 'Support';
  return card.reach === 'close' ? 'Close' : card.reach === 'far' ? 'Ranged' : 'Attack';
}

const styles = StyleSheet.create({
  card: { paddingTop: SPARE },
  faded: { opacity: 0.4 },
  pressed: { transform: [{ translateY: -6 }] },
  behind: { position: 'absolute', marginTop: SPARE },
  face: { padding: 10, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  cost: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.accentFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  costText: { color: colors.accent, fontFamily: fonts.heading, fontSize: 16 },
  name: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: 15, lineHeight: 18 },
  picture: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
    padding: 5,
    gap: 4,
  },
  art: { flex: 1 },
  text: { color: colors.text, fontFamily: fonts.body, fontSize: 14, lineHeight: 18 },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 22,
  },
  kind: { color: colors.muted, fontFamily: fonts.body, fontSize: 13 },
  boosted: { color: colors.accent, fontFamily: fonts.bold },
  count: { color: colors.accent, fontFamily: fonts.heading, fontSize: 18 },
});
