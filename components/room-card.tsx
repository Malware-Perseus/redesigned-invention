"use client"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  ROOM_TYPES,
  calculateRoomAreas,
  formatCurrency,
} from "@/lib/pricing-data"
import type { Room, RoomService, UserService } from "@/lib/types"
import { Trash2, Copy, ChevronDown, ChevronUp, Plus, Minus } from "lucide-react"
import { useState } from "react"

interface RoomCardProps {
  room: Room
  index: number
  availableServices: UserService[]
  onUpdate: (updates: Partial<Room>) => void
  onRemove: () => void
  onDuplicate: () => void
}

export function RoomCard({ room, index, availableServices, onUpdate, onRemove, onDuplicate }: RoomCardProps) {
  const [isOpen, setIsOpen] = useState(true)
  const [servicesOpen, setServicesOpen] = useState(false)

  const areas = calculateRoomAreas(room.length, room.breadth, room.height)

  const addService = (serviceDef: UserService) => {
    if (room.services.some((s) => s.name === serviceDef.name)) return

    // Find default option (usually the one with multiplier 1.0 or the first one)
    const defaultOption = serviceDef.options.find(o => o.multiplier === 1.0) || serviceDef.options[0]

    const newService: RoomService = {
      name: serviceDef.name,
      quantity: 1,
      quality: defaultOption?.name || "Standard",
      cost: 0,
    }

    onUpdate({ services: [...room.services, newService] })
  }

  const removeService = (serviceName: string) => {
    onUpdate({ services: room.services.filter((s) => s.name !== serviceName) })
  }

  const updateService = (serviceName: string, updates: Partial<RoomService>) => {
    onUpdate({
      services: room.services.map((s) => (s.name === serviceName ? { ...s, ...updates } : s)),
    })
  }

  const unselectedServices = availableServices.filter((s) => !room.services.some((rs) => rs.name === s.name))

  return (
    <Card>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 p-0 hover:bg-transparent">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                  {index + 1}
                </span>
                <span className="font-semibold">{room.type}</span>
                <Badge variant="secondary" className="ml-2">
                  {formatCurrency(room.subtotal)}
                </Badge>
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={onDuplicate} title="Duplicate room">
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onRemove}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CollapsibleContent>
          <CardContent className="space-y-6">
            {/* Room Type and Dimensions */}
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2">
                <Label>Room Type</Label>
                <Select value={room.type} onValueChange={(value) => onUpdate({ type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROOM_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Length (ft)</Label>
                <Input
                  type="number"
                  min={1}
                  value={room.length}
                  onChange={(e) => onUpdate({ length: Number(e.target.value) || 1 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Breadth (ft)</Label>
                <Input
                  type="number"
                  min={1}
                  value={room.breadth}
                  onChange={(e) => onUpdate({ breadth: Number(e.target.value) || 1 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Height (ft)</Label>
                <Input
                  type="number"
                  min={1}
                  value={room.height}
                  onChange={(e) => onUpdate({ height: Number(e.target.value) || 1 })}
                />
              </div>
            </div>

            {/* Calculated Areas */}
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 sm:grid-cols-4">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Floor Area</p>
                <p className="font-medium">{areas.floorArea} sqft</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Wall Area</p>
                <p className="font-medium">{areas.wallArea} sqft</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Ceiling</p>
                <p className="font-medium">{areas.ceilingArea} sqft</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Paint Area</p>
                <p className="font-medium">{areas.paintArea} sqft</p>
              </div>
            </div>

            {/* Services */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Services</Label>
                <Collapsible open={servicesOpen} onOpenChange={setServicesOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="mr-1 h-3 w-3" />
                      Add Service
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>
              </div>

              <Collapsible open={servicesOpen} onOpenChange={setServicesOpen}>
                <CollapsibleContent>
                  <div className="mb-3 flex flex-wrap gap-2 rounded-lg border p-3 max-h-48 overflow-y-auto">
                    {unselectedServices.length === 0 ? (
                      <p className="text-sm text-muted-foreground">All services selected</p>
                    ) : (
                      unselectedServices.map((service) => (
                        <Button
                          key={service.id}
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            addService(service)
                            setServicesOpen(false)
                          }}
                          className="h-7 text-xs"
                        >
                          <Plus className="mr-1 h-3 w-3" />
                          {service.name}
                        </Button>
                      ))
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {room.services.length === 0 ? (
                <div className="rounded-lg border border-dashed p-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    No services selected. Click &quot;Add Service&quot; to begin.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {room.services.map((service) => (
                    <ServiceRow
                      key={service.name}
                      service={service}
                      serviceDef={availableServices.find(s => s.name === service.name)}
                      onUpdate={(updates) => updateService(service.name, updates)}
                      onRemove={() => removeService(service.name)}
                    />
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

interface ServiceRowProps {
  service: RoomService
  serviceDef?: UserService
  onUpdate: (updates: Partial<RoomService>) => void
  onRemove: () => void
}

function ServiceRow({ service, serviceDef, onUpdate, onRemove }: ServiceRowProps) {
  if (!serviceDef) return null

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{service.name}</p>
        <p className="text-xs text-muted-foreground">
          {formatCurrency(serviceDef.base_price || 0)} / {serviceDef.unit || "unit"}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Select value={service.quality} onValueChange={(value) => onUpdate({ quality: value })}>
          <SelectTrigger className="h-8 w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {serviceDef.options.map((option) => (
              <SelectItem key={option.id} value={option.name}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-transparent"
            onClick={() => onUpdate({ quantity: Math.max(1, service.quantity - 1) })}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <Input
            type="number"
            min={1}
            value={service.quantity}
            onChange={(e) => onUpdate({ quantity: Number(e.target.value) || 1 })}
            className="h-8 w-14 text-center"
          />
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-transparent"
            onClick={() => onUpdate({ quantity: service.quantity + 1 })}
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>

        <span className="w-24 text-right text-sm font-semibold">{formatCurrency(service.cost)}</span>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}