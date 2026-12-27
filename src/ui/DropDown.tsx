import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Frame } from './Frame';
import { Press } from './Press';
import { colors, fonts } from './theme';

type Props = {
  title: string;
  /** Shown on the right, such as "3 of 5". */
  note?: string;
  icon?: ReactNode;
  startsOpen?: boolean;
  children: ReactNode;
};

/** A section that opens and closes when its heading is tapped. */
export function DropDown({ title, note, icon, startsOpen = false, children }: Props) {
  const [open, setOpen] = useState(startsOpen);
  return (
    <View style={styles.root}>
      <Press sound="toggle"
        accessibilityRole="button"
        accessibilityLabel={[title, note].filter(Boolean).join(', ')}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
      >
        <Frame
          color={open ? colors.accent : colors.line}
          fill={open ? colors.accentFill : colors.panel}
          glitching={open}
          style={styles.heading}
        >
          {icon}
          <Text style={[styles.title, open && styles.openTitle]}>{title}</Text>
          {note && <Text style={styles.note}>{note}</Text>}
          <Text style={[styles.arrow, open && styles.openTitle]}>{open ? '−' : '+'}</Text>
        </Frame>
      </Press>
      {open && children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  title: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: 17 },
  openTitle: { color: colors.accent },
  note: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  arrow: { width: 16, color: colors.text, fontFamily: fonts.heading, fontSize: 22, textAlign: 'center' },
});
