import Image from 'next/image';
import { useState, useEffect } from 'react';
import { coinLogos } from "@/store/common";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { TableCell, TableRow } from '@/components/ui/table';
import Modal from './modal';
import { formatFloat } from '@/utils/format.js';

interface Product {
  id: string;
  user_id: string;
  user: string;
  stake_id: string;
  abbr: string;
  kind: number;
  amount: number;
  dt: string;
  dt_end: string;
  payed:boolean;
  ext_id: string;
}

const kinds = [
  "/icon_stake.svg", 
  "/icon_unstake.svg", 
  "/icon_reward.svg", 
  "/icon_penalty.svg", 
  "/icon_payment.svg"
];

export function Product({ product, newest }: { product: Product; newest: boolean }) {
  const [latest, setLatest] = useState(newest ? "bg-green-300" : "");
  const [modalVisible, setModalVisible] = useState(false);

  const toggleModal = () => setModalVisible(!modalVisible);

  /*
  useEffect(() => {
    setLatest(newest ? "bg-green-300" : "");
  }, [newest]); // Re-run this effect whenever `newest` changes

  console.log("newest: ", newest, latest);
  */

  return (
    <>
      <TableRow className={`hidden md:table-row ${latest}`}>
        <TableCell className="hidden sm:table-cell">
          <td align="left"> 
              <img
                alt="Coin logo"
                className="aspect-square rounded-md object-cover size-8"
                src={coinLogos[product.abbr] || coinLogos["CHANGE"]}
              />
          </td>
          <td align="right"> <label >{product.abbr}</label></td>
        </TableCell>
        <TableCell 
          className="hidden sm:table-cell cursor-pointer text-blue-600 hover:underline" 
          onClick={toggleModal}
        >
          <Button className='bg-slate-200 text-black hover:text-white'>{product.stake_id}</Button>
        </TableCell>
        <TableCell>
          <Badge variant="outline" className="capitalize">
            <img
              alt={kinds[product.kind]}
              className="aspect-square rounded-md object-cover size-8"
              src={kinds[product.kind]}
            />
          </Badge>
        </TableCell>
        <TableCell className="hidden md:table-cell">{formatFloat(product.amount)}</TableCell>
        <TableCell className="hidden md:table-cell">{product.dt}</TableCell>
        <TableCell className="hidden md:table-cell">{product.dt_end}</TableCell>
        <TableCell className="hidden md:table-cell">({product.user_id}) {product.user}</TableCell>
        <TableCell className="hidden md:table-cell">{product.ext_id}</TableCell>
      </TableRow>

      {modalVisible && (
        <Modal 
          sharedState={modalVisible} 
          setSharedState={setModalVisible} 
          id1={product.stake_id} 
        />
      )}
    </>
  );
}
