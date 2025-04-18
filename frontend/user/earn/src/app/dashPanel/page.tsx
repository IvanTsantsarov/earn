"use client";
import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { File, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductsTable } from './products-table';
import { ProductsTableInactive } from './products-table-inactive';
import { ProductsTableAll } from './products-table-all';
import { getProfiles } from './funcs';
import ModalComponent from './modal';
import ButtonD from '../../component/button';
import { cn } from '@/lib/utils';


export default function ProductsPage({
  searchParams
}: {
  searchParams: { q: string; offset: string };
}) {
  const [products, setProducts] = useState<any>([]);
  const [sharedState, setSharedState] = useState<boolean>(false);
  const search = searchParams.q ?? '';
  const offset = searchParams.offset ?? 0;
  const router = useRouter();
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  const fetchProducts = useCallback(async () => {
    // const token = localStorage.getItem("authToken"); // trash old way
    if (authToken) {
      try {
        const fetchedProducts = await getProfiles(authToken);
        if (fetchedProducts.success === false) {
          // alert("dashPanel/page: removing token"); // trash
          console.log("Failed, Removing token..."); // trash
          clearAuthToken()
          router.push("/dashLogin");
          return;
        }
        console.log("Fetched Products:", fetchedProducts);
        setProducts(fetchedProducts);
      } catch (error) {
        console.error("Error fetching products:", error);
      }
    } else {
      console.log("dashPanel/page:Token null, loging out..."); // trash
      router.push("/dashLogin");
    }
  }, [router]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts,sharedState]);

  const handleTabChange = (value: string) => {
    console.log("Tab changed to:", value);
    fetchProducts();  // Re-fetch data or trigger a re-render
  };


  const [isClicked, setIsClicked] = useState(false)

  useEffect(() => {
    if (isClicked) {
      const timer = setTimeout(() => {
        setIsClicked(false);
      }, 125)

      return () => clearTimeout(timer)
    }
  }, [isClicked])

  const handleClick = () => {
    setIsClicked(true)
  }

  return (
    <Tabs defaultValue="all" onValueChange={handleTabChange}>
      <div className="flex items-center">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="inactive">Inactive</TabsTrigger>
        </TabsList>
        <div className="ml-auto flex items-center gap-2" onClick={() => setSharedState(true)}>

          <Button size="sm" onClick={handleClick} className={cn(
          'transition-colors duration-200 h-8 gap-1',
          isClicked ? 'bg-green-500 hover:bg-green-600' : ''
        )}>
            <PlusCircle className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              Add Profile
            </span>
          </Button>

        </div>
      </div>
      <TabsContent value="all">
        <ProductsTableAll products={products} sharedState={sharedState} setSharedState={setSharedState} />
      </TabsContent>
      <TabsContent value="active">
        <ProductsTable products={products} sharedState={sharedState} setSharedState={setSharedState} />
      </TabsContent>
      <TabsContent value="inactive">
        <ProductsTableInactive products={products} sharedState={sharedState} setSharedState={setSharedState} />
      </TabsContent>
      {sharedState && (
        <ModalComponent sharedState={sharedState} setSharedState={setSharedState} token={authToken} />
      )}
    </Tabs>
  );
}
