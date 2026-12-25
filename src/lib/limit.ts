// 次數上限：記在這台伺服器的記憶體裡，不用另外的資料庫。
const hits = new Map<string, number[]>()

type Rule = [max: number, ms: number]

const recent = (key: string, ms: number) => {
  const now = Date.now()
  return (hits.get(key) ?? []).filter((t) => now - t < ms)
}

const longest = (rules: Rule[]) => Math.max(...rules.map(([, ms]) => ms))

export function isOver(key: string, rules: Rule[]): boolean {
  return rules.some(([max, ms]) => recent(key, ms).length >= max)
}

export function record(key: string, rules: Rule[]): void {
  if (hits.size > 5000) {
    for (const k of [...hits.keys()].slice(0, 2500)) hits.delete(k)
  }
  hits.set(key, [...recent(key, longest(rules)), Date.now()])
}

export function forget(key: string): void {
  hits.delete(key)
}

export function sourceOf(headers: Headers): string {
  return (
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  )
}
