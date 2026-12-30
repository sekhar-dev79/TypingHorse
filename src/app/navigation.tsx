import { createContext, useContext } from 'react';
import type { DrillFocus } from '../lib/focus';
import type { AppMode } from './routes';

export interface Navigation { go: (mode: AppMode) => void; play: (game: string) => void; practise: (focus: DrillFocus | null) => void; /** Opens the daily ride. */ daily: () => void; /** Opens any address of the app, written without the first slash. */ open: (to: string) => void }
const NavigationContext = createContext<Navigation>({ go: () => {}, play: () => {}, practise: () => {}, daily: () => {}, open: () => {} });
export const NavigationProvider = NavigationContext.Provider;
export const useNavigation = () => useContext(NavigationContext);
