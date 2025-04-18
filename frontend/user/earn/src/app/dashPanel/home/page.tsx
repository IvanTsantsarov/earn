"use client";
import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { getAdminUsers } from '../funcs';
import { ProductsTableAll } from './users';

export default function CustomersPage() {

  // console.log("dashPanel/page.tsx CustomersPage"); // trash

  const [products, setProducts] = useState<any>([]);
  const [token, setToken] = useState<string | null>(null);
  const router = useRouter();
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  const fetchProducts = useCallback(async () => {
    // const token = localStorage.getItem("authToken"); // trash old way
    const token = authToken
    setToken(token);
    // console.log("Token Customer Page:", token); // trash

    if (token) {
      try {
        const fetchedProducts = await getAdminUsers(token);
        // console.log("Users: ", fetchedProducts);
        if (fetchedProducts.success === false) {
          // alert("dashPanel/home/page: removing token"); // trash
          console.error("Removing token! Failed Users: ", fetchedProducts);
          clearAuthToken();
          router.push("/dashLogin");
          return;
        }
        // console.log("Fetched Products:", fetchedProducts);
        setProducts(fetchedProducts);
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    } else {
      console.error("Dashpanel home failed, Removing token..."); // trash
      clearAuthToken();
      router.push("/dashLogin");
    }
  }, [router]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const [test, setTest] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>View all users and their staking profiles.</CardDescription>
      </CardHeader>
      <CardContent>
      <ProductsTableAll products={products} />
      </CardContent>
    </Card>
  );
}
