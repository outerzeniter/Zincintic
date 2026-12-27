import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { type Item, ITEMS } from '../../game/items/items.ts';
import { type Save, SECTION_PAGES } from '../../game/save/save.ts';
import type { Action } from '../../game/save/update.ts';
import { ChoiceRow, Title } from '../../ui/components';
import { useFirstVisit } from '../../ui/useFirstVisit';
import { CreaturesPage } from './CreaturesPage';
import { EnemiesPage } from './EnemiesPage';
import { ItemsPage } from './ItemsPage';
import { PartsPage } from './PartsPage';
import { SynthesisPage } from './SynthesisPage';

const PAGES = [
  { id: 'weapons', name: 'Weapons' },
  { id: 'armor', name: 'Armor' },
  { id: 'tools', name: 'Tools' },
  { id: 'parts', name: 'Parts' },
  { id: 'creatures', name: 'Creatures' },
  { id: 'enemies', name: 'Enemies' },
  { id: 'synthesis', name: 'Synthesis' },
] as const;

type Page = (typeof PAGES)[number]['id'];

type Props = { save: Save; dispatch: (action: Action) => void };

export function CodexScreen({ save, dispatch }: Props) {
  const [page, setPage] = useState<Page>('weapons');
  const firstOpens = useFirstVisit(SECTION_PAGES.find((id) => id === `codex ${page}`), save, dispatch);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Title>Codex</Title>
      <ChoiceRow label="Codex page" options={[...PAGES]} selected={page} onSelect={setPage} />
      {page === 'creatures' ? (
        <CreaturesPage found={save.creatures} startsOpen={firstOpens} />
      ) : page === 'enemies' ? (
        <EnemiesPage beaten={save.beaten} startsOpen={firstOpens} />
      ) : page === 'parts' ? (
        <PartsPage save={save} />
      ) : page === 'synthesis' ? (
        <SynthesisPage />
      ) : (
        // The key closes the sections again when another page is opened.
        <ItemsPage
          key={page}
          items={Object.values(ITEMS).filter((item) => pageOf(item) === page)}
          save={save}
          startsOpen={firstOpens}
        />
      )}
    </ScrollView>
  );
}

function pageOf({ slot }: Item): Page {
  if (slot === 'weapon') return 'weapons';
  return slot === 'tool' ? 'tools' : 'armor';
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
});
