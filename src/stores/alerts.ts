import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AlertSettings {
  /** Whether to ask the computer to show a notification while another tab is in front */
  notifies: boolean
  setNotifies: (notifies: boolean) => void
}

export const useAlertSettings = create<AlertSettings>()(
  persist((set) => ({ notifies: false, setNotifies: (notifies) => set({ notifies }) }), {
    name: 'tickwise-alerts',
    partialize: ({ notifies }) => ({ notifies }),
    merge: (saved, current) => ({
      ...current,
      notifies: (saved as Partial<AlertSettings> | undefined)?.notifies === true,
    }),
  }),
)
