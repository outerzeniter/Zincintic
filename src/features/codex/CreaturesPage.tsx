import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { CREATURE_ART } from '../../art/creatures.ts';
import { circuitById, CIRCUITS } from '../../game/world/circuits.ts';
import { type Creature, CREATURES } from '../../game/world/creatures.ts';
import { AsciiArt } from '../../ui/AsciiArt';
import { Body, Note, Title } from '../../ui/components';
import { DropDown } from '../../ui/DropDown';
import { Sheet } from '../../ui/Sheet';
import { TileGrid, UnknownPicture } from '../../ui/TileGrid';
import { CircuitIcon } from '../study/CircuitIcon';

export function CreaturesPage({ found, startsOpen }: { found: string[]; startsOpen: boolean }) {
  const [viewed, setViewed] = useState<Creature | null>(null);
  return (
    <>
      <Note>
        Scanned {found.length} of {CREATURES.length}
      </Note>
      {CIRCUITS.map((circuit, index) => {
        const members = CREATURES.filter((creature) => creature.circuit === circuit.id);
        return (
          <DropDown
            key={circuit.id}
            title={circuit.name}
            icon={<CircuitIcon id={circuit.id} size={30} />}
            note={`${members.filter(({ id }) => found.includes(id)).length} of ${members.length}`}
            startsOpen={startsOpen && index === 0}
          >
            <TileGrid
              tiles={members.map((creature) =>
                found.includes(creature.id)
                  ? {
                      id: creature.id,
                      name: creature.name,
                      picture: <AsciiArt art={CREATURE_ART[creature.id]} maxFontSize={9} style={styles.tile} />,
                      onPress: () => setViewed(creature),
                    }
                  : { id: creature.id, name: 'Not scanned', picture: <UnknownPicture /> },
              )}
            />
          </DropDown>
        );
      })}
      <Sheet open={viewed !== null} onClose={() => setViewed(null)} closeLabel="Back to the Codex">
        {viewed && (
          <>
            <AsciiArt art={CREATURE_ART[viewed.id]} maxFontSize={18} style={styles.large} />
            <Title>{viewed.name}</Title>
            <Body>{viewed.note}</Body>
            <Note>Lives in the {circuitById(viewed.circuit).name}</Note>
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
