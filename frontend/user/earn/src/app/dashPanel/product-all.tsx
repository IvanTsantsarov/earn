import React from 'react';
import { coinLogos } from "@/store/common";
import { useAuthStore } from "@/store/authStore";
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
import { deleteProfileById } from './funcs';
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
  const [hide, setHide] = useState(product.valid ? "hidden md:table-row" : "hidden md:table-row bg-slate-100 line-through");
  const [active, setActive] = useState(product.valid);
  const [token, setToken] = useState<any>([]);
  const [sharedState1, setSharedState1] = useState<boolean>(false);
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  
  // Determine the row background based on whether it's the newest and valid
  const [latest, setLatest] = useState(
    newest ? (product.valid ? "bg-green-100" : "bg-red-200 line-through") : ""
  );

  const handleDelete = async (event: React.FormEvent) => {
    // const token = localStorage.getItem("authToken"); // trash old way
    const token =  authToken
    event.preventDefault();
    await deleteProfileById(product.id, token);
    setHide("hidden md:table-row bg-slate-100 line-through");
    setActive(false);

    // If it's the newest inactive product, change the background to dark green
    if (newest) {
      setLatest("bg-red-200 line-through");
    }
  };

  const handleActivate = async (event: React.FormEvent) => {
    const token = authToken
    event.preventDefault();
    await activateProfileById(product.id, token);
    setHide("hidden md:table-row");
    setActive(true);

    // Update the background to light green if it's the newest active product
    if (newest) {
      setLatest("bg-green-100");
    }
  };

  const handleEdit = async (event: React.FormEvent) => {
    const token = authToken
    event.preventDefault();
    setSharedState1(true);
  };

  useEffect(() => {
    // const token = localStorage.getItem("authToken"); // trash old way
    const token = authToken
    setToken(token);
    console.log("Token:", token);
  }, []);

  return (

    <>
    {sharedState1 && (
        <ModalComponent sharedState1={sharedState1} setSharedState1={setSharedState1} sharedState={sharedState} setSharedState={setSharedState} token={token} abbr={product.abbr} apr={product.apr} min_plc={product.min} valid={product.valid} id={product.id} redemp={product.redemption} />
      )}
    <TableRow className={`${hide} ${latest}`}>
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
            <DropdownMenuItem className={active ? `hidden` : ``}>
              <form onSubmit={handleActivate} className='min-w-full'>
                <button type="submit" className='min-w-full'>Activate</button>
              </form>
            </DropdownMenuItem>
            <DropdownMenuItem className={!active ? `hidden` : ``}>
              <form onSubmit={handleDelete} className='min-w-full'>
                <button type="submit" className='min-w-full'>Deactivate</button>
              </form>
            </DropdownMenuItem>
            <DropdownMenuItem>
            <form onSubmit={handleEdit} className={ product.fixed? 'hidden' : 'min-w-full'}>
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
