 import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import nodemailer from "nodemailer"
import { isOver, record, sourceOf } from "@/lib/limit"

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const PER_SOURCE: [number, number][] = [
  [5, 10 * MINUTE],
  [20, DAY],
]
const PER_DAY = 200
const BUSY = "今天收到的回饋已經滿了，請明天再來"

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "")

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    const email = text(body?.email)
    const message = text(body?.message)
    const page = text(body?.page)
    const emoji = text(body?.emoji)

    if (message.length < 3) {
      return NextResponse.json({ ok: false, error: "訊息至少 3 個字" }, { status: 400 })
    }
    if (message.length > 1000 || page.length > 200 || emoji.length > 16) {
      return NextResponse.json({ ok: false, error: "內容太長了" }, { status: 400 })
    }
    if (email && (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email))) {
      return NextResponse.json({ ok: false, error: "請輸入有效的 Email 格式" }, { status: 400 })
    }

    // 人看不到的欄位；有填就不收
    if (text(body?.extra_note)) return NextResponse.json({ ok: true })

    const source = `feedback:${sourceOf(req.headers)}`
    if (isOver(source, PER_SOURCE)) {
      return NextResponse.json({ ok: false, error: "送得太頻繁了，請晚一點再試" }, { status: 429 })
    }
    record(source, PER_SOURCE)

    const today = await prisma.feedback.count({
      where: { createdAt: { gte: new Date(Date.now() - DAY) } },
    })
    if (today >= PER_DAY) {
      return NextResponse.json({ ok: false, error: BUSY }, { status: 429 })
    }

    // ✅ 1️⃣ 儲存到資料庫
    await prisma.feedback.create({
      data: {
        email: email || null,
        message,
        page: page || null,
        emoji: emoji || null,
      },
    })

    // ✅ 2️⃣ 寄信給管理者
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,      // 你的 Gmail 帳號
        pass: process.env.GMAIL_APP_PASS,  // Gmail 應用程式密碼（16 碼）
      },
    })

    const mailOptions = {
      from: `"Feedback Form" <${process.env.GMAIL_USER}>`,
      to: "inbest.2north@gmail.com", // 📬 收件人信箱
      subject: `新的回饋訊息${email ? ` 來自 ${email}` : ""}`,
      // 只用純文字，內容寫什麼就顯示什麼
      text: `📬 收到新的回饋意見\n\n寄件人：${email || "未提供"}\n\n內容：\n${message}\n`,
    }

    await transporter.sendMail(mailOptions)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("❌ Feedback route error:", error)
    return NextResponse.json({ ok: false, error: "伺服器錯誤" }, { status: 500 })
  }
}
