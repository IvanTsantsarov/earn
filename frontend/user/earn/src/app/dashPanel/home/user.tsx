'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { Badge } from '@/components/ui/badge';
import { TableCell, TableRow } from '@/components/ui/table';
import Modal from './test';
import { Button } from '@/components/ui/button';
import { getProfileStakeById } from '../funcs';

interface Product {
  id: number;
  id_ext: number;
  valid: number;
  tier: number;
  email: string;
}

interface StakingData {
  staking_all: number;
  rewards_all: number;
  rewards_grow: number;
  coins: {
    coin_id: number;
    coin_abbr: string;
    options: number;
    apr_min: number;
    apr_max: number;
    staking: number;
    balance: number;
    rewards: number;
  }[];
}

export function Product({ product, id1 }: { product: Product, id1: any }) {
  const [hide, setHide] = useState(product.valid ? "hidden md:table-row" : "hidden md:table-row bg-slate-100");
  const [sharedState, setSharedState] = useState<boolean>(false);
  const [token, setToken] = useState<string | null>(null);
  const [products, setProducts] = useState<any>(null);
  const router = useRouter();
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  const get_stats = useCallback(async (retryCount = 0) => {
    // const token = localStorage.getItem("authToken"); // trash old way
    const token = authToken
    setToken(token);
    console.log("Token:", token);
  
    if (token) {
      try {
        const res = await getProfileStakeById(token, id1);
  
        if (res.code === 408) {
          // If status code is 408, retry the request after 1 second
          if (retryCount < 5) {
            console.log(`Retrying... Attempt ${retryCount + 1}`);
            setTimeout(() => get_stats(retryCount + 1), 1000); // Retry after 1 second
          } else {
            // alert("Failed to fetch balance data after 5 attempts. Please try again later.");
          }
          return; // Stop further execution until retries complete
        }
  
        if (res.success === false) {
          console.log("Removing token cause failed Users Main: ", res);
          clearAuthToken();
          router.push("/dashLogin");
          return;
        }
  
        console.log("Fetched Products:", res);
        setProducts(res.data);
        console.log("Set products: ", products);
        
      } catch (error) {
        console.error("Fetch error:", error);
      }
    } else {
      console.log("Users main no token, Removing token..."); // trash
      // alert("dashPanel/home/page 2: removing token"); // trash
      clearAuthToken();
      router.push("/dashLogin");
    }
  }, [router]);
  
  useEffect(() => {
    // console.log("MOUNT"); // trash
    get_stats(); // Call the get_stats on mount
    console.log("token1, products1!: ", token, products);
  }, [get_stats]);
  
  

  useEffect(() => {
    console.log("token, products!: ", token, products);
  }, [token, products]);

  return (
    <>
      <TableRow className={hide}>
        <TableCell className="font-medium">{product.id}</TableCell>
        <TableCell className="font-medium">{product.id_ext}</TableCell>
        <TableCell>
          <Badge variant="outline" className="capitalize">
            {product.valid ? <img src='/ok.svg' className='size-8' /> : <img src='/cancel.svg' className='size-8' /> }
          </Badge>
        </TableCell>
        <TableCell className="hidden md:table-cell">{product.tier}</TableCell>
        <TableCell className="font-medium">{product.email}</TableCell>
        <TableCell className="font-medium">
          <Button variant="outline" onClick={() => setSharedState(true)}>View</Button>
        </TableCell>
      </TableRow>
      {sharedState && (
        <Modal key="asdsadsad" sharedState={sharedState} setSharedState={setSharedState} token={token} id1={id1} products={products}/>
      )}
    </>
  );
}
