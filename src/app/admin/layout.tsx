import AdminLogin from "@/components/changelog/AdminLogin"
import { adminOpen, hasAdminSession } from "@/lib/admin"

export const dynamic = "force-dynamic"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!adminOpen()) {
    return <p className="py-16 text-center text-muted-foreground">後台先關著。</p>
  }
  if (!(await hasAdminSession())) return <AdminLogin />
  return children
}
