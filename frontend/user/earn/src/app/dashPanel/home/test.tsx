"use client";
import React, { useState } from 'react';
import { Circle } from 'lucide-react';
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  Table,
  TableCell,
} from '@/components/ui/table';

interface ModalProps {
  sharedState: boolean;
  setSharedState: (close: boolean) => void;
  token: string | null;
  id1: any;
  products: any;
}

interface Profile {
  id: number;
  fixed: boolean;
  min: number;
  apr: number;
  maturity: number;
  penalty: number;
  redemption: number;
}

const Modal: React.FC<ModalProps> = ({ sharedState, setSharedState, token, id1, products }) => {
  const closeModal = () => {
    setSharedState(false);
    document.body.classList.remove('overflow-y-hidden');
  };

  const [showStake, setShowStake] = useState(true);
  const [response, setResponse] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState(false);

  const close = () => {
    setSharedState(!sharedState);
    setShowStake(false);
  }

    // Ensure 'products' is not null before rendering
  if (!products) {
    return (
      <div
        id="modelConfirm"
        className={`fixed z-50 inset-0 bg-gray-900 bg-opacity-60 overflow-y-auto h-full w-full px-4 ${sharedState ? 'block' : 'hidden'}`}
      >
        <div className="relative top-7 mx-auto shadow-xl rounded-md bg-white w-[90%]">
          <div className="flex justify-between items-baseline p-2">
            <button
              onClick={closeModal}
              type="button"
              className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
            >
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                ></path>
              </svg>
            </button>
          </div>

          <div className="p-6 pt-0 w-full">
            <div>No product data available.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id="modelConfirm"
      className={`fixed z-50 inset-0 bg-gray-900 bg-opacity-60 overflow-y-auto h-full w-full px-4 ${sharedState ? 'block' : 'hidden'}`}
    >
      <div className="relative top-7 mx-auto shadow-xl rounded-md bg-white w-[90%]">
        <div className="flex justify-between items-baseline p-2">
          <div>
          </div>
          <div>
          </div>
          <div>
            <button
              onClick={closeModal}
              type="button"
              className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
            >
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                ></path>
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 pt-0 w-full">
          <form className='w-full max-w-full'>
            <Card>
              <CardHeader className="text-center space-y-5">
                <CardTitle>All stakes: ${products.staking_all}</CardTitle>
                <CardTitle>Total Rewards: ${products.rewards_all}</CardTitle>
                <CardTitle>Total Growth: ${products.rewards_grow}</CardTitle>
                <CardDescription>
                  Total User Stats:
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center overflow-x-auto">
                  <Table className="min-w-full">
                    <TableHeader>
                      <TableRow className="hidden md:table-row">
                        <TableHead>Asset</TableHead>
                        <TableHead>Staking Options</TableHead>
                        <TableHead className="hidden md:table-cell">EST. APR</TableHead>
                        <TableHead className="hidden md:table-cell">Staking Balance</TableHead>
                        <TableHead className="hidden md:table-cell">Wallet balance</TableHead>
                        <TableHead className="hidden md:table-cell">Total Rewards</TableHead>
                        <TableHead className="hidden md:table-cell">Reward value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="sm:hidden flex flex-col items-center mb-6 p-4 rounded-lg border bg-background">
                        <TableCell>
                          <span className="font-bold">Asset:</span> {products?.coins?.[0]?.coin_abbr}
                        </TableCell>
                        <TableCell>
                          <span className="font-bold">Staking Options:</span> {
                            products?.coins?.[0]?.options === 0 ? "Flexible" :
                            products?.coins?.[0]?.options === 1 ? "Fixed" :
                            products?.coins?.[0]?.options === 2 ? "Flexible, Fixed" :
                            `Fixed`
                          }
                        </TableCell>
                        <TableCell className="md:hidden">
                          <span className="font-bold">EST. APR:</span> { products?.coins?.[0]?.apr_min }
                        </TableCell>
                        <TableCell className="md:hidden">
                          <span className="font-bold">Staking Balance:</span> {products?.coins?.[0]?.staking}
                        </TableCell>
                        <TableCell className="md:hidden">
                          <span className="font-bold">Wallet balance:</span> {products?.coins?.[0]?.balance}
                        </TableCell>
                        <TableCell className="md:hidden">
                          <span className="font-bold">Total Rewards:</span> {products?.coins?.[0]?.rewards}
                        </TableCell>
                        <TableCell className="md:hidden">
                          <span className="font-bold">Reward value:</span> {products?.coins?.[0]?.rewards}
                        </TableCell>
                      </TableRow>

                      <TableRow className="hidden md:table-row">
                        <TableCell>{products?.coins?.[0]?.coin_abbr}</TableCell>
                        <TableCell>
                          {
                            products?.coins?.[0]?.options === 0 ? "Flexible" :
                            products?.coins?.[0]?.options === 1 ? "Fixed" :
                            products?.coins?.[0]?.options === 2 ? "Flexible, Fixed" :
                            `Fixed`
                          }
                        </TableCell>
                        <TableCell>{products?.coins?.[0]?.apr_min}</TableCell>
                        <TableCell>{products?.coins?.[0]?.staking}</TableCell>
                        <TableCell>{products?.coins?.[0]?.balance}</TableCell>
                        <TableCell>{products?.coins?.[0]?.rewards}</TableCell>
                        <TableCell>{products?.coins?.[0]?.rewards}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Modal;
