'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ButtonDProps {
  text: string
  className?: string
}

export default function ButtonD({ text, className }: ButtonDProps) {
  const [isClicked, setIsClicked] = useState(false)

  useEffect(() => {
    if (isClicked) {
      const timer = setTimeout(() => {
        setIsClicked(false)
      }, 300)

      return () => clearTimeout(timer)
    }
  }, [isClicked])

  const handleClick = () => {
    setIsClicked(true)
  }

  return (
    <div className="flex items-center justify-center h-screen">
      <button
        onClick={handleClick}
        className={cn(
          'transition-colors duration-200',
          isClicked ? 'bg-green-500 hover:bg-green-600' : 'bg-blue-500 hover:bg-blue-600',
          className
        )}
      >
        {text}
      </button>
    </div>
  )
}