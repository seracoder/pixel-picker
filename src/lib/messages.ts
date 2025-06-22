/** Result of running the eyedropper inside a web page. */
export type PickResult =
  | { status: 'picked'; hex: string }
  | { status: 'cancelled' }
  | { status: 'busy' }
  | { status: 'unsupported' }

/** Sent from the page to the service worker once a color has been picked. */
export interface ColorPickedMessage {
  type: 'color-picked'
  hex: string
}

/** The service worker answers with the text to copy (null when auto-copy is off). */
export interface ColorPickedReply {
  copyText: string | null
}

export type ExtensionMessage = ColorPickedMessage
