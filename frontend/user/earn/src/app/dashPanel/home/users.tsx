'use client';

import {
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  Table,
  TableCell,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Product } from './user';


export function ProductsTableAll({
  products,
}: {
  products: any;
}) {
  console.log("dashPanel/home/users.tsx ProductsTableAll Products: ", products); // trash

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle>All Users And Their Profiles</CardTitle>
        <CardDescription>
          Look at the users and their stats.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-center overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="hidden md:table-row">
                <TableHead>ID</TableHead>
                <TableHead>ID Ext</TableHead>
                <TableHead className="hidden md:table-cell">Valid</TableHead>
                <TableHead className="hidden md:table-cell">Tier</TableHead>
                <TableHead className="hidden md:table-cell">Name</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product: any) => (
                <TableRow key={product.id} className="sm:hidden flex flex-col items-center mb-6 p-4 rounded-lg border bg-background">
                  <TableCell>
                    <span className="font-bold">ID:</span> {product.id}
                  </TableCell>
                  <TableCell>
                    <span className="font-bold">ID Ext:</span> { product.id_ext }
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Valid:</span> { product.valid ? "Valid" : "Invalid" }
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Tier:</span> {product.tier}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Name:</span> {product.name}
                  </TableCell>
                </TableRow>
              ))}
              {products.map((product: any) => (
                <Product key={product.id} product={product} id1={product.id}/>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
