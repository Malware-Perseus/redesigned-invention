import { getUser } from "@/lib/auth"
import { getEstimates } from "@/lib/data"
import { Estimate } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/pricing-data"
import { FileText, Plus, Calendar, ArrowUpRight } from "lucide-react"
import Link from "next/link"

const statusColors: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800 border-yellow-200",
  sent: "bg-blue-100 text-blue-800 border-blue-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
}

export default async function EstimatesPage() {
  const user = await getUser()

  if (!user) return null

  const estimates = await getEstimates(user.id)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Estimates</h2>
          <p className="text-muted-foreground">Manage all your renovation estimates</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/estimate/new">
            <Plus className="mr-2 h-4 w-4" />
            New Estimate
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>All Estimates</CardTitle>
              <CardDescription>{estimates?.length || 0} total estimates</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!estimates || estimates.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold">No estimates yet</h3>
              <p className="mt-2 text-sm text-muted-foreground">Create your first renovation estimate to get started</p>
              <Button asChild className="mt-4">
                <Link href="/dashboard/estimate/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Estimate
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {estimates.map((estimate: Estimate) => (
                <Link
                  key={estimate.id}
                  href={`/dashboard/estimate/${estimate.id}`}
                  className="block rounded-lg border p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{estimate.client_name}</p>
                        <Badge variant="outline" className={statusColors[estimate.status] || ""}>
                          {estimate.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{estimate.client_address}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(estimate.created_at).toLocaleDateString()}
                        </span>
                        <span>{estimate.property_type}</span>
                        <span>{Array.isArray(estimate.rooms) ? estimate.rooms.length : 0} rooms</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold">{formatCurrency(Number(estimate.total_cost))}</span>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}