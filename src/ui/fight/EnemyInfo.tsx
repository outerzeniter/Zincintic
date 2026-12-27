import { useState } from 'react';

import { gearById } from '../../game/fight/enemyGear.ts';
import { typeById } from '../../game/fight/enemyTypes.ts';
import type { Opponent } from '../../game/fight/fight.ts';
import { roleById } from '../../game/fight/roles.ts';
import { STATUSES } from '../../game/fight/statuses.ts';
import { coloredText } from '../shared/coloredText';
import { Body, Button, Heading, Name, Note, Panel, Title } from '../shared/components';
import { Sheet } from '../shared/Sheet';
import { Reactions } from './Reactions';

/** A button that explains the enemies in the room, their roles, their gear and how statuses react. */
export function EnemyInfo({ opponents }: { opponents: Opponent[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button small kind="secondary" label="Scan" accessibilityLabel="Scan the enemies" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Back to the fight">
        <Title>Enemies here</Title>
        {opponents.map(({ enemy }, index) => {
          const type = typeById(enemy.type);
          const role = roleById(enemy.role);
          const gear = gearById(enemy.gear);
          return (
            <Panel key={index}>
              <Name>{enemy.name}</Name>
              <Body>
                {role.name}. {role.text}
              </Body>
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
                  {coloredText(`Carries: ${gear.name.toLowerCase()}. ${gear.text}`)}
                </Body>
              )}
            </Panel>
          );
        })}
        <Note>Block the whole hit and nothing it carries can reach you.</Note>
        <Heading>When statuses meet</Heading>
        <Reactions />
      </Sheet>
    </>
  );
}
