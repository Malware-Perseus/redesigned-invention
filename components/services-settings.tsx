"use client"

import { useState } from "react"
import { saveService, deleteService, saveServiceOption, deleteServiceOption } from "@/app/actions"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Loader2, Plus, Trash2, Edit2, Search, Save } from "lucide-react"
import { formatCurrency } from "@/lib/pricing-data"
import type { UserService, ServiceOption } from "@/lib/types"

interface ServicesSettingsProps {
  services: UserService[]
}

export function ServicesSettings({ services }: ServicesSettingsProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [isEditing, setIsEditing] = useState<string | null>(null)
  
  const filteredServices = services.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Services & Pricing</CardTitle>
          <CardDescription>Manage your services, base prices, and quality options.</CardDescription>
        </div>
        <ServiceDialog />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="space-y-2">
          {filteredServices.map((service) => (
            <ServiceItem key={service.id} service={service} />
          ))}
          {filteredServices.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No services found. Add one to get started.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ServiceItem({ service }: { service: UserService }) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm("Are you sure? This will delete the service and its options.")) return
    setIsDeleting(true)
    try {
      await deleteService(service.id)
      toast.success("Service deleted")
    } catch (e) {
      toast.error("Failed to delete")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Accordion type="single" collapsible className="border rounded-lg px-4">
      <AccordionItem value={service.id} className="border-0">
        <div className="flex items-center justify-between py-2">
          <AccordionTrigger className="hover:no-underline py-2 flex-1">
            <div className="flex items-center gap-4 text-left">
              <div>
                <p className="font-medium">{service.name}</p>
                <p className="text-xs text-muted-foreground">
                  {service.price_type === 'area' ? 'Per ' + service.unit : 'Fixed Price'} • {formatCurrency(service.base_price)}
                </p>
              </div>
              <Badge variant="outline" className="text-xs font-normal">
                {service.options.length} Options
              </Badge>
            </div>
          </AccordionTrigger>
          <div className="flex items-center gap-2">
            <ServiceDialog service={service} trigger={<Button size="icon" variant="ghost"><Edit2 className="h-4 w-4" /></Button>} />
            <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={handleDelete} disabled={isDeleting}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <AccordionContent>
          <div className="pt-2 pb-4 space-y-4 border-t">
            <div className="flex justify-between items-center">
                <h4 className="text-sm font-medium">Quality Options</h4>
                <OptionDialog serviceId={service.id} />
            </div>
            <div className="grid gap-2">
                {service.options.map(opt => (
                    <div key={opt.id} className="flex items-center justify-between bg-muted/30 p-2 rounded text-sm">
                        <span>{opt.name}</span>
                        <div className="flex items-center gap-4">
                            <span className="text-muted-foreground">
                                {opt.price_override 
                                    ? formatCurrency(opt.price_override) 
                                    : `${opt.multiplier}x (${formatCurrency(service.base_price * opt.multiplier)})`}
                            </span>
                            <div className="flex gap-1">
                                <OptionDialog serviceId={service.id} option={opt} trigger={<Button size="icon-sm" variant="ghost" className="h-6 w-6"><Edit2 className="h-3 w-3" /></Button>} />
                                <DeleteOptionButton id={opt.id} />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

function DeleteOptionButton({ id }: { id: string }) {
    const [loading, setLoading] = useState(false)
    const handleDelete = async () => {
        setLoading(true)
        try {
            await deleteServiceOption(id)
            toast.success("Option deleted")
        } catch {
            toast.error("Failed to delete")
        } finally {
            setLoading(false)
        }
    }
    return (
        <Button size="icon-sm" variant="ghost" className="h-6 w-6 text-destructive" onClick={handleDelete} disabled={loading}>
            <Trash2 className="h-3 w-3" />
        </Button>
    )
}

function ServiceDialog({ service, trigger }: { service?: UserService, trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: service?.name || "",
    price_type: service?.price_type || "area",
    base_price: service?.base_price || 0,
    unit: service?.unit || "sqft",
    category: service?.category || "General"
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      await saveService({ ...formData, id: service?.id })
      toast.success(service ? "Service updated" : "Service created")
      setOpen(false)
      if (!service) setFormData({ name: "", price_type: "area", base_price: 0, unit: "sqft", category: "General" })
    } catch (error) {
      toast.error("Failed to save service")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Service
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{service ? "Edit Service" : "Add New Service"}</DialogTitle>
          <DialogDescription>Configure the base details for this service.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label>Service Name</Label>
            <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background/50" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
                <Label>Type</Label>
                <Select value={formData.price_type} onValueChange={(v: any) => setFormData({...formData, price_type: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="area">Area Based</SelectItem>
                        <SelectItem value="fixed">Fixed Price</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="grid gap-2">
                <Label>Unit</Label>
                <Input required value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="bg-background/50" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Base Price</Label>
            <Input type="number" min="0" step="0.01" required value={formData.base_price} onChange={e => setFormData({...formData, base_price: parseFloat(e.target.value)})} className="bg-background/50" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function OptionDialog({ serviceId, option, trigger }: { serviceId: string, option?: ServiceOption, trigger?: React.ReactNode }) {
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [formData, setFormData] = useState({
      name: option?.name || "",
      multiplier: option?.multiplier || 1.0,
      price_override: option?.price_override || undefined
    })
  
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      setIsLoading(true)
      try {
        await saveServiceOption({ ...formData, id: option?.id, service_id: serviceId })
        toast.success(option ? "Option updated" : "Option added")
        setOpen(false)
        if (!option) setFormData({ name: "", multiplier: 1.0, price_override: undefined })
      } catch (error) {
        toast.error("Failed to save option")
      } finally {
        setIsLoading(false)
      }
    }
  
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          {trigger || (
            <Button size="sm" variant="outline">
              <Plus className="mr-2 h-3 w-3" />
              Add Option
            </Button>
          )}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{option ? "Edit Option" : "Add Quality Option"}</DialogTitle>
          </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-2">
                      <Label>Option Name</Label>
                      <Input required placeholder="e.g. Premium, Gold, Economy" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background/50" />
                    </div>            <div className="grid gap-2">
              <Label>Price Multiplier</Label>
              <Input type="number" min="0" step="0.1" required value={formData.multiplier} onChange={e => setFormData({...formData, multiplier: parseFloat(e.target.value)})} className="bg-background/50" />
              <p className="text-xs text-muted-foreground">Multiplies the base price. 1.0 = Base Price, 1.5 = +50%</p>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    )
  }
