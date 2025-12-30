import { getUser } from "@/lib/auth"
import { getServices } from "@/lib/data"
import { NewEstimateForm } from "@/components/new-estimate-form"
import { redirect } from "next/navigation"

export default async function NewEstimatePage() {
  const user = await getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Fetch available services with their options
  const services = await getServices(user.id)

  return <NewEstimateForm availableServices={services} />
}