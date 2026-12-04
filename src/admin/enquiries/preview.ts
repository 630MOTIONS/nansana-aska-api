// One line of a message for list screens: whitespace collapsed, cut at 140
// characters.
export function previewOf(message: string, max = 140): string {
  const flat = message.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}
