import { notFound } from "next/navigation"
import EditorPreview from "@/components/changelog/EditorPreview"
import { hasAdminSession } from "@/lib/admin"
import { prisma } from "@/lib/prisma"

export default async function EditChangelogPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return null

  const { id } = await params
  const item = await prisma.changelog.findUnique({ where: { id } }).catch(() => null)
  if (!item) notFound()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-950 dark:via-blue-950/20 dark:to-indigo-950/30 py-12 px-4">
      <EditorPreview
        initialData={{
          id: item.id,
          title: item.title,
          content: item.content,
          tags: item.tags,
          coverUrl: item.coverUrl ?? "",
          images: item.images,
        }}
        isEditing
      />
    </div>
  )
}
