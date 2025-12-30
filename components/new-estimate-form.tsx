"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { saveEstimate } from "@/app/actions"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RoomCard } from "@/components/room-card"
import { PROPERTY_TYPES, calculateRoomAreas, formatCurrency } from "@/lib/pricing-data"
import type { Room, UserService } from "@/lib/types"
import { Loader2, Plus, FileText, ArrowRight } from "lucide-react"

// Simple ID generator to avoid crypto.randomUUID issues
const generateId = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

interface ClientInfo {
  name: string
  address: string
  phone: string
  propertyType: string
}

interface NewEstimateFormProps {
  availableServices: UserService[]
}

export function NewEstimateForm({ availableServices }: NewEstimateFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<"client" | "rooms" | "review">("client")
  const [clientInfo, setClientInfo] = useState<ClientInfo>({
    name: "",
    address: "",
    phone: "",
    propertyType: "Residential",
  })
  const [rooms, setRooms] = useState<Room[]>([])

  const addRoom = () => {
    const newRoom: Room = {
      id: generateId(),
      type: "Bedroom",
      length: 12,
      breadth: 10,
      height: 10,
      services: [],
      subtotal: 0,
    }
    setRooms((prev) => [...prev, newRoom])
  }

  const updateRoom = (roomId: string, updates: Partial<Room>) => {
    setRooms((prevRooms) =>
      prevRooms.map((room) => {
        if (room.id === roomId) {
          // Merge updates into room
          const updatedRoom = { ...room, ...updates }
          
          // Ensure dimensions are numbers
          const length = Number(updatedRoom.length) || 0
          const breadth = Number(updatedRoom.breadth) || 0
          const height = Number(updatedRoom.height) || 0
          
          // Ensure services array exists
          const currentServices = updatedRoom.services || []

          const areas = calculateRoomAreas(length, breadth, height)

          // Helper to calculate cost for a single service instance
          const getServiceCost = (serviceItem: any) => {
             if (!availableServices || availableServices.length === 0) return 0;

             const serviceDef = availableServices.find(s => 
                s.name.trim().toLowerCase() === serviceItem.name.trim().toLowerCase()
             )
             if (!serviceDef) return 0
             
             // Match quality option case-insensitively too
             const option = serviceDef.options.find(o => 
                o.name.trim().toLowerCase() === serviceItem.quality.trim().toLowerCase()
             )
             const multiplier = option?.multiplier ?? 1.0
             const priceOverride = option?.price_override

             let baseCost = 0
             // Check for null explicitly as SQLite returns null for empty fields
             if (priceOverride !== undefined && priceOverride !== null && priceOverride !== 0) {
                 return Number(priceOverride) * (Number(serviceItem.quantity) || 1)
             } else {
                 const basePrice = Number(serviceDef.base_price) || 0
                 const quantity = Number(serviceItem.quantity) || 1

                 if (serviceDef.price_type === 'fixed') {
                     baseCost = basePrice * quantity
                 } else {
                     // Area based
                     let area = areas.floorArea || 0
                     const name = serviceDef.name.toLowerCase()
                     if (name.includes("ceiling")) area = areas.ceilingArea
                     else if (name.includes("wall") || name.includes("paint") || name.includes("putty")) area = areas.wallArea
                     else if (name.includes("tiles") && !name.includes("floor")) area = areas.tilesArea
                     
                     baseCost = area * basePrice * quantity
                 }
             }
             
             return baseCost * multiplier
          }

          // Update each service with its calculated cost
          updatedRoom.services = currentServices.map((service) => ({
            ...service,
            cost: getServiceCost(service),
          }))
          
          // Calculate new subtotal
          updatedRoom.subtotal = updatedRoom.services.reduce(
            (sum, service) => sum + (service.cost || 0),
            0,
          )
          
          return updatedRoom
        }
        return room
      }),
    )
  }

  const removeRoom = (roomId: string) => {
    setRooms((prev) => prev.filter((room) => room.id !== roomId))
  }

  const duplicateRoom = (roomId: string) => {
    setRooms((prev) => {
        const roomToDuplicate = prev.find((room) => room.id === roomId)
        if (roomToDuplicate) {
          const newRoom = {
            ...roomToDuplicate,
            id: generateId(),
          }
          return [...prev, newRoom]
        }
        return prev
    })
  }

  const totalCost = rooms.reduce((sum, room) => sum + room.subtotal, 0)

  const validateClientInfo = () => {
    if (!clientInfo.name.trim()) {
      toast.error("Client name is required")
      return false
    }
    if (!clientInfo.address.trim()) {
      toast.error("Client address is required")
      return false
    }
    if (!clientInfo.phone.trim()) {
      toast.error("Phone number is required")
      return false
    }
    return true
  }

  const validateRooms = () => {
    if (rooms.length === 0) {
      toast.error("At least one room is required")
      return false
    }
    for (const room of rooms) {
      if (room.services.length === 0) {
        toast.error(`Room "${room.type}" needs at least one service`)
        return false
      }
    }
    return true
  }

  const handleNext = () => {
    if (step === "client" && validateClientInfo()) {
      setStep("rooms")
    } else if (step === "rooms" && validateRooms()) {
      // Force one last update to ensure all costs are sync'd
      setRooms(prev => [...prev]);
      setStep("review")
    }
  }

  const handleBack = () => {
    if (step === "rooms") {
      setStep("client")
    } else if (step === "review") {
      setStep("rooms")
    }
  }

  const handleSaveEstimate = async () => {
    setIsLoading(true)

    try {
      const estimateId = await saveEstimate({
        clientInfo,
        rooms,
        totalCost,
      });

      toast.success("Estimate saved successfully")
      router.push(`/dashboard/estimate/${estimateId}`)
    } catch (error) {
      console.error("Error saving estimate:", error)
      toast.error("Failed to save estimate")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Progress indicator */}
      <div className="flex items-center justify-center gap-2">
        {["client", "rooms", "review"].map((s, i) => (
          <div key={s} className="flex items-center">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                step === s
                  ? "bg-primary text-primary-foreground"
                  : i < ["client", "rooms", "review"].indexOf(step)
                    ? "bg-primary/20 text-primary"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}
            </div>
            {i < 2 && <div className="mx-2 h-0.5 w-8 bg-muted" />}
          </div>
        ))}
      </div>

      {/* Step 1: Client Information */}
      {step === "client" && (
        <Card>
          <CardHeader>
            <CardTitle>Client Information</CardTitle>
            <CardDescription>Enter the client and property details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="clientName">Client Name *</Label>
                <Input
                  id="clientName"
                  placeholder="Enter client name"
                  value={clientInfo.name}
                  onChange={(e) => setClientInfo({ ...clientInfo, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  placeholder="+91 98765 43210"
                  value={clientInfo.phone}
                  onChange={(e) => setClientInfo({ ...clientInfo, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Property Address *</Label>
              <Input
                id="address"
                placeholder="Enter property address"
                value={clientInfo.address}
                onChange={(e) => setClientInfo({ ...clientInfo, address: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="propertyType">Property Type</Label>
              <Select
                value={clientInfo.propertyType}
                onValueChange={(value) => setClientInfo({ ...clientInfo, propertyType: value })}
              >
                <SelectTrigger id="propertyType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROPERTY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end pt-4">
              <Button onClick={handleNext}>
                Continue to Rooms
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Room Configuration */}
      {step === "rooms" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Configure Rooms</h3>
              <p className="text-sm text-muted-foreground">Add rooms and select services for each</p>
            </div>
            <Button onClick={addRoom}>
              <Plus className="mr-2 h-4 w-4" />
              Add Room
            </Button>
          </div>

          {rooms.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Plus className="h-6 w-6 text-primary" />
                </div>
                <p className="mt-4 text-sm text-muted-foreground">No rooms added yet</p>
                <Button onClick={addRoom} className="mt-4" size="sm">
                  Add Your First Room
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {rooms.map((room, index) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  index={index}
                  availableServices={availableServices}
                  onUpdate={(updates) => updateRoom(room.id, updates)}
                  onRemove={() => removeRoom(room.id)}
                  onDuplicate={() => duplicateRoom(room.id)}
                />
              ))}
            </div>
          )}

          {rooms.length > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="flex items-center justify-between py-4">
                <span className="font-medium">Total Estimate</span>
                <span className="text-2xl font-bold text-primary">{formatCurrency(totalCost)}</span>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={handleBack}>
              Back
            </Button>
            <Button onClick={handleNext} disabled={rooms.length === 0}>
              Review Estimate
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Review */}
      {step === "review" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Review Estimate</CardTitle>
              <CardDescription>Review the details before saving</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Client</h4>
                  <p className="mt-1 font-medium">{clientInfo.name}</p>
                  <p className="text-sm text-muted-foreground">{clientInfo.phone}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Property</h4>
                  <p className="mt-1 font-medium">{clientInfo.propertyType}</p>
                  <p className="text-sm text-muted-foreground">{clientInfo.address}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="mb-4 font-medium">Rooms Summary</h4>
                <div className="space-y-3">
                  {rooms.map((room, index) => (
                    <div key={room.id} className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                      <div>
                        <p className="font-medium">
                          Room {index + 1}: {room.type}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {room.length}&apos; x {room.breadth}&apos; x {room.height}&apos; • {room.services.length}{" "}
                          services
                        </p>
                      </div>
                      <span className="font-semibold">{formatCurrency(room.subtotal)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold">Total Cost</span>
                  <span className="text-2xl font-bold text-primary">{formatCurrency(totalCost)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={handleBack}>
              Back
            </Button>
            <Button onClick={handleSaveEstimate} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <FileText className="mr-2 h-4 w-4" />
                  Save Estimate
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
