import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isAdmin } from "@/lib/admin"

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const item = await prisma.changelog.findUnique({ where: { id } })
  if (!item || (!item.published && !(await isAdmin(req)))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(item)
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const { id } = await context.params
    const payload = (await req.json()) as {
      title?: string
      content?: string
      tags?: string
      coverUrl?: string
      images?: string
    }

    const title = (payload.title ?? "").trim()
    const content = (payload.content ?? "").trim()
    const tags = (payload.tags ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    const coverUrl = payload.coverUrl?.trim() || null
    const images = (payload.images ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)

    const updated = await prisma.changelog.update({
      where: { id },
      data: { title, content, tags, coverUrl, images },
    })

    return NextResponse.json({ ok: true, id: updated.id })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const { id } = await context.params
    await prisma.changelog.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
