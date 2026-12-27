
import { ENEMY_TYPES } from '../../game/fight/enemyTypes.ts';
import { ROLES } from '../../game/fight/roles.ts';
import { STATUSES } from '../../game/fight/statuses.ts';
import { coloredText } from '../../ui/coloredText';
import { Body, Heading, Name, Note, Panel } from '../../ui/components';
import { Reactions } from '../fight/Reactions';

export function SynthesisPage() {
  return (
    <>
      <Heading>Enemy roles</Heading>
      {ROLES.map(({ id, name, text }) => (
        <Panel key={id}>
          <Name>{name}</Name>
          <Body>{text}</Body>
        </Panel>
      ))}
      <Heading>Enemy types</Heading>
      {ENEMY_TYPES.map(({ id, name, text, weakTo, immune }) => (
        <Panel key={id}>
          <Name>{name}</Name>
          <Body>{coloredText(text)}</Body>
          <Note>
            {coloredText(`${STATUSES[weakTo].name} counts double on it. ${STATUSES[immune].name} does nothing.`)}
          </Note>
        </Panel>
      ))}
      <Heading>When statuses meet</Heading>
      <Reactions />
    </>
  );
}
