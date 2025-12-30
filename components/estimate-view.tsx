"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { deleteEstimate, updateEstimateStatus } from "@/app/actions"
import { toast } from "sonner"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { formatCurrency, calculateRoomAreas } from "@/lib/pricing-data"
import type { Estimate, Room, Settings } from "@/lib/types"
import { Printer, ArrowLeft, Trash2, Building2, Phone, Mail, FileText, Calendar } from "lucide-react"
import Link from "next/link"

interface EstimateViewProps {
  estimate: Estimate
  company: {
    name: string
    address: string
    phone: string
    email: string
    gst: string
  }
  settings?: Settings
}

const statusColors: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800 border-yellow-200",
  sent: "bg-blue-100 text-blue-800 border-blue-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
}

export function EstimateView({ estimate, company, settings }: EstimateViewProps) {
  const router = useRouter()
  const printRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState(estimate.status)
  const [isDeleting, setIsDeleting] = useState(false)

  const handlePrint = () => {
    window.print()
  }

  const handleStatusChange = async (newStatus: string) => {
    try {
      await updateEstimateStatus(estimate.id, newStatus)

      setStatus(newStatus as typeof status)
      toast.success("Status updated successfully")
    } catch (error) {
      console.error("Error updating status:", error)
      toast.error("Failed to update status")
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deleteEstimate(estimate.id)

      toast.success("Estimate deleted successfully")
      router.push("/dashboard/estimates")
    } catch (error) {
      console.error("Error deleting estimate:", error)
      toast.error("Failed to delete estimate")
    } finally {
      setIsDeleting(false)
    }
  }

  const accentColor = settings?.invoice_accent_color || "var(--primary)"

  return (
    <div className="space-y-6">
      {/* Actions Bar - Hidden on print */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/estimates">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Estimates
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Select value={status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="text-destructive hover:text-destructive bg-transparent">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Estimate</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this estimate? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Printable Estimate Document */}
      <div ref={printRef} className="print:p-8">
        <Card className="overflow-hidden print:border-0 print:shadow-none">
          {/* Header */}
          <CardHeader 
            className="bg-primary text-primary-foreground print:bg-primary print:text-primary-foreground"
            style={{ backgroundColor: accentColor }}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-3">
                {settings?.invoice_show_logo !== false && (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-foreground/20 print:bg-primary-foreground/20">
                    <Building2 className="h-6 w-6" />
                    </div>
                )}
                <div>
                  <h1 className="text-xl font-bold">{company.name}</h1>
                  <p className="text-sm opacity-90">{company.address}</p>
                </div>
              </div>
              <div className="text-right text-sm">
                <div className="flex items-center justify-end gap-2">
                  <Phone className="h-3 w-3" />
                  {company.phone}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Mail className="h-3 w-3" />
                  {company.email}
                </div>
                {company.gst && <p className="mt-1 text-xs opacity-75">GST: {company.gst}</p>}
              </div>
            </div>
            {settings?.invoice_header_text && (
                <div className="mt-4 pt-4 border-t border-primary-foreground/20 text-sm opacity-90 whitespace-pre-line">
                    {settings.invoice_header_text}
                </div>
            )}
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* Estimate Info */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Estimate</span>
                </div>
                <p className="font-mono text-sm">#{estimate.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Date</span>
                </div>
                <p className="font-medium">{new Date(estimate.created_at).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Client Info */}
            <div className="rounded-lg bg-muted/50 p-4">
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">Client Details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="font-semibold">{estimate.client_name}</p>
                  <p className="text-sm text-muted-foreground">{estimate.client_phone}</p>
                </div>
                <div>
                  <p className="text-sm">{estimate.property_type}</p>
                  <p className="text-sm text-muted-foreground">{estimate.client_address}</p>
                </div>
              </div>
            </div>

            {/* Room Details */}
            <div>
              <h3 className="mb-4 text-lg font-semibold">Room-wise Estimate</h3>
              <div className="space-y-4">
                {estimate.rooms.map((room: Room, index: number) => {
                  const areas = calculateRoomAreas(room.length, room.breadth, room.height)
                  return (
                    <div key={room.id || index} className="rounded-lg border">
                      <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary" style={{ color: accentColor, backgroundColor: `${accentColor}20` }}>
                            {index + 1}
                          </span>
                          <span className="font-semibold">{room.type}</span>
                        </div>
                        <span className="font-semibold" style={{ color: accentColor }}>{formatCurrency(room.subtotal)}</span>
                      </div>
                      <div className="p-4">
                        <div className="mb-3 grid grid-cols-4 gap-2 text-center text-sm">
                          <div>
                            <p className="text-xs text-muted-foreground">Dimensions</p>
                            <p className="font-medium">
                              {room.length}&apos; x {room.breadth}&apos; x {room.height}&apos;
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Floor</p>
                            <p className="font-medium">{areas.floorArea} sqft</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Wall</p>
                            <p className="font-medium">{areas.wallArea} sqft</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Ceiling</p>
                            <p className="font-medium">{areas.ceilingArea} sqft</p>
                          </div>
                        </div>

                        {room.services.length > 0 && (
                          <div className="mt-3 border-t pt-3">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                  <th className="pb-2 font-medium">Service</th>
                                  <th className="pb-2 font-medium text-center">Quality</th>
                                  <th className="pb-2 font-medium text-center">Qty</th>
                                  <th className="pb-2 font-medium text-right">Amount</th>
                                </tr>
                              </thead>
                              <tbody>
                                {room.services.map((service, sIndex) => (
                                  <tr key={sIndex} className="border-b last:border-0">
                                    <td className="py-2">{service.name}</td>
                                    <td className="py-2 text-center">
                                      <Badge variant="outline" className="text-xs">
                                        {service.quality}
                                      </Badge>
                                    </td>
                                    <td className="py-2 text-center">{service.quantity}</td>
                                    <td className="py-2 text-right font-medium">{formatCurrency(service.cost)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Total */}
            <div className="rounded-lg p-4 border" style={{ backgroundColor: `${accentColor}10`, borderColor: `${accentColor}40` }}>
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold">Total Estimate</span>
                <span className="text-2xl font-bold" style={{ color: accentColor }}>{formatCurrency(estimate.total_cost)}</span>
              </div>
            </div>

            {/* Footer / Terms */}
            {settings?.invoice_footer_text ? (
                <div className="text-xs text-muted-foreground whitespace-pre-line mt-8 border-t pt-4">
                    {settings.invoice_footer_text}
                </div>
            ) : (
                <div className="text-xs text-muted-foreground space-y-1 print:text-[10px] mt-8">
                <p className="font-medium">Terms & Conditions:</p>
                <ul className="list-disc list-inside space-y-0.5">
                    <li>This estimate is valid for 30 days from the date of issue.</li>
                    <li>50% advance payment required to begin work.</li>
                    <li>Final price may vary based on site conditions.</li>
                    <li>Warranty terms apply as per individual service categories.</li>
                </ul>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}