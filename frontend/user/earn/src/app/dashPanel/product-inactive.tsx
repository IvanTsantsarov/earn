import React from 'react';
import { useAuthStore } from "@/store/authStore";
import { coinLogos } from "@/store/common";
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { TableCell, TableRow } from '@/components/ui/table';
import { activateProfileById } from './funcs';
import ModalComponent from './modal1';


interface Product {
  id: string;
  abbr: string;
  fixed: boolean;
  valid: boolean;
  apr: number;
  min: number;
  redemption: string;
  maturity: string;
  penalty: string;
}


export function Product({ product, newest, sharedState, setSharedState }: { product: Product, newest: boolean, sharedState: any, setSharedState: any }) {
  const [hide, setHide] = useState("hidden md:table-row");
  const [latest, setLatest] = useState(newest ? "bg-green-100" : "");
  const [token, setToken] = useState<any>([]);
  const [sharedState1, setSharedState1] = useState<boolean>(false);
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();


  const handleActivate = async (event: React.FormEvent) => {
    // const token = localStorage.getItem("authToken"); // trash old way
    const token = authToken
    event.preventDefault();
    await activateProfileById(product.id, token);
    // Optionally, handle any additional logic after deletion, such as updating the UI
    setHide("hidden");
  };

  const handleEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSharedState1(true);
  };

  return (
    <>
    {sharedState1 && (
        <ModalComponent sharedState1={sharedState1} setSharedState1={setSharedState1} sharedState={sharedState} setSharedState={setSharedState} token={token} abbr={product.abbr} apr={product.apr} min_plc={product.min} valid={product.valid} id={product.id} redemp={product.redemption}/>
      )}

<TableRow className={product.valid ? 'hidden' : `${hide} ${latest}`}>
      <TableCell className="hidden sm:table-cell">
        <img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          //@ts-ignore
          src={`${coinLogos[product.abbr]}`}
        />
      </TableCell>
      <TableCell className="font-medium">{product.abbr}</TableCell>
      <TableCell>
        <Badge variant="outline" className="capitalize">
        {product.fixed ? <img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          src="/fixed.svg"
        /> : <img
        alt="Product image"
        className="aspect-square rounded-md object-cover size-8"
        src="/flexible.svg"
      />}
        </Badge>
      </TableCell>
      <TableCell className="hidden md:table-cell">{`${product.apr}%`}</TableCell>
      <TableCell className="hidden md:table-cell">{product.min}</TableCell>
      <TableCell className="hidden md:table-cell">
        {product.redemption}
      </TableCell>
      <TableCell className="hidden md:table-cell">
        {product.maturity}
      </TableCell>
      <TableCell className="hidden md:table-cell">
        {product.penalty}
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button aria-haspopup="true" size="icon" variant="ghost">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem >
              <form onSubmit={handleActivate} className='min-w-full'>
                <button type="submit" className='min-w-full'>Activate</button>
              </form>
            </DropdownMenuItem>
            <DropdownMenuItem>
            <form onSubmit={handleEdit} className='min-w-full'>
                <button type="submit" className='min-w-full'>Edit</button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>

    </>
  );
}
