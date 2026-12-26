export function validPassword(value: string) {
  return [...value].length >= 6 && new TextEncoder().encode(value).length <= 72
}
