import { STATUSES } from '../../game/fight/statuses.ts';
import { REACTIONS } from '../../game/fight/synthesis.ts';
import { coloredText } from '../shared/coloredText';
import { Body, Name, Note, Panel } from '../shared/components';

/** The list of what happens when two statuses are on the same body. */
export function Reactions() {
  return (
    <>
      <Body>Two statuses on the same enemy react and are used up. The same goes for you.</Body>
      {REACTIONS.map(({ name, of, text }) => (
        <Panel key={name}>
          <Name>{name}</Name>
          <Note>{coloredText(of.map((id) => STATUSES[id].name).join(' + '))}</Note>
          <Body>{coloredText(text)}</Body>
        </Panel>
      ))}
    </>
  );
}
