import "server-only"
import { createHash, createHmac, timingSafeEqual } from "crypto"
import { cookies } from "next/headers"
import { forget, isOver, record, sourceOf } from "@/lib/limit"

// 後台只有一組密碼：環境變數 ADMIN_TOKEN。沒設就整個關著。
const COOKIE = "admin_session"
const HOURS = 8
const WRONG: [number, number][] = [[5, 15 * 60 * 1000]]

const sha = (s: string) => createHash("sha256").update(s).digest()
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b))
const sign = (exp: string, secret: string) =>
  createHmac("sha256", secret).update(`admin:${exp}`).digest("hex")

export const adminOpen = (): boolean => !!process.env.ADMIN_TOKEN

export type PasswordResult = "ok" | "wrong" | "wait"

/** 比對密碼；同一來源錯 5 次等 15 分鐘 */
export function checkPassword(input: unknown, headers: Headers): PasswordResult {
  const secret = process.env.ADMIN_TOKEN
  const key = `admin:${sourceOf(headers)}`
  if (isOver(key, WRONG)) return "wait"
  if (!secret || typeof input !== "string" || !same(input, secret)) {
    record(key, WRONG)
    return "wrong"
  }
  forget(key)
  return "ok"
}

export async function startAdminSession(): Promise<void> {
  const secret = process.env.ADMIN_TOKEN
  if (!secret) return
  const exp = String(Date.now() + HOURS * 60 * 60 * 1000)
  const store = await cookies()
  store.set(COOKIE, `${exp}.${sign(exp, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: HOURS * 60 * 60,
  })
}

export async function hasAdminSession(): Promise<boolean> {
  const secret = process.env.ADMIN_TOKEN
  if (!secret) return false
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".")
  if (!exp || !sig || !(Number(exp) > Date.now())) return false
  return same(sig, sign(exp, secret))
}

/** 每一支後台入口自己呼叫：登入記號，或標頭 x-admin-token */
export async function isAdmin(req: Request): Promise<boolean> {
  if (await hasAdminSession()) return true
  const header = req.headers.get("x-admin-token")
  return !!header && checkPassword(header, req.headers) === "ok"
}
