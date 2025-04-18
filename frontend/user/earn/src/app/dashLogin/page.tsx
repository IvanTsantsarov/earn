"use client";
import React, { createContext, useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createHash } from 'crypto';

const ip = process.env.admin_panel_url;
const AuthContext = createContext(null);

export default function Main() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  useEffect(() => {
    // if (typeof window !== "undefined") {
      setIsMounted(true);
      if (authToken) {
        router.push("/dashPanel");
      }
    // }
  }, [router]);

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
  };


  const handleButtonClick = async () => {
    if (!username || !password) {
      setErrorMessage("Username and/or password cannot be empty.");
      return;
    }

      setErrorMessage("");
      setLoading(true);

      // trash comment
      let hashedPassword = createHash('sha256').update(password.trim()).digest('hex'); 
      // console.log('Login:', username.trim(), ",", password.trim(), ",", hashedPassword); // trash

      try {
        console.log("login ip is: ", ip);
        const response = await fetch(`${ip}/admin/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "name": username,
            "pass": hashedPassword,
          },
        });

        if (response.ok) {
          const data = await response.text();
          const token = data;
          console.log('### Token obtained and stored! ###'); // trash
          // localStorage.setItem("authToken", token); // trash old way
          setAuthToken(token)

          // Simulate loading delay of 2-3 seconds before redirecting
          setTimeout(() => {
          router.push("/dashPanel/wallet");
          }, 2000); // 2000ms delay (2 seconds)
        } else {
          setErrorMessage("Login failed. Please check your username and password and try again.");
          setLoading(false);
        }
      } catch (error) {
        console.error("Error during login:", error);
        setErrorMessage("An error occurred. Please try again.");
        setLoading(false);
      }

  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleButtonClick();
  };

  if (!isMounted) {
    return null;
  }

  const handleKeyDown = (event: any) => {
    if (event.key === 'Enter') {
      // console.log('Enter key pressed');
      // You can trigger form submission or any action here
      handleButtonClick();
    }
  };

  return (
    <>
      {loading && <LoadingScreen />} {/* Display loading screen when loading */}
      <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-950">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-6 p-6">
            <div className="flex justify-center">
              <MountainIcon className="h-8 w-8 text-sky-400" />
            </div>
            <div className="space-y-2 text-center">
              <h1 className="text-2xl font-bold">Welcome back</h1>
              <p className="text-gray-500 dark:text-gray-400">Sign In to your account to continue</p>
            </div>
            <form className="space-y-4" onSubmit={handleFormSubmit}>
              <div>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={handleUsernameChange}
                  disabled={loading}
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={handlePasswordChange}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                />
              </div>
              {errorMessage && <p className="text-red-500">{errorMessage}</p>}
              <Button
                type="button"
                className="w-full"
                onClick={handleButtonClick}
                disabled={loading}
              >
                {loading ? "Signing In..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function MountainIcon(props: any) {
  return (
    <img className="aspect-square size-10" alt="logo" src="/icon_admin.svg" />
  );
}

// LoadingScreen component using TailwindCSS for loading indicator
function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-950 z-50">
      <div className="flex justify-center items-center flex-col">
        <div className="h-10 w-10 border-4 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">Loading...</p>
      </div>
    </div>
  );
}
