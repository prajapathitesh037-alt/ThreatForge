import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "terminal" | "saas";
export type ActiveModule = "decode" | "chain" | "watch";
export type ExplanationDepth = "eli5" | "technical";

interface ThreatForgeState {
  theme: ThemeMode;
  activeModule: ActiveModule;
  decodeDepth: ExplanationDepth;
  selectedChainId: string;
  watchTrainingMode: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setActiveModule: (module: ActiveModule) => void;
  setDecodeDepth: (depth: ExplanationDepth) => void;
  setSelectedChainId: (id: string) => void;
  setWatchTrainingMode: (enabled: boolean) => void;
}

export const useThreatForgeStore = create<ThreatForgeState>()(
  persist(
    (set) => ({
      theme: "terminal",
      activeModule: "decode",
      decodeDepth: "technical",
      selectedChainId: "T1190",
      watchTrainingMode: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === "terminal" ? "saas" : "terminal",
        })),
      setActiveModule: (activeModule) => set({ activeModule }),
      setDecodeDepth: (decodeDepth) => set({ decodeDepth }),
      setSelectedChainId: (selectedChainId) => set({ selectedChainId }),
      setWatchTrainingMode: (watchTrainingMode) => set({ watchTrainingMode }),
    }),
    {
      name: "threatforge-ui-state",
    }
  )
);
