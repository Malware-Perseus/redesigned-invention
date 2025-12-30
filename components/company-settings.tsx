"use client"

import { useState } from "react"
import { updateProfile } from "@/app/actions"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Save } from "lucide-react"

interface CompanySettingsProps {
  profile: {
    id: string
    company_name: string
    company_address: string
    company_phone: string
    company_email: string
    company_gst: string
  }
}

export function CompanySettings({ profile }: CompanySettingsProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    company_name: profile.company_name,
    company_address: profile.company_address,
    company_phone: profile.company_phone,
    company_email: profile.company_email,
    company_gst: profile.company_gst,
  })

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      await updateProfile(formData)

      toast.success("Company details updated successfully")
    } catch (error) {
      console.error("Error updating company:", error)
      toast.error("Failed to update company details")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Company Settings</CardTitle>
        <CardDescription>Update your company information that appears on estimates</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="companyName">Company Name</Label>
            <Input
              id="companyName"
              placeholder="Your Company Name"
              value={formData.company_name}
              onChange={(e) => handleChange("company_name", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyPhone">Phone Number</Label>
            <Input
              id="companyPhone"
              placeholder="+91 98765 43210"
              value={formData.company_phone}
              onChange={(e) => handleChange("company_phone", e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="companyAddress">Address</Label>
          <Textarea
            id="companyAddress"
            placeholder="Company address"
            value={formData.company_address}
            onChange={(e) => handleChange("company_address", e.target.value)}
            rows={2}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="companyEmail">Email</Label>
            <Input
              id="companyEmail"
              type="email"
              placeholder="contact@company.com"
              value={formData.company_email}
              onChange={(e) => handleChange("company_email", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyGst">GST Number</Label>
            <Input
              id="companyGst"
              placeholder="29ABCDE1234F1Z5"
              value={formData.company_gst}
              onChange={(e) => handleChange("company_gst", e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
