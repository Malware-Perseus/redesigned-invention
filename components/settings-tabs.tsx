"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProfileSettings } from "@/components/profile-settings"
import { CompanySettings } from "@/components/company-settings"
import { ServicesSettings } from "@/components/services-settings"
import { InvoiceSettings } from "@/components/invoice-settings"
import { Separator } from "@/components/ui/separator"
import type { UserService } from "@/lib/types"

interface SettingsTabsProps {
  profile: {
    id: string
    email: string
    full_name: string
    company_name: string
    company_address: string
    company_phone: string
    company_email: string
    company_gst: string
  }
  services: UserService[]
  settings: any // Typed as any for now to avoid complexity with optional fields
}

export function SettingsTabs({ profile, services, settings }: SettingsTabsProps) {
  return (
    <Tabs defaultValue="profile" className="space-y-6">
      <TabsList>
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="company">Company Details</TabsTrigger>
        <TabsTrigger value="services">Services & Pricing</TabsTrigger>
        <TabsTrigger value="invoice">Invoice Design</TabsTrigger>
      </TabsList>
      <Separator />
      <TabsContent value="profile">
        <ProfileSettings profile={profile} />
      </TabsContent>
      <TabsContent value="company">
        <CompanySettings profile={profile} />
      </TabsContent>
      <TabsContent value="services">
        <ServicesSettings services={services} />
      </TabsContent>
      <TabsContent value="invoice">
        <InvoiceSettings settings={settings} />
      </TabsContent>
    </Tabs>
  )
}