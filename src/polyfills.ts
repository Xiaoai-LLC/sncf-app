// The few newer APIs the feature pages use, for browsers from 2020 on (Chrome 85, Safari 14.1).
// Syntax is lowered by the build (see vite.webapp.config.ts).

if (!Object.hasOwn) {
  Object.hasOwn = (target: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(target, key);
}

if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, "at", {
    configurable: true,
    writable: true,
    value(this: unknown[], index: number) {
      const position = Math.trunc(index) || 0;
      return this[position < 0 ? this.length + position : position];
    },
  });
}

if (typeof crypto !== "undefined" && !crypto.randomUUID) {
  crypto.randomUUID = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}
