"use client"

import { useState } from "react"
import { updateSettings } from "@/app/actions"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Loader2, Save } from "lucide-react"

interface InvoiceSettingsProps {
  settings?: {
    invoice_header_text: string | null
    invoice_footer_text: string | null
    invoice_show_logo: boolean
    invoice_accent_color: string | null
  }
}

export function InvoiceSettings({ settings }: InvoiceSettingsProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    invoice_header_text: settings?.invoice_header_text || "",
    invoice_footer_text: settings?.invoice_footer_text || "",
    invoice_show_logo: settings?.invoice_show_logo ?? true,
    invoice_accent_color: settings?.invoice_accent_color || "#0f766e"
  })

  const handleSave = async () => {
    setIsLoading(true)
    try {
      await updateSettings(formData)
      toast.success("Invoice settings updated")
    } catch (error) {
      toast.error("Failed to update settings")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoice Customization</CardTitle>
        <CardDescription>Customize the appearance of your generated estimates.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
            <div className="space-y-0.5">
                <Label>Show Company Logo</Label>
                <p className="text-sm text-muted-foreground">Include your company logo in the header.</p>
            </div>
            <Switch 
                checked={formData.invoice_show_logo}
                onCheckedChange={c => setFormData({...formData, invoice_show_logo: c})}
            />
        </div>

        <div className="grid gap-2">
            <Label>Accent Color</Label>
            <div className="flex gap-2">
                <Input 
                    type="color" 
                    className="w-12 h-10 p-1 cursor-pointer"
                    value={formData.invoice_accent_color}
                    onChange={e => setFormData({...formData, invoice_accent_color: e.target.value})}
                />
                <Input 
                    value={formData.invoice_accent_color}
                    onChange={e => setFormData({...formData, invoice_accent_color: e.target.value})}
                    placeholder="#000000"
                    className="flex-1"
                />
            </div>
        </div>

        <div className="grid gap-2">
            <Label>Header Text</Label>
            <Textarea 
                placeholder="Additional text to appear at the top of the invoice"
                value={formData.invoice_header_text}
                onChange={e => setFormData({...formData, invoice_header_text: e.target.value})}
            />
        </div>

        <div className="grid gap-2">
            <Label>Footer Text / Terms</Label>
            <Textarea 
                placeholder="Terms and conditions, thank you note, etc."
                value={formData.invoice_footer_text}
                onChange={e => setFormData({...formData, invoice_footer_text: e.target.value})}
                rows={4}
            />
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
