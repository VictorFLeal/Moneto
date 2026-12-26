import { useSyncExternalStore } from 'react'

const query = window.matchMedia('(max-width: 768px)')

function subscribe(callback) {
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

export default function useIsMobile() {
  return useSyncExternalStore(subscribe, () => query.matches)
}
