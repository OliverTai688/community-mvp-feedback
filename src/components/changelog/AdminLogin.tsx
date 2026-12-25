"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function AdminLogin() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      if (res.ok) return router.refresh()
      const data = await res.json().catch(() => null)
      setError(data?.error || "登入失敗，請再試一次")
    } catch {
      setError("連不上，請再試一次")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm mx-auto py-16 space-y-4">
      <h1 className="text-2xl font-semibold">後台登入</h1>
      <div className="space-y-2">
        <Label htmlFor="password">管理密碼</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "登入中…" : "登入"}
      </Button>
    </form>
  )
}
