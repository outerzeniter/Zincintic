import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { ENEMY_ART } from '../../art/enemies/index.ts';
import { describeMove, ENEMIES, type Enemy } from '../../game/fight/enemies.ts';
import { ENEMY_TYPES, typeById } from '../../game/fight/enemyTypes.ts';
import { roleById } from '../../game/fight/roles.ts';
import { AsciiArt } from '../../ui/AsciiArt';
import { coloredText } from '../../ui/coloredText';
import { Body, Heading, Note, Title } from '../../ui/components';
import { DropDown } from '../../ui/DropDown';
import { Sheet } from '../../ui/Sheet';
import { TileGrid, UnknownPicture } from '../../ui/TileGrid';

const ENEMY_GROUPS: { id: string; name: string; has: (enemy: Enemy) => boolean }[] = [
  ...ENEMY_TYPES.map(({ id, name }) => ({ id, name, has: ({ type, rank }: Enemy) => type === id && !rank })),
  { id: 'mini', name: 'Mini-bosses', has: ({ rank }) => rank === 'mini' },
  { id: 'boss', name: 'Bosses', has: ({ rank }) => rank === 'boss' },
];

export function EnemiesPage({ beaten, startsOpen }: { beaten: string[]; startsOpen: boolean }) {
  const [viewed, setViewed] = useState<Enemy | null>(null);
  const enemies = Object.values(ENEMIES);
  return (
    <>
      <Note>
        Beaten {enemies.filter(({ id }) => beaten.includes(id)).length} of {enemies.length}
      </Note>
      {ENEMY_GROUPS.map(({ id, name, has }, index) => {
        const members = enemies.filter(has);
        return (
          <DropDown
            key={id}
            title={name}
            note={`${members.filter((enemy) => beaten.includes(enemy.id)).length} of ${members.length}`}
            startsOpen={startsOpen && index === 0}
          >
            <TileGrid
              tiles={members.map((enemy) =>
                beaten.includes(enemy.id)
                  ? {
                      id: enemy.id,
                      name: enemy.name,
                      picture: <AsciiArt art={ENEMY_ART[enemy.id]} animated={false} maxFontSize={8} style={styles.tile} />,
                      onPress: () => setViewed(enemy),
                    }
                  : { id: enemy.id, name: 'Not beaten', picture: <UnknownPicture /> },
              )}
            />
          </DropDown>
        );
      })}
      <Sheet open={viewed !== null} onClose={() => setViewed(null)} closeLabel="Back to the Codex">
        {viewed && (
          <>
            <AsciiArt art={ENEMY_ART[viewed.id]} style={styles.large} />
            <Title>{viewed.name}</Title>
            <Body>
              {roleById(viewed.role).name}, {typeById(viewed.type).name}, {viewed.health} health.
            </Body>
            <Body>{roleById(viewed.role).text}</Body>
            <Body>{coloredText(typeById(viewed.type).text)}</Body>
            <Heading>Moves</Heading>
            {viewed.moves.map((move) => (
              <Body key={move.name}>{describeMove(move)}</Body>
            ))}
            {viewed.rage && (
              <>
                <Heading>Below half health</Heading>
                {viewed.rage.map((move) => (
                  <Body key={move.name}>{describeMove(move)}</Body>
                ))}
              </>
            )}
          </>
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1 },
  large: { height: 230 },
});
