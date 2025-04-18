"use client";
import React, { useState, useEffect } from "react";
import { coinLogos } from "@/store/common";
import { useAuthStore } from "@/store/authStore";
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
import { Button } from "@/components/ui/button";
import StakingStatistics from "./stake-stats";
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
  profiles: Profile[];
}

const Main = () => {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [dataRefresh, setdataRefresh] = useState(0);
  const [position0, setPosition0] = useState("Transactions");
  const [position, setPosition] = useState("CHANGE");
  const [position1, setPosition1] = useState("Year");
  const [position2, setPosition2] = useState("All");
  const [position3, setPosition3] = useState("Transactions");
  const [position4, setPosition4] = useState(0);
  const [req_sent, set_req_sent] = useState(false);
  const [displayValue, setdisplayValue] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [selectedCoinProfiles, setSelectedCoinProfiles] = useState<Profile[]>(
    []
  );
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();

  const [count, setCount] = useState(0);

  const increment = () => setCount((prev) => prev + 1);
  const decrement = () => setCount((prev) => Math.max(0, prev - 1));

  const [chart, setChart] = useState<any>("");

  const ip = process.env.admin_panel_url;

  const get_stats = async (token: any) => {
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
        console.log("Successfully got profile!", data);
      } else {
        const errorText = await res.text();
        console.log("Response: ", errorText);
      }
    } catch (error) {
      console.error("Stats error: ", error);
      return [];
    }
  };

  useEffect(() => {
    // const token = localStorage.getItem("authToken"); // trash old way
    const token = authToken
    setToken(token);
    if (token) {
      get_stats(token);
    }
  }, []);

  const get_chart = async () => {
    let mode = 0;

    if (position3 === "Transactions") {
      mode = 0;
      set_req_sent(false);
      setPosition0("Transactions");
    } else {
      set_req_sent(true);
      setPosition0("Staking");
      mode = 1;
    }

    // const token = localStorage.getItem("authToken"); // trash old way
    const token = authToken
    const period = position1.toLocaleLowerCase();

    try {
      const res = await fetch(
        `${ip}/stats/coin?mode=${mode}&abbr=${position}&profile=${position4}&period=${period}&offset=${count}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token: `${token}`,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        console.log("Successfully got charts data!: ", data);
        setChart(data);
        setdataRefresh(data);
      } else {
        const errorText = await res.text();
        console.log("Response: ", errorText);
      }
    } catch (error) {
      console.error("Charts error: ", error);
      return [];
    }
  };

  // Whenever the selected coin changes, update the profiles and the default profile for position2
  useEffect(() => {
    const selectedCoin = coins.find((coin) => coin.abbr === position);
    if (selectedCoin) {
      setSelectedCoinProfiles(selectedCoin.profiles);

      // Automatically select the first profile for `position2`
      if (selectedCoin.profiles.length > 0) {
        const firstProfile = selectedCoin.profiles[0];
        const defaultProfileValue = `${
          firstProfile.fixed ? "Fixed" : "Flexible"
        } ${firstProfile.apr}% ${firstProfile.maturity} days`;
        setPosition2("All");
      }
    }
  }, [position, coins]);

  useEffect(() => {
    // Find the profile that matches the selected value and update the state accordingly
    console.log("Profile value changed: ", position2);
    const selectedProfile = selectedCoinProfiles.find(
      (profile) =>
        `${profile.fixed ? "Fixed" : "Flexible"} ${profile.apr}% ${
          profile.maturity
        } days` === position2
    );
    console.log("Selected profile: ", selectedProfile);
    if (selectedProfile) {
      setPosition4(selectedProfile.id);
    }
  }, [position2]);

  useEffect(() => {
    // Define an async function inside useEffect
    const fetchData = async () => {
      // Retrieve token from local storage
      // const token = localStorage.getItem("authToken"); // trash old way
      const token = authToken
      setToken(token);
      console.log("stats/page Token:", token); // trash

      // Fetch data if token is available
      if (token) {
        const data123 = await get_chart(); // Ensure get_stats is defined and imported
        // Assuming you want to set chart data from fetched data
      }

      let displayValue;

      // Check position and calculate accordingly
      if (position0 === "Staking") {
        // If "Staking" is selected, calculate the average of numbers in the "line" array
        const lineNumbers = (chart.line || []).map((str: any) =>
          parseFloat(str)
        ); // Convert strings to numbers
        const averageLineValue =
          lineNumbers.reduce((acc: number, num: number) => acc + num, 0) /
            lineNumbers.length || 0;
        displayValue = `Average Line Value: ${averageLineValue.toFixed(2)}`;
      } else {
        // Calculate totals, ensuring we handle potential undefined values
        const totalStakes = (chart.s || []).reduce(
          (acc: number, stake: any) => acc + stake,
          0
        );
        const totalUnstakes = (chart.u || []).reduce(
          (acc: number, stake: any) => acc + stake,
          0
        );
        const totalRewards = (chart.r || []).reduce(
          (acc: number, stake: any) => acc + stake,
          0
        );
        const totalFees = (chart.f || []).reduce(
          (acc: number, stake: any) => acc + stake,
          0
        );
        const totalPenalties = (chart.p || []).reduce(
          (acc: number, stake: any) => acc + stake,
          0
        );

        // Prepare the display value with the calculated totals
        displayValue = `Stakes: ${totalStakes} \n
                        Unstakes: ${totalUnstakes} \n
                        Rewards: ${totalRewards} \n
                        Fees: ${totalFees} \n
                        Penalties: ${totalPenalties} \n`;
      }

      // Set the calculated display value
      setdisplayValue(displayValue);
    };

    // Call the async function
    fetchData();
  }, []); // Add position0 to dependencies if it changes dynamically

  useEffect(() => {
    // Calculate total stakes
    // Calculate total stakes or average based on the selected position
    let displayValue;
    if (position0 === "Staking") {
      // If "Staking" is selected, calculate the average of numbers in the "line" array
      console.log("chart format: ", chart);
      const lineNumbers = chart.line.map((str: any) => parseFloat(str)); // Convert strings to numbers
      const averageLineValue =
        lineNumbers.reduce((acc: any, num: any) => acc + num, 0) /
          lineNumbers.length || 0;
      displayValue = `Average Line Value: ${averageLineValue.toFixed(2)}`;
      setdisplayValue(displayValue);
    } else {
      // Calculate totals, ensuring we handle potential undefined values
      const totalStakes = (chart.s || []).reduce(
        (acc: number, stake: any) => acc + stake,
        0
      );
      const totalUnstakes = (chart.u || []).reduce(
        (acc: number, stake: any) => acc + stake,
        0
      );
      const totalRewards = (chart.r || []).reduce(
        (acc: number, stake: any) => acc + stake,
        0
      );
      const totalFees = (chart.f || []).reduce(
        (acc: number, stake: any) => acc + stake,
        0
      );
      const totalPenalties = (chart.p || []).reduce(
        (acc: number, stake: any) => acc + stake,
        0
      );

      // Prepare the display value with the calculated totals
      displayValue = `Stakes: ${totalStakes} \n
                Unstakes: ${totalUnstakes} \n
                Rewards: ${totalRewards} \n
                Fees: ${totalFees} \n
                Penalties: ${totalPenalties} \n
`;
      setdisplayValue(displayValue);
    }
  }, [dataRefresh]);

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

  return (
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

        {/* Type Dropdown (Fixed/Flexible based on profiles) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className={`gap-2 ${
                selectedCoinProfiles.find(
                  (profile) =>
                    `${profile.fixed ? "Fixed" : "Flexible"} ${profile.apr}% ${
                      profile.maturity
                    } days` === position2 && !profile.valid
                )
                  ? "line-through text-red-500"
                  : ""
              }`}
            >
              {position2}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Choose Type</DropdownMenuLabel>
            <DropdownMenuSeparator />

            <DropdownMenuRadioGroup
              value={position2}
              onValueChange={(value) => {
                if (value == "All") {
                  setPosition2(value);
                  setPosition4(0);
                  return;
                }
                // Find the profile that matches the selected value and update the state accordingly
                console.log("Profile value changed: ", value);
                const selectedProfile = selectedCoinProfiles.find(
                  (profile) =>
                    `${profile.fixed ? "Fixed" : "Flexible"} ${profile.apr}% ${
                      profile.maturity
                    } days` === value
                );
                console.log("Selected profile: ", selectedProfile);
                //@ts-ignore
                setPosition4(selectedProfile.id);
                if (selectedProfile) {
                  setPosition2(value);
                  setPosition4(selectedProfile.id);
                }
              }}
            >
              <DropdownMenuRadioItem key={`${0}`} value={`All`}>
                All
              </DropdownMenuRadioItem>
              {selectedCoinProfiles.map((profile, index) => {
                // Construct the profile value
                const profileValue = `${profile.fixed ? "Fixed" : "Flexible"} ${
                  profile.apr
                }% ${profile.maturity} days`;

                // Conditional class for line-through if profile is invalid
                const textStyle = profile.valid
                  ? ""
                  : "line-through text-red-500"; // Line-through + red if not valid

                return (
                  <DropdownMenuRadioItem key={profile.id} value={profileValue}>
                    <span className={textStyle}>
                      {profile.fixed ? "Fixed" : "Flexible"} (APR: {profile.apr}
                      %) (Maturity: {profile.maturity} days)
                    </span>
                  </DropdownMenuRadioItem>
                );
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Frequency Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              {position1}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Choose Frequency</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={position1}
              onValueChange={setPosition1}
            >
              <DropdownMenuRadioItem value="Day" className="gap-2">
                Day
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="Week" className="gap-2">
                Week
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="Month" className="gap-2">
                Month
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="Year" className="gap-2">
                Year
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              {position3}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Choose Mode</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={position3}
              onValueChange={setPosition3}
            >
              <DropdownMenuRadioItem value="Transactions" className="gap-2">
                Transactions
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="Staking" className="gap-2">
                Staking
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Counter */}
        <div className="inline-flex items-center border rounded-md">
          <Button
            variant="ghost"
            size="icon"
            onClick={decrement}
            aria-label="Decrease number"
            className="px-2"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="w-12 text-center text-lg font-semibold">{count}</div>
          <Button
            variant="ghost"
            size="icon"
            onClick={increment}
            aria-label="Increase number"
            className="px-2"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {/* Counter */}

        <Button
          onClick={() => {
            handleClick();
            get_chart();
          }}
          className={cn(
            "transition-colors duration-200 gap-1",
            isClicked ? "bg-green-500 hover:bg-green-600" : ""
          )}
        >
          Apply Filters
        </Button>
      </div>

      <div className="flex gap-5">
        <StakingStatistics data={chart} line={position0} req_sent={req_sent} />

        <Card className="w-full max-w-4xl">
          <CardHeader>
            <CardTitle>Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              {displayValue.split("\n").map((line, index) => (
                <div key={index} className="m-3 font-medium text-lg">
                  {line}
                </div> // Each line wrapped in a div
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Main;
