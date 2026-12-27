import { StyleSheet, View } from 'react-native';

import type { SessionClass } from '../../game/world/classes.ts';
import { Body, Button, Title } from '../../ui/components';

type Props = {
  won: boolean;
  /** Such as "Room 3". */
  room: string;
  /** The next easier difficulty, if there is one. */
  easier: SessionClass | undefined;
  onSearch: () => void;
  onRetry: () => void;
  onEasier: () => void;
};

/** After a fight: on to what the room holds, or another try. */
export function FightOver({ won, room, easier, onSearch, onRetry, onEasier }: Props) {
  if (won) {
    return (
      <View style={styles.result}>
        <Title>{room} won</Title>
        <Body>The room is quiet. See what it left behind.</Body>
        <Button label="Search the room" onPress={onSearch} />
      </View>
    );
  }
  return (
    <View style={styles.result}>
      <Title>You had to retreat</Title>
      <Body>The door stays open, so you can try again without another study session.</Body>
      <Body>Tip: save your block cards for the turn when an enemy is about to hit hard.</Body>
      <Button label="Try again" onPress={onRetry} />
      {easier && (
        <>
          <Button kind="secondary" label={`Make it ${easier.name} difficulty`} onPress={onEasier} />
          <Body>An easier room holds a quarter fewer cogs.</Body>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  result: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
});
