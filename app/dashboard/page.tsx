import { getUser } from "@/lib/auth"
import { getEstimates, getClients } from "@/lib/data"
import { Estimate } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Users, TrendingUp, IndianRupee, Plus, ArrowUpRight, Calendar } from "lucide-react"
import Link from "next/link"
import { formatCurrency } from "@/lib/pricing-data"

export default async function DashboardPage() {
  const user = await getUser()

  if (!user) return null

  // Get estimates
  const estimates = await getEstimates(user.id)

  // Get clients
  const clients = await getClients(user.id)

  // Calculate stats
  const totalEstimates = estimates?.length || 0
  const totalClients = clients?.length || 0
  const totalRevenue = estimates?.reduce((sum, est) => sum + Number(est.total_cost), 0) || 0
  const avgEstimate = totalEstimates > 0 ? totalRevenue / totalEstimates : 0

  // Get this month's data
  const now = new Date()
  const thisMonthEstimates =
    estimates?.filter((est) => {
      const estDate = new Date(est.created_at)
      return estDate.getMonth() === now.getMonth() && estDate.getFullYear() === now.getFullYear()
    }) || []
  const thisMonthRevenue = thisMonthEstimates.reduce((sum, est) => sum + Number(est.total_cost), 0)

  // Recent estimates
  const recentEstimates = estimates?.slice(0, 5) || []

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
          <p className="text-muted-foreground">Here&apos;s an overview of your estimation activity</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/estimate/new">
            <Plus className="mr-2 h-4 w-4" />
            New Estimate
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Estimates</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEstimates}</div>
            <p className="text-xs text-muted-foreground">{thisMonthEstimates.length} this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalClients}</div>
            <p className="text-xs text-muted-foreground">Active clients</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">{formatCurrency(thisMonthRevenue)} this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Estimate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(avgEstimate)}</div>
            <p className="text-xs text-muted-foreground">Per estimate</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Estimates</CardTitle>
            <CardDescription>Your latest renovation estimates</CardDescription>
          </CardHeader>
          <CardContent>
            {recentEstimates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">No estimates yet</p>
                <Button asChild className="mt-4" size="sm">
                  <Link href="/dashboard/estimate/new">Create your first estimate</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {recentEstimates.map((estimate: Estimate) => (
                  <div
                    key={estimate.id}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{estimate.client_name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {new Date(estimate.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">{formatCurrency(Number(estimate.total_cost))}</span>
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                        <Link href={`/dashboard/estimate/${estimate.id}`}>
                          <ArrowUpRight className="h-4 w-4" />
                          <span className="sr-only">View estimate</span>
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Button asChild variant="outline" className="justify-start h-auto py-3 bg-transparent">
              <Link href="/dashboard/estimate/new">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mr-3">
                  <Plus className="h-5 w-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="font-medium">New Estimate</p>
                  <p className="text-xs text-muted-foreground">Create a renovation estimate</p>
                </div>
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start h-auto py-3 bg-transparent">
              <Link href="/dashboard/clients">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mr-3">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Manage Clients</p>
                  <p className="text-xs text-muted-foreground">View and edit client information</p>
                </div>
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start h-auto py-3 bg-transparent">
              <Link href="/dashboard/settings">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mr-3">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Update Pricing</p>
                  <p className="text-xs text-muted-foreground">Manage service rates</p>
                </div>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}