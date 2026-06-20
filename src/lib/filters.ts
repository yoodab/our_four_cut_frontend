export type FilterDef = {
  id: 'normal' | 'beautify' | 'warm' | 'cool' | 'retro'
  label: string
  css: string
}

export const FILTERS: FilterDef[] = [
  { id: 'normal', label: '원본', css: 'none' },
  { id: 'beautify', label: '뽀샤시', css: 'brightness(1.18) contrast(1.05) saturate(0.95)' },
  { id: 'warm', label: '웜톤', css: 'sepia(15%) brightness(1.1) saturate(1.1)' },
  { id: 'cool', label: '쿨톤', css: 'contrast(1.05) brightness(1.1) hue-rotate(-10deg)' },
  { id: 'retro', label: '흑백', css: 'grayscale(100%) contrast(1.2)' },
]

export function getFilterCssById(id: string) {
  return FILTERS.find((f) => f.id === id)?.css ?? 'none'
}

