import { useState } from 'react';

import { gearById } from '../game/enemyGear.ts';
import type { Opponent } from '../game/fight.ts';
import { STATUSES } from '../game/statuses.ts';
import { typeById } from '../game/types.ts';
import { coloredText } from './coloredText';
import { Body, Button, Heading, Name, Note, Panel, Title } from './components';
import { Reactions } from './Reactions';
import { Sheet } from './Sheet';

/** A button that explains the enemies in the room, their gear and how statuses react. */
export function EnemyInfo({ opponents }: { opponents: Opponent[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button small kind="secondary" label="Scan" accessibilityLabel="Scan the enemies" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Back to the fight">
        <Title>Enemies here</Title>
        {opponents.map(({ enemy }, index) => {
          const type = typeById(enemy.type);
          const gear = gearById(enemy.gear);
          return (
            <Panel key={index}>
              <Name>{enemy.name}</Name>
              <Body>
                {coloredText(`${type.name}. ${type.text}`)}
              </Body>
              <Body>
                {coloredText(
                  `${STATUSES[type.weakTo].name} counts double on it. ${STATUSES[type.immune].name} does nothing.`,
                )}
              </Body>
              {gear && (
                <Body>
                  {coloredText(`Carries a ${gear.name.toLowerCase()}. ${gear.text}`)}
                </Body>
              )}
            </Panel>
          );
        })}
        <Note>Block the whole hit and nothing it carries can reach you.</Note>
        <Heading>Who acts when</Heading>
        <Body>
          The numbers show the order enemies act in once your turn ends. Cards with delay or rush change it.
          An enemy that waits only acts after your next turn.
        </Body>
        <Heading>Fog</Heading>
        <Body>
          In big rooms everyone sees 3 tiles far. Out of sight, enemies can't attack you and you can't
          attack them, but they come looking. Artillery fires out of the fog, over any cover.
        </Body>
        <Heading>When statuses meet</Heading>
        <Reactions />
      </Sheet>
    </>
  );
}
