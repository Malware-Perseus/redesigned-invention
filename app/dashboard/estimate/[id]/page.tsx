import { notFound } from "next/navigation"
import { getUser } from "@/lib/auth"
import { getEstimate, getProfile, getSettings } from "@/lib/data"
import { EstimateView } from "@/components/estimate-view"

interface EstimatePageProps {
  params: Promise<{ id: string }>
}

function isValidUUID(str: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  return uuidRegex.test(str)
}

export default async function EstimatePage({ params }: EstimatePageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const user = await getUser()

  if (!user) return null

  // Get estimate
  const estimate = getEstimate(id, user.id)

  if (!estimate) {
    notFound()
  }

  // Get profile for company info
  const profile = getProfile(user.id)
  
  // Get settings for invoice customization
  const settings = getSettings(user.id)

  return (
    <EstimateView
      estimate={{
        ...estimate,
        rooms: Array.isArray(estimate.rooms) ? estimate.rooms : [],
        total_cost: Number(estimate.total_cost),
      }}
      company={{
        name: profile?.company_name || "Pro Renovations",
        address: profile?.company_address || "",
        phone: profile?.company_phone || "",
        email: profile?.company_email || "",
        gst: profile?.company_gst || "",
      }}
      settings={settings}
    />
  )
}
