import { StyleSheet, View } from 'react-native';

import type { Save } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { bountiesFor, TIERS } from '../../game/study/bounties.ts';
import type { Day } from '../../game/study/dates.ts';
import { Body, Button, Heading, Meter, Name, Note, Panel } from '../../ui/components';

type Props = { save: Save; dispatch: (action: Action) => void; today: Day };

export function BountiesPage({ save, dispatch, today }: Props) {
  const bounties = bountiesFor(save.log, today, save.claimed);
  return (
    <>
      <Body>
        You have {save.cogs} cogs. A bounty pays at least what its sessions earned all over
        again, and each of its {TIERS} tiers adds a bigger bonus.
      </Body>
      {(['daily', 'weekly'] as const).map((period) => (
        <View key={period} style={styles.group}>
          <Heading>{period === 'daily' ? 'Today' : 'This week'}</Heading>
          {bounties
            .filter((bounty) => bounty.period === period)
            .map(({ id, text, progress, goal, tier, reward }) => {
              const claimed = save.claimed.includes(id);
              const ready = progress === goal && !claimed;
              return (
                <Panel key={id} highlight={ready}>
                  <Name>{text}</Name>
                  <Meter value={progress} max={goal} />
                  <Note>
                    Tier {tier} of {TIERS}, {progress} of {goal}.{' '}
                    {claimed ? 'All collected.' : `Pays ${reward} cogs.`}
                  </Note>
                  {ready && (
                    <Button
                      small
                      label={`Collect ${reward} cogs`}
                      onPress={() => dispatch({ type: 'claimBounty', id, now: Date.now() })}
                    />
                  )}
                </Panel>
              );
            })}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 14 },
});
