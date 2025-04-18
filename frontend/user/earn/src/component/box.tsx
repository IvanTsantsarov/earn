import React from 'react';
import { Label } from '@/components/ui/label';

interface BoxProps {
    data: string; // Update the type according to your data structure
    data1: string | undefined; // Update the type according to your data structure
}

const Box: React.FC<BoxProps> = ({ data, data1 }) => {
  return (
    <div className="flex flex-col space-y-1.5">
        <Label htmlFor="name">{data}</Label>
      <div className="w-full h-10 border-gray-300 border-2 bg-gray-200 flex items-center rounded-lg p-3 justify-between select-none">
        <h1 className="select-none" id="name">
          {data1}
        </h1>
      </div>
    </div>
  );
}

export default Box;
