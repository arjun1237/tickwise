import { useRouter } from '@tanstack/react-router'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Set by links that open a modal over the page they are on */
    isModal?: boolean
  }
}

/**
 * Closes a modal that has its own address. Goes back if the page behind it is the previous entry
 * of the history, so that Back doesn't open the modal again. Otherwise, such as for a shared
 * link, `leave` has to replace the address.
 *
 * Without `isSure`, a form with changes asks first.
 */
export function useCloseModal(leave: (options: { ignoreBlocker: boolean }) => void) {
  const { history } = useRouter()
  return (isSure = false) => {
    const options = { ignoreBlocker: isSure }
    if (history.location.state.isModal) history.back(options)
    else leave(options)
  }
}
