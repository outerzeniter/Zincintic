import { useContext, useState } from 'react';

import { readCode, showCode } from '../../game/study/computerLink.ts';
import { LinkStateContext, type LinkState } from '../../hooks/useComputerLink';
import { Body, Button, Field, Heading, Note, Panel } from '../shared/components';

const STATUS: Record<LinkState, string> = {
  sending: 'Sending the timer…',
  sent: 'Your computer shows the same timer as this phone.',
  failed: "The timer couldn't be sent. Check your internet. It keeps trying while the game is open.",
};

type Props = { code: string | null; onChange: (code: string | null) => void };

/** Connects the desktop app with the code it shows. */
export function ComputerCode({ code, onChange }: Props) {
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const state = useContext(LinkStateContext);

  const connect = () => {
    const read = readCode(typed);
    setWrong(!read);
    if (!read) return;
    setTyped('');
    onChange(read);
  };

  return (
    <>
      <Heading>Timer on your computer</Heading>
      <Panel>
        {code ? (
          <>
            <Body>Connected to {showCode(code)}</Body>
            <Note>{STATUS[state]}</Note>
            <Button small kind="secondary" label="Disconnect" onPress={() => onChange(null)} />
          </>
        ) : (
          <>
            <Body>Type in the code that the Zincintic Timer app shows on your computer.</Body>
            <Field
              label="Code, like K7QF-2MXP"
              value={typed}
              onChangeText={(text) => {
                setTyped(text);
                setWrong(false);
              }}
              onSubmitEditing={connect}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
            />
            {wrong && <Body>That code isn't right. Check it against your computer.</Body>}
            <Button label="Connect" disabled={!typed.trim()} onPress={connect} />
          </>
        )}
        <Note>
          Only the timer is sent, never your name, tasks or subjects. It goes through ntfy.sh, a free message service.
        </Note>
      </Panel>
    </>
  );
}
