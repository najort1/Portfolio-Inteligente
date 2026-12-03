export function projectDisplayName(name: string): string {
  return /^toomanybots[_ -]interpreter$/i.test(name.trim())
    ? "TooManyBots Interpreter"
    : name;
}
