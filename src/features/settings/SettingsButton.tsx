import { useState } from 'react';

import app from '../../../app.json';
import { type Settings, VOLUMES } from '../../game/save/settings.ts';
import { ChoiceRow, Heading, Note, Title } from '../../ui/components';
import { IconButton } from '../../ui/IconButton';
import { Sheet } from '../../ui/Sheet';
import { ComputerCode } from './ComputerCode';

const ICON = 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5';

type Props = { settings: Settings; onChange: (changes: Partial<Settings>) => void };

const ON_OFF = [
  { id: 'on', name: 'Show' },
  { id: 'off', name: 'Hide' },
];

/** The sliders icon, and the page of settings it opens. */
export function SettingsButton({ settings, onChange }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon={ICON} label="Settings" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} closeLabel="Close settings">
        <Title>Settings</Title>

        <ComputerCode code={settings.computer} onChange={(computer) => onChange({ computer })} />

        <Heading>Prop effect colors</Heading>
        <ChoiceRow
          label="Prop effect colors"
          options={ON_OFF}
          selected={settings.showPropAreas ? 'on' : 'off'}
          onSelect={(id) => onChange({ showPropAreas: id === 'on' })}
        />
        <Note>Colors the floor that a special prop reaches. When hidden, tap a prop to see its area.</Note>

        <Heading>Movement and damage tiles</Heading>
        <ChoiceRow
          label="Movement and damage tiles"
          options={ON_OFF}
          selected={settings.showTileHints ? 'on' : 'off'}
          onSelect={(id) => onChange({ showTileHints: id === 'on' })}
        />
        <Note>
          Marks the tiles you can step on in yellow, and the ones that get hit next in red. When hidden, you can
          still tap a tile next to you to step there.
        </Note>

        <Heading>Sound effects</Heading>
        <ChoiceRow
          label="Sound effects"
          options={VOLUMES}
          selected={settings.sounds}
          onSelect={(sounds) => onChange({ sounds })}
        />

        <Heading>Music</Heading>
        <ChoiceRow
          label="Music"
          options={VOLUMES}
          selected={settings.music}
          onSelect={(music) => onChange({ music })}
        />
        <Note>Calm music in the menus, and a sound for each Circuit while you study and fight. It plays next to any music of your own.</Note>
        <Note>Zincintic Version {app.expo.version}</Note>
      </Sheet>
    </>
  );
}
