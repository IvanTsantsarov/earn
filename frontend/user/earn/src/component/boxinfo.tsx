import React from 'react';
import { useState } from "react";
import { Label } from '@/components/ui/label';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
  } from "@/components/ui/tooltip";
import { AiOutlineInfoCircle } from "react-icons/ai";
import { Button } from "@/components/ui/button";

interface BoxProps {
    data: string; // Update the type according to your data structure
    data1: string | undefined; // Update the type according to your data structure
    data3: any;
}

const BoxInfo: React.FC<BoxProps> = ({ data, data1, data3 }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col space-y-1.5">
        <div className='flex flex-row gap-1 items-center'>
        <Label htmlFor="name">{data}</Label> <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
        <span onClick={() => setOpen(!open)}><AiOutlineInfoCircle className='text-gra size-4'/></span>
        </TooltipTrigger>
        <TooltipContent className='bg-[#EEECF9] cursor-pointer' onClick={() => setOpen(false)} >
          <p className='max-w-80 text-gra'>{data3}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
        </div>
      <div className="w-full h-10 border-gray-300 border-2 bg-gray-200 flex items-center rounded-lg p-3 justify-between select-none">
        <h1 className="select-none" id="name">
          {data1}
        </h1>
      </div>
    </div>
  );
}

export default BoxInfo;
