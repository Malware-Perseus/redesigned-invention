import type React from "react"
import { redirect } from "next/navigation"
import { getUser } from "@/lib/auth"
import { getProfile } from "@/lib/data"
import { initDb } from "@/lib/db"
import { DashboardShell } from "@/components/dashboard-shell"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Ensure DB is initialized (tables created)
  await initDb();

  const user = await getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get profile data
  const profile = await getProfile(user.id)

  return (
    <DashboardShell
      user={{
        email: user.email || "",
        fullName: profile?.full_name || "",
      }}
      companyName={profile?.company_name || "Renovation Estimator"}
    >
      {children}
    </DashboardShell>
  )
}
