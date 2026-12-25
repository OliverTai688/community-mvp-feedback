import { NextResponse } from "next/server"
import { adminOpen, checkPassword, startAdminSession } from "@/lib/admin"

export async function POST(req: Request) {
  if (!adminOpen()) {
    return NextResponse.json({ error: "後台先關著" }, { status: 401 })
  }
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null
  const result = checkPassword(body?.password, req.headers)
  if (result === "wait") {
    return NextResponse.json({ error: "錯太多次了，15 分鐘後再試" }, { status: 429 })
  }
  if (result === "wrong") {
    return NextResponse.json({ error: "密碼不對" }, { status: 401 })
  }
  await startAdminSession()
  return NextResponse.json({ ok: true })
}
