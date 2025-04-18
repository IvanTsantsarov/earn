'use client'

import { useState } from 'react'
import { cn } from "@/lib/utils"

interface PaginationDemoProps {
  totalPages: number;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  of: string;
  pages: string;
  refreshFunction:any
}

export default function PaginationDemo({ totalPages, currentPage, setCurrentPage, of, pages, refreshFunction }: PaginationDemoProps) {

  const handlePrevious = () => {
    //@ts-ignore
    setCurrentPage((prev) => (prev > 1 ? prev - 1 : prev))
    // console.log('Page prev.')  // trash
    if (refreshFunction) {
      refreshFunction() 
    }
  }

  const handleNext = () => {
    //@ts-ignore
    setCurrentPage((prev) => (prev < totalPages ? prev + 1 : prev))
    // console.log('Page next.')  // trash
    if (refreshFunction) { 
      refreshFunction() 
    }
  }

  return (
    <div className="flex">
      <div className= "py-2 px-4 rounded-lg flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="bg-white w-10 h-10 flex items-center justify-center rounded-md shadow-sm">
            <span className="text-sm font-medium">{currentPage}</span>
          </div>
          <span className="text-sm text-muted-foreground">{of} {totalPages} {pages}</span>
        </div>
        <div className="flex gap-1">
          <button
            onClick={handlePrevious}
            className={cn(
              "w-10 h-10 flex items-center justify-center transition-colors bg-white rounded-md shadow-sm",
              currentPage === 1 ? "text-gray-300" : "text-gray-600 hover:bg-gray-50"
            )}
            disabled={currentPage <= 1}
          >
            <ArrowIcon direction="left" />
          </button>
          <button
            onClick={handleNext}
            className={cn(
              "w-10 h-10 flex items-center justify-center transition-colors bg-white rounded-md shadow-sm",
              currentPage === totalPages ? "text-gray-300" : "text-gray-600 hover:bg-gray-50"
            )}
            disabled={currentPage >= totalPages}
          >
            <ArrowIcon direction="right" />
          </button>
        </div>
      </div>
    </div>
  )
}

interface ArrowIconProps {
  direction: 'left' | 'right'
}

function ArrowIcon({ direction }: ArrowIconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={direction === 'left' ? 'rotate-180' : ''}
    >
      <path d="M9.29289 18.7071C8.90237 18.3166 8.90237 17.6834 9.29289 17.2929L14.5858 12L9.29289 6.70711C8.90237 6.31658 8.90237 5.68342 9.29289 5.29289C9.68342 4.90237 10.3166 4.90237 10.7071 5.29289L16.7071 11.2929C17.0976 11.6834 17.0976 12.3166 16.7071 12.7071L10.7071 18.7071C10.3166 19.0976 9.68342 19.0976 9.29289 18.7071Z" />
    </svg>
  )
}

