export function idDesdeBytes(bytes: Uint8Array): string {
  const hex = Array.from(bytes.slice(0, 16), (byte, indice) => {
    const ajustado = indice === 6 ? (byte & 0x0f) | 0x40 : indice === 8 ? (byte & 0x3f) | 0x80 : byte;
    return ajustado.toString(16).padStart(2, '0');
  }).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function idAleatorio(llenar: (bytes: Uint8Array) => Uint8Array = (bytes) => crypto.getRandomValues(bytes)): string {
  return idDesdeBytes(llenar(new Uint8Array(16)));
}
