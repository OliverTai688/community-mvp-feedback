import { NextResponse, NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { isAdmin } from "@/lib/admin"

/**
 * GET /api/changelog?limit=20&cursor=<id>&includeUnpublished=true
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const limitParam = searchParams.get("limit")
  const cursor = searchParams.get("cursor")
  const includeUnpublished = searchParams.get("includeUnpublished") === "true"

  // 不是管理的人，就只能看已發布
  const canSeeAll = includeUnpublished && (await isAdmin(req))

  const limit = Math.max(1, Math.min(Number(limitParam ?? 20), 100))
  const rows = await prisma.changelog.findMany({
    where: canSeeAll ? {} : { published: true },
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  })

  const hasMore = rows.length > limit
  const pageItems = hasMore ? rows.slice(0, limit) : rows

  const data = pageItems.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    tags: r.tags ?? [],
    coverUrl: r.coverUrl ?? null,
    images: r.images ?? [],
    published: r.published,
    createdAt: r.createdAt.toISOString(),
  }))

  const nextCursor = hasMore ? pageItems[pageItems.length - 1].id : null

  return NextResponse.json({ items: data, nextCursor })
}

/**
 * POST /api/changelog
 * 要登入後台，或 header: x-admin-token
 */
export async function POST(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 })
  }

  const body = (await req.json().catch(() => null)) as {
    title?: string
    content?: string
    tags?: unknown
    coverUrl?: string | null
    images?: unknown
    published?: boolean
  } | null

  if (!body?.title?.trim() || !body?.content?.trim()) {
    return NextResponse.json({ ok: false, error: "缺少標題或內容" }, { status: 400 })
  }

  const normTags = Array.isArray(body.tags)
    ? body.tags.map(String).map((t) => t.trim()).filter(Boolean)
    : []
  const normImages = Array.isArray(body.images)
    ? body.images.map(String).map((u) => u.trim()).filter(Boolean)
    : []

  const row = await prisma.changelog.create({
    data: {
      title: body.title.trim(),
      content: body.content.trim(),
      tags: normTags,
      coverUrl: body.coverUrl?.trim() || null,
      images: normImages,
      published: body.published ?? true,
    },
  })

  return NextResponse.json({ ok: true, id: row.id }, { status: 201 })
}
