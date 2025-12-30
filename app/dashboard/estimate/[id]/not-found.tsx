import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileX, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function EstimateNotFound() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md w-full">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
            <FileX className="h-8 w-8 text-destructive" />
          </div>
          <h2 className="mt-4 text-xl font-semibold">Estimate Not Found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            The estimate you&apos;re looking for doesn&apos;t exist or you don&apos;t have permission to view it.
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/estimates">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Estimates
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
