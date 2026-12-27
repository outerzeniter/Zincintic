import { createContext, useContext } from 'react';

/** Whether the button around this is being pointed at or held down. Every Frame inside it glitches then. */
export const HoverContext = createContext(false);

export const useHover = () => useContext(HoverContext);
