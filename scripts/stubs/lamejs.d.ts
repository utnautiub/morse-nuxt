/**
 * Fallback declaration for the dependency-free static type checker only.
 * The actual package declarations are used after npm install.
 */
declare module '@breezystack/lamejs' {
  export class Mp3Encoder {
    constructor(channels: number, sampleRate: number, kbps: number)
    encodeBuffer(samples: Int16Array): Int8Array | Uint8Array
    flush(): Int8Array | Uint8Array
  }
}
