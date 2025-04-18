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
import { Product } from './product-all';
import { Button } from '@/components/ui/button';

export function ProductsTableAll({
  products,
  sharedState,
  setSharedState
}: {
  products: any;
  sharedState: any;
  setSharedState: any;
}) {
  console.log("dashPanel/products-table-all ProductsTableAll Products: ", products); // trash

  // Find the product with the largest ID
  const maxId = Math.max(...products.map((product: any) => product.id));

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle>All Staking Profiles</CardTitle>
        <CardDescription>
          Manage your all of your profiles - both active AND inactive, and view their stats.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-center overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="hidden md:table-row">
                <TableHead className="w-[100px]">
                  <span className="sr-only">abbr</span>
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Fixed/Flexible</TableHead>
                <TableHead className="hidden md:table-cell">APR (%)</TableHead>
                <TableHead className="hidden md:table-cell">Min staking value</TableHead>
                <TableHead className="hidden md:table-cell">Redemption (days)</TableHead>
                <TableHead className="hidden md:table-cell">Maturity (days)</TableHead>
                <TableHead className="hidden md:table-cell">Penalty (%)</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product: any) => (
                <TableRow key={product.id} className="sm:hidden flex flex-col items-center mb-6 p-4 rounded-lg border bg-background">
                  <TableCell>
                    <span className="font-bold">Name:</span> {product.abbr}
                  </TableCell>
                  <TableCell>
                    <span className="font-bold">Fixed/Flexible:</span> {product.fixed ? <img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          src="https://cryptologos.cc/logos/multi-collateral-dai-dai-logo.svg"
        /> : <img
        alt="Product image"
        className="aspect-square rounded-md object-cover size-8"
        src="/flexible.svg"
      />}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">APR:</span> {product.apr}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Min:</span> {product.min}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Redemption:</span> {product.redemption}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Maturity:</span> {product.maturity}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Penalty:</span> {product.penalty}
                  </TableCell>
                  <TableCell>
                    <Button variant="outline">Actions</Button>
                  </TableCell>
                </TableRow>
              ))}
              {products.map((product: any) => (
                <Product key={product.id} product={product} newest={product.id === maxId} sharedState={sharedState} setSharedState={setSharedState} />
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
