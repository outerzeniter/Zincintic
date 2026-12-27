import { requireOptionalNativeModule } from 'expo';

export type BlockableApp = {
  id: string;
  name: string;
  /** Calls, messages and the like. Blocking everything leaves these alone. */
  necessary: boolean;
};
export type BlockerPermissions = { overlay: boolean; usage: boolean };

type FocusBlockerModule = {
  getPermissions(): BlockerPermissions;
  openOverlaySettings(): void;
  openUsageSettings(): void;
  getBlockableApps(): Promise<BlockableApp[]>;
  /** Times are milliseconds since 1970. The service stops by itself at `endsAt`. */
  startSession(startedAt: number, endsAt: number, blockedIds: string[]): void;
  stopSession(): void;
};

/** Null where blocking isn't built yet: iPhone, the web preview and Expo Go. */
export const focusBlocker = requireOptionalNativeModule<FocusBlockerModule>('FocusBlocker');
