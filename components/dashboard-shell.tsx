"use client"

import type React from "react"

import { useState } from "react"
import { Sidebar } from "./sidebar"
import { Header } from "./header"
import { MobileNav } from "./mobile-nav"

interface DashboardShellProps {
  children: React.ReactNode
  user: {
    email: string
    fullName: string
  }
  companyName: string
}

export function DashboardShell({ children, user, companyName }: DashboardShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden lg:block">
        <Sidebar companyName={companyName} />
      </div>
      <MobileNav open={mobileNavOpen} onOpenChange={setMobileNavOpen} companyName={companyName} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header user={user} onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 overflow-y-auto bg-muted/30 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
