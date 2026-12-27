import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import { ROLES } from '../../game/fight/roles.ts';
import { Body, Button, Heading, Note, Title } from '../../ui/components';
import { Sheet } from '../../ui/Sheet';
import { FloorTile, FOG_SHADES, type Look } from './FloorTile';
import type { Floor } from './perspective';

const PLAIN: Look = { fog: null, danger: false, struck: false, blast: false, glow: null, crossed: false, edge: null };

const TILES: { name: string; look: Partial<Look>; text: string }[] = [
  {
    name: 'Red',
    look: { danger: true },
    text: 'Gets hit when the enemies act. Step off it, or play block cards to soften the hit.',
  },
  {
    name: 'Dashed yellow',
    look: { edge: 'step' },
    text: 'You can step here. Tap it. Next to End turn you see if it is free or costs 1 charge.',
  },
  {
    name: 'Red with dashed yellow',
    look: { danger: true, edge: 'step' },
    text: 'You can step here, but it gets hit too.',
  },
  {
    name: 'Dotted yellow',
    look: { crossed: true },
    text: 'On slick floors you slide across these until something stops you. Tap any of them to go that way.',
  },
  {
    name: 'Dashed orange',
    look: { edge: 'place' },
    text: 'The trap you are holding can go here.',
  },
  { name: 'Solid yellow', look: { edge: 'target' }, text: 'Your target. Tap another enemy to aim at that one.' },
  { name: 'White', look: { edge: 'you' }, text: 'You.' },
  {
    name: 'Tinted',
    look: { glow: 'cold' },
    text: 'A special prop reaches here, and what it does counts for you and for enemies. Tap the prop to read it.',
  },
  {
    name: 'Gray',
    look: { fog: FOG_SHADES[2] },
    text:
      "Fog, in big rooms. Everyone sees 4 tiles far. Enemies in the fog can't attack you and you can't attack " +
      'them, but they come looking. Only artillery fires out of it.',
  },
];

const TURN = [
  'You get 3 charge and 5 cards. The number on a card is the charge it costs.',
  'Look at the red tiles and at what each enemy does next.',
  'Step, attack and block in any order. You get 1 free step each turn, or 2 with a melee weapon.',
  'End your turn. The enemies act in the order of their numbers. One that waits acts after your next turn.',
  'Beat them all to win the room. In some rooms a boss or mini-boss steps in after that.',
];

const LOOP = [
  'Study with the timer. That opens the next door. The longer you study, the harder the room and the more it holds.',
  'Win the fight behind the door.',
  'Take the cogs and items it leaves behind.',
  'Upgrade and swap your gear, because your gear decides which cards you draw.',
  'Study for the next room. Beat the boss to open the next Circuit.',
];

/** A button that explains the tiles, a turn and what the game is about. */
export function HowToFight() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button small kind="secondary" label="?" accessibilityLabel="How to play" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Back to the fight">
        <Title>How to play</Title>
        <Heading>The tiles</Heading>
        {TILES.map(({ name, look, text }) => (
          <View key={name} style={styles.row}>
            <Swatch look={{ ...PLAIN, ...look }} />
            <View style={styles.text}>
              <Note>{name}</Note>
              <Body>{text}</Body>
            </View>
          </View>
        ))}
        <Heading>A turn</Heading>
        <Steps steps={TURN} />
        <Heading>Reach</Heading>
        <Body>
          Melee weapons only hit enemies next to you. Spears, flails and whips get 2 tiles far. On slick floors, you
          stop as soon as an enemy is close enough to hit.
        </Body>
        <Body>
          Bows, blasters and staffs hit any enemy you can see, as long as no solid prop stands on the straight line
          to it. Step aside, or shoot the prop if it can blow up. Drones fly over everything.
        </Body>
        <Heading>Enemy roles</Heading>
        {ROLES.map(({ id, name, text }) => (
          <Body key={id}>
            {name}: {text}
          </Body>
        ))}
        <Heading>Enemy tricks</Heading>
        <Body>
          Some enemies hook you closer, push you away, leap next to you, drain your charge or drop a prop beside
          you. Their next move says so before they do it.
        </Body>
        <Heading>Bosses</Heading>
        <Body>
          A mini-boss guards every second or third room, and a boss waits at the end of each Circuit. They step in
          once everyone else is beaten. You get back a quarter of your health and act first.
        </Body>
        <Body>
          Below half health, a boss is enraged and attacks in new ways. Watch the red tiles: some attacks hit every
          other tile, and some hit everything around you but not the tile you are on.
        </Body>
        <Heading>Props</Heading>
        <Body>
          Behind a crate, shots do half damage until it breaks. It doesn't help against melee or artillery. Tanks
          and cells blow up when they are hit. Tap one to shoot it yourself.
        </Body>
        <Body>
          Each Circuit also has 2 special props that you find nowhere else. Fight next to the ones that help you,
          and lure enemies to the ones that hurt.
        </Body>
        <Heading>Traps</Heading>
        <Body>
          Play a trap card, then tap a tile up to 3 away. When you end your turn, or when an enemy comes near, it
          hits every enemy in reach. It never hurts you. Put it where they will be.
        </Body>
        <Heading>Why you fight</Heading>
        <Steps steps={LOOP} />
      </Sheet>
    </>
  );
}

const SWATCH: Floor = {
  width: 62,
  top: 4,
  height: 38,
  corner: { column: 0, row: 0 },
  view: { columns: 1, rows: 1 },
};

/** A tile that looks just like the ones in the room. */
function Swatch({ look }: { look: Look }) {
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={SWATCH.width} height={SWATCH.top + SWATCH.height + 4}>
        <FloorTile floor={SWATCH} tile={{ column: 0, row: 0 }} look={look} />
      </Svg>
    </View>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return steps.map((step, index) => (
    <Body key={step}>
      {index + 1}. {step}
    </Body>
  ));
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, gap: 2 },
});
