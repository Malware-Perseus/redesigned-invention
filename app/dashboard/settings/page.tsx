import { getUser } from "@/lib/auth"
import { getProfile, getSettings, getServices } from "@/lib/data"
import { SettingsTabs } from "@/components/settings-tabs"

export default async function SettingsPage() {
  const user = await getUser()

  if (!user) return null

  // Get profile
  const profile = await getProfile(user.id)

  // Get services
  const services = await getServices(user.id)
  
  // Get settings
  const settings = (await getSettings(user.id)) || {
    invoice_header_text: "",
    invoice_footer_text: "",
    invoice_show_logo: true,
    invoice_accent_color: "#0f766e"
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">Manage your account and company settings</p>
      </div>

      <SettingsTabs
        profile={{
          id: profile?.id || user.id,
          email: user.email || "",
          full_name: profile?.full_name || "",
          company_name: profile?.company_name || "",
          company_address: profile?.company_address || "",
          company_phone: profile?.company_phone || "",
          company_email: profile?.company_email || "",
          company_gst: profile?.company_gst || "",
        }}
        services={services}
        settings={settings}
      />
    </div>
  )
}