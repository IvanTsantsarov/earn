"use client";
import React, { useState, useEffect } from "react";
import { coinLogos } from "@/store/common";
import { formatFloat } from "@/utils/format.js";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { parse, format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Profile {
  id: number;
  fixed: boolean;
  valid: boolean;
  apr: number;
  maturity: number;
}

interface Coin {
  id: number;
  abbr: string;
}

enum LoadingState {
  L = 0,
  D = 1,
  E = 2,
}

const Main = () => {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [position, setPosition] = useState("CHANGE");
  const [stateWalletAmount, setWalletAmount] = useState(0.0);
  const [stateWalletAmountConv, setWalletAmountConv] = useState(0.0);
  const [stateWalletAbbr, setWalletAbbr] = useState("");
  const [stateWalletAbbrConv, setWalletAbbrConv] = useState("");
  const [stateFixedStakesAmount, setFixedStakesAmount] = useState(0.0);
  const [stateFixedPreStakesAmount, setFixedPreStakesAmount] = useState(0.0);
  const [stateFlexStakesAmount, setFlexStakesAmount] = useState(0.0);
  const [stateAllStakesAmount, setAllStakesAmount] = useState(0.0);
  const [stateStakesAbbr, setStakesAbbr] = useState("");
  const [stateStakesDate, setStakesDate] = useState("");
  const [stateFixedStakesBalance, setFixedStakesBalance] = useState(0.0);
  const [stateAllStakesBalance, setAllStakesBalance] = useState(0.0);
  const [stateCoinsState, setCoinsState] = useState<LoadingState>(
    LoadingState.L
  );
  const [stateWalletState, setWalletState] = useState<LoadingState>(
    LoadingState.L
  );
  const [stateStakesState, setStakesState] = useState<LoadingState>(
    LoadingState.L
  );

  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  const router = useRouter();

  const ip = process.env.admin_panel_url;

  const getCoins = async (token: any) => {
    setCoinsState(LoadingState.L);

    try {
      const res = await fetch(`${ip}/stats/coins`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          token: `${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setCoins(data); // Store the coins data from the response
        setCoinsState(LoadingState.D);
        console.log("Coins obtained!"); // trash
      } else {
        const errorText = await res.text();
        console.log("Response: ", errorText);
        setCoinsState(LoadingState.E);
        router.push("/dashLogin");
      }
    } catch (error) {
      console.error("Stats error: ", error);
      setCoinsState(LoadingState.E);
      router.push("/dashLogin");
      return [];
    }
  };

  const getWallet = async (token: any) => {
    setWalletState(LoadingState.L);

    try {
      const res = await fetch(
        `${ip}/budget/wallet?abbr=${position}&abbr_conv=EUR`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token: `${token}`,
          },
        }
      );

      if (!res.ok) {
        setWalletState(LoadingState.E);
        const errorText = await res.text();
        console.log("Error response: ", errorText); // trash
        router.push("/dashLogin");
        return [];
      }

      const json = await res.json();
      console.log(json);

      setWalletState(LoadingState.D);
      setWalletAmount(Number(json.amount));
      setWalletAbbr(json.abbr);
      setWalletAmountConv(Number(json.amount_conv));
      setWalletAbbrConv(json.abbr_conv);

      const walletAmount = Number(json.amount)

      setFixedStakesBalance(walletAmount - stateFixedStakesAmount);
      setAllStakesBalance(walletAmount - stateAllStakesAmount);

      console.log("recalc:", stateWalletAmount, ", ", stateFixedStakesAmount); // trash
      console.log("Wallet obtained!"); // trash
    } catch (error) {
      console.error("Wallet Exception Error: ", error);
      setWalletState(LoadingState.E);
      router.push("/dashLogin");
      return [];
    }
  };

  const getStakes = async (token: any) => {
    setStakesState(LoadingState.L);

    try {
      const dateStr = selectedDate ? `&date=${format(selectedDate,"dd.MM.yy")}` : ``;
      const res = await fetch(
        `${ip}/budget/day?abbr=${position}${dateStr}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token: `${token}`,
          },
        }
      );

      if (!res.ok) {
        setStakesState(LoadingState.E);
        const errorText = await res.text();
        console.log("Day budget: Error response: ", errorText); // trash
        router.push("/dashLogin");
        return [];
      }

      const json = await res.json();
      console.log("Day budget obtained!"); // trash
      console.log(json);

      setStakesState(LoadingState.D);
      setFixedStakesAmount(json.fixed);
      setFixedPreStakesAmount(json.fixed_prem)
      setFlexStakesAmount(json.flex);
      setAllStakesAmount(Number(json.fixed) + Number(json.fixed_prem) + Number(json.flex));
      setStakesAbbr(json.abbr);

      const dateTimeStr = json.accr_hour + ":" + json.accr_minute + " " + json.date;
      console.log('Datetime is:', dateTimeStr); // trash
      const newDate = parse(dateTimeStr, "hh:mm dd.MM.yy", new Date());

      setStakesDate(newDate.toDateString());
      console.log('Stakes obtained!');

    } catch (error) {
      setStakesState(LoadingState.E);
      console.error("Day budget Exception error: ", error);
      router.push("/dashLogin");
      return [];
    }
  };

  
  function recalcBalance() {
  }

  // Update coinse on loading component
  useEffect(() => {
    //if (typeof window !== "undefined") {
      // const token = localStorage.getItem("authToken"); // trash old way
      const token = authToken
      if (token) {
        getCoins(token);
      }else {
        router.push("/dashLogin");
      }
    //}
  }, []);

    // Update stakes when coins are ready
    useEffect(() => {
      if (authToken) {
        getStakes(authToken);
      }else {
        console.log('Wallet:Logging out - no token')
        router.push("/dashLogin");
      }
    }, [coins]);
  

  // Update wallet when stakes are ready
  useEffect(() => {
    if (authToken) {
      getWallet(authToken);
    }else {
      router.push("/dashLogin");
    }
  }, [stateFixedStakesAmount, stateAllStakesAmount]);

  /*
  // Update wallet info on 5 seconds
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (authToken) {
        getStakes(authToken);
      } else {
        console.log("Error:Update wallet missing token!");
      }
    }, 5000);

    return () => clearInterval(intervalId); // Cleanup interval on component unmount
  }, [authToken]);
  */

  const [isClicked, setIsClicked] = useState(false);

  useEffect(() => {
    if (isClicked) {
      const timer = setTimeout(() => {
        setIsClicked(false);
      }, 125);

      return () => clearTimeout(timer);
    }
  }, [isClicked]);

  const handleClick = () => {
    setIsClicked(true);
  };

  const onApply = async () => {

    if (authToken) {
      console.log("onApply():Token obtained!"); // trash
      getStakes(authToken);
      getWallet(authToken);
    } else {
      console.log("onApply():Token unavailable!"); // trash
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallet</CardTitle>
        <CardDescription>Wallet and stakes</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-y-6">
          <div className="flex flex-row w-full h-auto gap-10">
            {/* Coin Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <img
                    alt="Product image"
                    className="aspect-square rounded-md object-cover size-8"
                    //@ts-ignore
                    src={`${coinLogos[position] || coinLogos["CHANGE"]}`}
                  />{" "}
                  {position}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Choose The Coin</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  value={position}
                  onValueChange={setPosition}
                >
                  {coins.map((coin) => (
                    <DropdownMenuRadioItem
                      key={coin.id}
                      value={coin.abbr}
                      className="gap-2"
                    >
                      <img
                        alt="Product image"
                        className="aspect-square rounded-md object-cover size-8"
                        src={`${coinLogos[coin.abbr] || coinLogos["CHANGE"]}`}
                      />{" "}
                      {coin.abbr}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <Popover>
              <PopoverTrigger
                asChild
                className="aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
              >
                <Button
                  variant={"outline"}
                  className={cn(
                    "w-[240px] pl-3 text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  {selectedDate ? (
                    format(selectedDate, "PPP")
                  ) : (
                    <span>Pick a date</span>
                  )}
                  <CalendarIcon className="h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) =>
                    date < new Date()
                  }
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <Button
              onClick={() => {
                handleClick();
                onApply();
              }}
              className={cn(
                "transition-colors duration-200 gap-1",
                isClicked ? "bg-green-500 hover:bg-green-600" : ""
              )}
            >
              Apply
            </Button>
          </div>

          <div className="flex gap-5"></div>
        </div>
      </CardContent>
      <CardContent>
        <div>
          {stateStakesState == LoadingState.L ||
          stateWalletState == LoadingState.L ||
          stateCoinsState == LoadingState.L ? (
            <div className="flex">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
              {"Updating..."}
            </div>
          ) : (
            <>{"Ok"}</>
          )}
        </div>
        <h1 className="font-bold"> {stateStakesDate}</h1>
        <div> </div>
        <h2 className="font-bold">Wallet </h2>
        <div>
          {formatFloat(stateWalletAmount)} {stateWalletAbbr}
        </div>
        <div>
          {formatFloat(stateWalletAmountConv)} {stateWalletAbbrConv}
        </div>
      </CardContent>
      <CardContent>
        <h1 className="font-bold">Stakes</h1>
        <div> Fixed: {formatFloat(stateFixedStakesAmount)} {stateStakesAbbr} </div>
        <div> Fixed Prem: {formatFloat(stateFixedPreStakesAmount)} {stateStakesAbbr} </div>
        <div> Flex: {formatFloat(stateFlexStakesAmount)} {stateStakesAbbr}</div>
        <div> All: {formatFloat(stateAllStakesAmount)} {stateStakesAbbr}</div>
      </CardContent>
      <CardContent>
        <h1 className="font-bold">Balance</h1>
        <div
          className={
            stateFixedStakesBalance < 0 ? "text-red-600" : "text-green-600"
          }
        >
          Matured:{formatFloat(stateFixedStakesBalance)} {stateStakesAbbr}
        </div>
        <div
          className={
            stateAllStakesBalance < 0 ? "text-red-600" : "text-green-600"
          }
        >
          All: {formatFloat(stateAllStakesBalance)} {stateStakesAbbr}
        </div>
      </CardContent>
    </Card>
  );
};

export default Main;
