import { describeCard, type ItemId, type ItemLevel, ITEMS } from '../game/items.ts';
import { Body, Name } from './components';

/** An item's name and the cards it gives at one level. */
export function ItemDetails({ id, level }: { id: ItemId; level: number }) {
  return (
    <>
      <Name>
        {ITEMS[id].name}, level {level}
      </Name>
      <LevelCards level={ITEMS[id].levels[level - 1]} />
    </>
  );
}

export function LevelCards({ level }: { level: ItemLevel }) {
  return (
    <>
      {level.cards.map(({ card, count }) => (
        <Body key={card.id}>
          {count} × {card.name}: {describeCard(card)}
        </Body>
      ))}
      {!!level.health && <Body>+{level.health} health</Body>}
    </>
  );
}
