export interface TelegramChat {
  id: string
  title: string
}

export function telegramRecipients(
  groups: { value: string; choices: TelegramChat[] }[],
  discovered: TelegramChat[]
) {
  const ids = new Set(groups.flatMap((g) => g.value.split(',')).filter(Boolean))
  const names = new Map([...ids].map((id) => [id, '']))
  for (const { id, title } of groups.flatMap((g) => g.choices).concat(discovered)) {
    names.set(id, title)
  }
  return { names, selected: [...ids].map((id) => ({ id, title: names.get(id)! })) }
}
