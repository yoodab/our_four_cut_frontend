const HOTKEYS = new Set(['Space', 'Enter', 'VolumeUp', 'VolumeDown', 'AudioVolumeUp', 'AudioVolumeDown'])

export function isTriggerKey(e: KeyboardEvent) {
  return HOTKEYS.has(e.code) || HOTKEYS.has(e.key)
}

export function isTypingInInput() {
  const el = document.activeElement as HTMLElement | null
  if (!el) return false
  const tag = el.tagName.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
  if ((el as any).isContentEditable) return true
  return false
}

