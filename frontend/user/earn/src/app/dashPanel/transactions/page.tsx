"use client";
import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { ProductsTableAll } from './transactions';

// This is called when dashboard transaction tab is selected
  export default function CustomersPage() {

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transactions</CardTitle>
        <CardDescription>View all transactions and their orders.</CardDescription>
      </CardHeader>
      <CardContent>
        <ProductsTableAll/>
      </CardContent>
    </Card>
  );
}
