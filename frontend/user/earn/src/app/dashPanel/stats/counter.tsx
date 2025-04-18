'use client'

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function Counter({ initialValue = 1 }: { initialValue?: number }) {
  const [count, setCount] = useState(initialValue)

  const increment = () => setCount(prev => prev + 1)
  const decrement = () => setCount(prev => Math.max(0, prev - 1))

  return (
    <div className="inline-flex items-center border rounded-md">
      <Button 
        variant="ghost" 
        size="icon"
        onClick={decrement}
        aria-label="Decrease number"
        className="px-2"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="w-12 text-center text-lg font-semibold">
        {count}
      </div>
      <Button 
        variant="ghost" 
        size="icon"
        onClick={increment}
        aria-label="Increase number"
        className="px-2"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}