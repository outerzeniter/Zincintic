import { CIRCUIT_ICONS } from '../../art/circuitIcons.ts';
import type { CircuitId } from '../../game/world/circuits.ts';
import { DotIcon } from '../../ui/DotIcon';

/** The sign of a Circuit, in its own color. */
export function CircuitIcon({ id, size = 22 }: { id: CircuitId; size?: number }) {
  return <DotIcon {...CIRCUIT_ICONS[id]} size={size} />;
}
