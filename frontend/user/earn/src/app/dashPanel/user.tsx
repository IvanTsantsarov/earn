"use client";
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';

export default function User() {

  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="overflow-hidden rounded-full"
        >
          <Image
            src={'/placeholder-user.jpg'}
            width={36}
            height={36}
            alt="Avatar"
            className="overflow-hidden rounded-full"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Welcome!</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuSeparator />
        <DropdownMenuItem className='min-w-full'>
              <button type="submit" className='min-w-full' onClick={() => {
                // console.log("Removing token from users..."); // trash
                // alert("dashPanel/user: removing token"); // trash
                router.push("/dashLogin");
              }}>Sign Out</button>
          </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}