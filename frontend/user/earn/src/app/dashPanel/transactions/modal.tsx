"use client";
import React, { useState, useEffect } from 'react';
import { useAuthStore } from "@/store/authStore";
import { formatFloat } from "@/utils/format.js";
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
  id1: string;
}

interface Profile {
  profile_id: number;
  fixed: boolean;
  redemption: number;
  maturity: number;
  penalty: number;
  apr: number;
  min: number;
  amount: number;
  date_start: string;
  date_mat: string;
  reward_all: number;
  reward_last: number;
  active: boolean;
  stake_min: number;
  coin_id: number;
  coin_abbr: string;
  email: string;
}

const Modal: React.FC<ModalProps> = ({ sharedState, setSharedState, id1 }) => {
  const closeModal = () => {
    setSharedState(false);
    document.body.classList.remove('overflow-y-hidden');
  };

  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  const ip = process.env.admin_panel_url;

  useEffect(() => {
    // Fetch profile data when modal opens
    if (sharedState && id1) {
      setIsLoading(true);
      setError("");

      // const token = localStorage.getItem("authToken"); // old way
      const token = authToken

      fetch(`${ip}/user/stake?id=${id1}`, {
        headers: { 
          'Content-Type': 'application/json',
          token: `${token}` 
        },
      })
        .then((response) => response.json())
        .then((data) => {
          if (data) {
            setProfile(data);
            setIsLoading(false);
          } else {
            setError("No profile data available.");
            setIsLoading(false);
          }
        })
        .catch((error) => {
          setError("Error fetching profile data.");
          setIsLoading(false);
        });
    }
  }, [sharedState, id1]);

  if (!sharedState) return null;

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

        <div className="p-6 pt-0">
          {isLoading ? (
            <div>Loading...</div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : profile ? (
            <Card>
              <CardHeader className="text-center space-y-5">
              <CardDescription>Staking info</CardDescription>

                {profile.active ? (
                  <CardTitle className='text-green-500'>Active {profile.fixed ? '(Fixed)' : '(Flexible)'}</CardTitle>
                ) : (
                  <CardTitle className='text-red-500'>Not active {profile.fixed ? '(Fixed)' : '(Flexible)'}</CardTitle>
                )}
                <CardTitle>Started: {profile.date_start} </CardTitle>
                {profile.fixed ?  (
                  <div>
                    <CardTitle className='text-purple-500'>Ends: {profile.date_mat} ({profile.maturity} days)</CardTitle>
                  </div>
                ) : (
                  <div>
                    <CardTitle>Redemption: {profile.redemption} days</CardTitle>
                  </div>
                )}
                <CardTitle>Amount: {profile.amount} {profile.coin_abbr}</CardTitle>
                <CardTitle>APR: {profile.apr}% (profile:{profile.profile_id})</CardTitle>
              </CardHeader>
              <CardContent>
              </CardContent>
            </Card>
          ) : (
            <div>No profile data available.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Modal;
