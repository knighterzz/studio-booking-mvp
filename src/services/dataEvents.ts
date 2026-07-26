export const DATA_CHANGED_EVENT = 'studio-booking:data-changed'

export const notifyDataChanged = () => {
  window.dispatchEvent(new Event(DATA_CHANGED_EVENT))
}
