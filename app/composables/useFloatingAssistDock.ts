export function useFloatingAssistDock() {
  const hidden = useState<boolean>('morse-floating-assist-hidden-v1', () => false)

  function hide() {
    hidden.value = true
  }

  function restore() {
    hidden.value = false
  }

  return { hidden, hide, restore }
}
