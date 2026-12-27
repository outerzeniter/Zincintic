import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { rewardFor } from '../game/fight/encounter.ts';
import { ENEMIES } from '../game/fight/enemies.ts';
import { BOSSES } from '../game/fight/enemyList/bosses.ts';
import { MINI_BOSSES } from '../game/fight/enemyList/miniBosses.ts';
import { NEW_SAVE, type Save } from '../game/save/save.ts';
import { update } from '../game/save/update.ts';
import { dayOf } from '../game/study/dates.ts';
import { CIRCUITS, circuitById, type CircuitId, guards, lastGuard } from '../game/world/circuits.ts';
import { CLASSES, type ClassId } from '../game/world/classes.ts';
import { Body, Button, ChoiceRow, Heading, Note, Stepper, Title } from '../ui/shared/components';
import { Sheet } from '../ui/shared/Sheet';
import { fonts } from '../ui/shared/theme';
import {
  finishTimer, giveParts, leaveFight, logSession, openRoomNow, resetBounties, unlockEverything, upgradeEverything,
} from './cheats.ts';

type Props = { save: Save; replace: (save: Save) => void };

/** A button on every screen that opens the debug tools. Only built into Zincintic Dev. */
export function DevMenu({ save, replace }: Props) {
  const { top } = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { door, session } = save;

  /** For changes to another screen, so the result is visible right away. */
  const go = (next: Save) => {
    replace(next);
    setOpen(false);
  };
  const win = () => {
    const reward = rewardFor(save, dayOf(Date.now()), Math.random);
    if (reward) go(update(save, { type: 'winFight', reward }));
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dev menu"
        hitSlop={8}
        onPress={() => setOpen(true)}
        // Taps on the phone's status bar don't reach the app.
        style={[styles.button, { top: top + 2 }]}
      >
        <Text style={styles.buttonText}>DEV</Text>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Back to the game">
        <Title>Dev Mode</Title>
        <Note>
          {save.parts} parts, {Object.keys(save.items).length} items, door {door.state}
          {session && ', timer running'}
        </Note>

        <Heading>Unlock</Heading>
        <Button label="Unlock everything" onPress={() => replace(unlockEverything(save))} />
        <Button kind="secondary" label="Fully upgrade my items" onPress={() => replace(upgradeEverything(save))} />
        <Button kind="secondary" label="Fill up parts" onPress={() => replace(giveParts(save))} />

        <Heading>Right now</Heading>
        <Button
          kind="secondary"
          label="Finish the timer"
          disabled={!session}
          onPress={() => go(finishTimer(save, Date.now()))}
        />
        <Button kind="secondary" label="Win this fight" disabled={door.state !== 'open'} onPress={win} />
        <Button
          kind="secondary"
          label="Leave this room"
          disabled={door.state === 'locked'}
          onPress={() => go(leaveFight(save))}
        />

        <RoomPicker save={save} onOpen={go} />

        <Heading>Bounties and log</Heading>
        <View style={styles.row}>
          {[25, 60, 300].map((minutes) => (
            <Button
              key={minutes}
              small
              kind="secondary"
              label={`Log ${minutes} min`}
              onPress={() => replace(logSession(save, minutes, Date.now()))}
            />
          ))}
        </View>
        <Button kind="secondary" label="Make bounties collectable again" onPress={() => replace(resetBounties(save))} />

        <Heading>Start over</Heading>
        {resetting ? (
          <>
            <Body>This erases everything in Zincintic Dev. Your normal game isn't touched.</Body>
            <Button
              label="Erase it"
              onPress={() => {
                setResetting(false);
                go(NEW_SAVE);
              }}
            />
            <Button kind="secondary" label="Keep it" onPress={() => setResetting(false)} />
          </>
        ) : (
          <Button kind="secondary" label="Erase this save" onPress={() => setResetting(true)} />
        )}
      </Sheet>
    </>
  );
}

function RoomPicker({ save, onOpen }: { save: Save; onOpen: (save: Save) => void }) {
  const [circuitId, setCircuit] = useState<CircuitId>(save.circuit);
  const [room, setRoom] = useState(0);
  const [classId, setClass] = useState<ClassId>('charge');
  const [group, setGroup] = useState(0);
  const [bossIndex, setBossIndex] = useState(0);
  const circuit = circuitById(circuitId);
  const { rooms } = circuit;
  const groups = 1 + (rooms[room].others?.length ?? 0);
  const seed = group + groups * bossIndex;
  const boss = lastGuard(circuit, { room, classId, seed });
  const { guard } = rooms[room];
  const bosses = guard ? (guard === 'boss' ? BOSSES : MINI_BOSSES)[circuitId].length : 0;
  const enemies = guards(circuit, { room, classId, seed }).map((id) => ENEMIES[id].name);

  return (
    <>
      <Heading>Open any room</Heading>
      <ChoiceRow
        label="Dev circuit"
        options={CIRCUITS}
        selected={circuitId}
        onSelect={(id) => {
          setCircuit(id);
          setRoom(0);
          setGroup(0);
          setBossIndex(0);
        }}
      />
      <Stepper
        label="Room"
        value={`${room + 1} of ${rooms.length}`}
        canGoDown={room > 0}
        canGoUp={room < rooms.length - 1}
        onStep={(by) => {
          setRoom(room + by);
          setGroup(0);
          setBossIndex(0);
        }}
      />
      <ChoiceRow label="Dev difficulty" options={CLASSES} selected={classId} onSelect={setClass} />
      <Stepper
        label="Enemies"
        value={enemies.join(', ')}
        canGoDown={group > 0}
        canGoUp={group < groups - 1}
        onStep={(by) => setGroup(group + by)}
      />
      {boss && (
        <Stepper
          label={boss.rank === 'boss' ? 'Boss' : 'Mini-boss'}
          value={boss.name}
          canGoDown={bossIndex > 0}
          canGoUp={bossIndex < bosses - 1}
          onStep={(by) => setBossIndex(bossIndex + by)}
        />
      )}
      <Button
        label="Fight here"
        onPress={() => onOpen(openRoomNow(save, circuitId, room, classId, seed))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    left: '50%',
    marginLeft: -26,
    width: 52,
    paddingVertical: 3,
    alignItems: 'center',
    backgroundColor: '#ff2fa0',
  },
  buttonText: { color: '#000000', fontFamily: fonts.bold, fontSize: 13 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
