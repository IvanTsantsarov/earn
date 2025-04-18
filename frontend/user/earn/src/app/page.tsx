"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import "./style.css";
import { coinLogos } from "@/store/common";
import LogoDemo from "@/component/logo";
import { formatFloat, dateUTC2Local } from "@/utils/format.js";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ModalComponentStake from "@/component/stake";
import ModalComponentUnstake from "@/component/unstake";
// @ts-ignore
import Cookies from "js-cookie";
import { any, number, string } from "zod";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Loader2 } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DateRange } from "react-day-picker";
import { CalendarIcon, Currency, Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MdOutlineKeyboardArrowDown } from "react-icons/md";
import PaginationDemo from "@/component/pagination";
import Stalled from "@/components/stalled";

interface Asset {
  coin_id: number;
  coin_abbr: string;
  icon: string;
  options: number;
  apr_min: number;
  apr_max: number;
  staking: number;
  staking_value: number;
  rewards: number;
  rewards_value: number;
  currency: string;
  balanceInEUR: number;
}

interface Transaction {
  stake_id: number;
  id: number;
  abbr: string;
  amount: number;
  apr: number;
  end: string;
  fixed: boolean;
  kind: number;
  maturity: number;
  start: string;
  status: number;
}

type TransactionProp = string | boolean | number;

const Main = () => {

  // Check if page is under construction 
  const isStalled = (process.env.stalled === 'yes' || process.env.stalled === 'true');

  const roundToTwoDecimals = (num: number | undefined) => {
    if (num === undefined) {
      return 0;
    }
    return num.toFixed(2);
  };

  function getRandomNumber() {
    return Math.floor(Math.random() * 3);
  }

  const [selected, setSelected] = useState<DateRange | undefined>();

  const [coinsList, setCoinsList] = useState<Asset[]>([]);
  const [earn, setEarn] = useState<any[]>([]);
  const [sharedStake, setSharedStake] = useState<boolean>(false);
  const [sharedUnstake, setSharedUnstake] = useState<boolean>(false);
  const [sharedID, setSharedID] = useState<number | undefined>(undefined);
  const [sharedAbr, setSharedAbr] = useState<string | undefined>(undefined);
  const [authtoken, setToken] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingTrans, setLoadingTrans] = useState<boolean>(true);
  const [lang, setLang] = useState<string | null>("en");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [resultsPerPage, setResultsPerPage] = useState(10);
  const [updateIntervalSeconds, setUpdateIntervalSeconds] = useState(10);
  const [isPageLoaded, setPageLoaded] = useState(false);
  const [isOpenCalendar, setIsOpenCalendar] = useState(false);
  const [isDisconnected, setDisconnected] = useState(true)
  const [updateResponseStatus, setUpdateResponseStatus] = useState(500)
  const [transactionStatus, setTransactionStatus] = useState(0);
  const [registrationFailed, setRegistrationFailed] = useState(false);

  const USER_UPDATE_TIMEOUT = 5000;

  // Function to send height to parent
  const sendHeightToParent = () => {
    
    let height = document.documentElement.scrollHeight;

    const popover = document.getElementById("CalenderID");
    if (popover) {
      const popRect = popover.getBoundingClientRect();

      const popoverTop = popRect.top;
      const popoverBottom = popRect.bottom;
      const documentTop = 0
      const documentBottom = document.documentElement.clientHeight;

      // Adjust document height by the calendar
      if (popoverBottom > documentBottom) {
        height += popoverBottom - documentBottom
      }else
      if (popoverTop < documentTop) {
        height += documentTop - popoverTop
      }
    }

    const message = `SetHeight:${height}`;
    const targetOrigin = process.env.extern_url + ""; // Replace with parent domain
    window.parent.postMessage(message, targetOrigin);
    // console.log( "CLIENT HEIGHT SENT: ", height ); // trash
  };

  // Initialize all language dependant params
  useEffect( () =>  {
    setTransFilterCoin(strings.all)
  },[lang])

  // Initialize all language dependant params
  useEffect( () =>  {
    if( isPageLoaded ) {
      applyTransFilter();
    }
  },[currentPage])

  useEffect(() => {
    if (isOpenCalendar ) {
      // console.log( "Calendar open! "); // trash
      const timer = setTimeout(() => {
        sendHeightToParent()
      }, 200)
      
    }
  }, [isOpenCalendar]);

  const showStake = (id?: number, abr?: string) => {
    // console.log("Avatar clicked, id:", id, "abr:", abr); // trash
    setSharedID(id);
    setSharedAbr(abr);
    // console.log("Avatar clicked, id1:", sharedID, "abr:", sharedAbr);
    setSharedStake(!sharedStake);
  };

  const showUnstake = (id?: number, abr?: string) => {
    // console.log("Avatar clicked, id:", id, "abr:", abr); // trash
    setSharedID(id);
    setSharedAbr(abr);
    setSharedUnstake(!sharedUnstake);
  };

  const userPanelUrl = process.env.user_panel_url;
  // console.log("***** User panel url: ", userPanelUrl); // trash

  const formatDate = (date: Date): string => {
    const formatted = new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit", // Use two-digit year
    }).format(date);

    return formatted.replace(/\//g, "."); // Replace '/' with '.'
  };

  const fetchWithTimeout = (
    url: string,
    options: RequestInit,
    timeout = 5000
  ) => {
    return new Promise<Response>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Request timed out"));
      }, timeout);

      fetch(url, options)
        .then((response) => {
          clearTimeout(timer);
          resolve(response);
        })
        .catch((error) => {
          clearTimeout(timer);
          reject(error);
        });
    });
  };

  const registerUser = async (
    data: any,
    sign: any,
    retries = 1,
    delay = 2000
  ) => {
    try {
      const resultRegister = await fetchWithTimeout(
        `${userPanelUrl}/user/register?data=${data}&signature=${sign}`,
        {
          method: "PUT",
          headers: {
            "content-type": "application/json",
          },
        }
      );

      if (resultRegister.ok) {
        console.log(
          "User registration successful: ",
          resultRegister.statusText
        );
        const token = await resultRegister.text(); // Replace with actual token field
        // console.log("Token await: ", token); // trash

        // Save the token in a cookie
        Cookies.set("token", token, {
          expires: 1, // Cookie expires in 1 day
          secure: process.env.NODE_ENV === "production", // Use secure cookies in production
          sameSite: "strict",
          path: "/",
          domain: `${userPanelUrl}`,
        });

        return token;
      } else {
        console.error("User registration failed: ", resultRegister.statusText);
        if (retries > 0) {
          console.log(`Retrying registration... (${retries} retries left)`);
          setTimeout(
            () => registerUser((data = data), (sign = sign), retries - 1, delay),
            delay
          );
        } else {
          setLoading(false);
          setRegistrationFailed(true);
          throw new Error("User registration failed after retries");
        }
      }
    } catch (error) {
      console.error(error);
      if (retries > 0) {
        console.log(`Retrying registration... (${retries} retries left)`);
        setTimeout(
          () => registerUser((data = data), (sign = sign), retries - 1, delay),
          delay
        );
      } else {
        setLoading(false);
        setRegistrationFailed(true);
        throw new Error("User registration failed after retries");
      }
    }
  };

  const fetchUserMain = async (token: any, retries = 0, delay = 2000) => {
    try {
      console.log('Requesting user/main..'); // trash
      const resultMain = await fetchWithTimeout(`${userPanelUrl}/user/main`, {
        method: "GET",
        headers: {
          "content-type": "application/json",
          token: `${token}`, // Assuming Bearer token usage
        },
      });

      if (resultMain.ok) {
        setDisconnected(false);
        console.log("Response of /user/main done: ", resultMain.statusText); // trash
        const jsonData = await resultMain.json();
        // console.log(JSON.stringify(jsonData, null, 2)); // trash Pretty-print JSON
        setCoinsList(jsonData["coins"] || []);
        setEarn([
          jsonData.staking_all || 0,
          jsonData.rewards_all || 0,
          jsonData.rewards_grow || 0,
          jsonData.fiat || "EUR",
          jsonData.is_dev,
          jsonData.version,
          jsonData.time,
        ]);
        // console.log("Contents: ", jsonData);
        setLoading(false);
        setPageLoaded(true);
        setDisconnected(false);
      } else {
        console.error("*** Response of/user/main failed: ", resultMain.statusText);
        setDisconnected(true);
        if (retries > 0) {
          console.log(`Retrying... (${retries} retries left)`);
          setTimeout(() => fetchUserMain(token, retries - 1, delay), delay);
        } else {
          setLoading(false);
          throw new Error("Data fetch failed after retries");
        }
      }
    } catch (error) {
      setDisconnected(true);
      console.log(error);
      if (retries > 0) {
        console.log(`Retrying... (${retries} retries left)`);
        setTimeout(() => fetchUserMain(token, retries - 1, delay), delay);
      } else {
        setLoading(false);
        throw new Error("Data fetch failed after retries");
      }
    }
  };

  const requestRegisterMain = async (data: any, sign: any) => {
    try {
      const token = await registerUser((data = data), (sign = sign));
      // console.log("TOKEN red: ", token); // trash
      setToken(token);
      await fetchUserMain(token);
    } catch (error) {
      console.error("requestRegisterMain failed: ", error);
    }
  };

  const requestMain = async (key: any, sign: any) => {
    try {
      // console.log('requestMain async here!'); // trash
      await fetchUserMain(authtoken);
    } catch (error) {
      console.error("requestMain failed: ", error);
    }
  };

  // Inside the iframe
  const getQueryParameter = (name: any) => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
  };

  // Fetch updated data regulary
  const updateUserData = async (token: any) => {

    if( isStalled) {
      return
    }

    try {
      const res = await fetchWithTimeout(`${userPanelUrl}/user/update`, {
        method: "GET",
        headers: {
          "content-type": "application/json",
          token: `${token}`, // Assuming Bearer token usage
        },
      }, USER_UPDATE_TIMEOUT );

      setUpdateResponseStatus(res.status);

      if (res.ok) {
        setDisconnected(false);

        const jsonData = await res.json();
        // setCoinsList(jsonData["coins"] || []);
        // Update the 'earn' state based on new data
        setEarn([
          jsonData.staking_all,
          jsonData.rewards_all,
          jsonData.rewards_grow,
          jsonData.fiat, 
          jsonData.is_dev,
          jsonData.version,
          jsonData.time,
        ]);
      }else {
        setDisconnected(true);
      }
    } catch (error) {
      setDisconnected(true)
      console.error("Update request failed: ", error);
    }
  };

  // Periodically fetch updates
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (authtoken) {
        updateUserData(authtoken);
      }
    }, updateIntervalSeconds * 1000);
  }, [authtoken]);

  useEffect(() => {
    // Function to get query parameters
    const getQueryParameter = (name: string) => {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get(name);
    };

    // Get the 'data' parameters from the URL
    const iframeSignature = getQueryParameter("signature");
    const iframeData = getQueryParameter("data");
    const iframeLocale = getQueryParameter("locale");
    setLang(iframeLocale);
    console.log("Language is: ", iframeLocale); // trash

    // Log the data received from the URL
    console.log(
      "Data received from parent through URL:",
      decodeURIComponent(iframeLocale || ""),
      iframeLocale
    );

    // Initial send of height to parent
    sendHeightToParent();

    // Add resize event listener to detect client height changes
    const handleResize = () => {
      // console.log('** hangleResize'); // trash
      sendHeightToParent(); // Send updated height on resize
    };

    // create an Observer instance
    const resizeObserver = new ResizeObserver((entries) => {
      // console.log('** resizeObserver'); // trash
      sendHeightToParent();
    });

    // start observing a DOM node
    resizeObserver.observe(document.body);

    document.body.addEventListener("resize", handleResize);

    window.addEventListener("resize", handleResize);

    // Make request with received data
    //@ts-ignore
    requestRegisterMain(iframeData, iframeSignature);
  }, []);

  const [height, setHeight] = useState(0);
  const modalRef = useRef<HTMLDivElement | null>(null); // Create a ref for the modal

  useEffect(() => {
    if (modalRef.current) {
      // Get the height of the modal after it has been rendered
      setHeight(modalRef.current.clientHeight);
      // console.log("Modal Height:", modalRef.current.clientHeight); // trash
    }
  }, [sharedUnstake]);

  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const calculatePercentage = (part: number, whole: number) => {
    return whole > 0 ? (part / whole) * 100 : 0;
  };

  const englishStrings = {
    transactions: "Transactions",
    totalWalletValue: "Total Wallet Value",
    stakingBalance: "Staking Balance",
    totalRewards: "Total Rewards",
    cryptoAssets: "Crypto Assets",
    loadingData: "Loading data...",
    asset: "Asset",
    stakingOptions: "Staking Options",
    estAPR: "EST. APR",
    balanceValue: "Balance value",
    rewardValue: "Reward value",
    actions: "Actions",
    flexible: "Flexible",
    fixed: "Fixed",
    flexibleFixed: "Flexible, Fixed",
    unknown: "Unknown",
    noData: "No data available",
    bePatient: "Be patient...",
    retryingRegistration: "Retrying registration...",
    retrying: "Retrying...",
    rewards: "Rewards",
    type: "Type",
    amount: "Amount",
    status: "Status",
    kind: "Kind",
    transactionDate: "Creation",
    completionDate: "Completion",
    dayFix: "day fixed",
    staked: "Staked",
    pending: "Pending",
    aborted: "Aborted",
    completed: "Completed",
    waiting: "Waiting For Payment",
    paid: "Paid",
    accrued: "Accrued",
    days: "days",
    filter: "Filter by",
    search: "Search for transaction",
    all: "All",
    noChoice:"-",
    pick: "Pick a date range",
    apply: "Apply Filters",
    of: "of",
    pages: "pages",
    penalty: "Penalty",
    unstaked: "Unstaked",
    payment: "Payment",
    registrationFailed: "Registration failed, please refresh the page...",
    earn:"Earn",
    iscoming:"is comming",
    soon:"soon..."
  };

  const bulgarianStrings = {
    type: "Тип",
    transactions: "Транзакции",
    totalWalletValue: "Обща стойност на портфейла",
    stakingBalance: "Баланс за стейкинг",
    totalRewards: "Общо награди",
    cryptoAssets: "Крипто активи",
    loadingData: "Зареждане на данни...",
    asset: "Актив",
    stakingOptions: "Опции за стейкинг",
    estAPR: "Оценен ГПР",
    balanceValue: "Стойност на баланса",
    rewardValue: "Стойност на наградите",
    actions: "Действия",
    flexible: "Гъвкав",
    fixed: "Фиксиран",
    flexibleFixed: "Гъвкав, Фиксиран",
    unknown: "Неизвестен",
    noData: "Няма налични данни",
    bePatient: "Бъдете търпеливи...",
    retryingRegistration: "Повторен опит за регистрация...",
    retrying: "Повторен опит...",
    rewards: "Награда",
    amount: "Сума",
    status: "Статус",
    kind: "Вид",
    transactionDate: "Създаване",
    completionDate: "Приключване",
    dayFix: "ден фиксиран",
    staked: "Заложено",
    pending: "Чакащa",
    aborted: "Прекратенa",
    completed: "Завършенa",
    waiting: "Чака плащане",
    paid: "Платенa",
    accrued: "Начислена",
    days: "дни",
    filter: "Филтриране",
    search: "Търсене на транзакция",
    all: "Всички",
    noChoice:"-",
    pick: "Изберете период от време",
    apply: "Прилагане на филтри",
    of: "от",
    pages: "страници",
    penalty: "Глоба",
    unstaked: "Освободено",
    payment: "Плащане",
    registrationFailed:"Регистрацията не може да се осъществи, моля опреснете страницата...",
    earn:"Печели",
    iscoming:"идва",
    soon:"скоро..."
  };

  const strings = lang === "en" ? englishStrings : bulgarianStrings;

  const [isTransactionsView, setTransactionsView] = useState(true);

  const setTable = () => {
    setTransactionsView(!isTransactionsView);
    console.log("Table: ", isTransactionsView);
    setCurrentPage(1);
  };

  useEffect(() => {
    if (!isTransactionsView) {
      applyTransFilter()
    }
  }, [isTransactionsView]);


  useEffect(() => {
      // Prevent from calling in the beginning
      if (!isPageLoaded || sharedStake) {
        return
      }
      // Get the 'data' parameters from the URL
      const signature = getQueryParameter("signature");
      const data = getQueryParameter("data");
      requestMain(data, signature); // trash comment
  }, [sharedStake]);

  useEffect(() => {
    // Prevent from calling in the beginning
    if (!isPageLoaded || sharedUnstake) {
      return
    }
    // Get the 'data' parameters from the URL
    const signature = getQueryParameter("signature");
    const data = getQueryParameter("data");
    requestMain(data, signature); // trash comment
}, [sharedUnstake]);

  const renderStatus = (stat: number) => {
    switch (stat) {
      case 0:
        return <span className="text-red-600">{strings.aborted}</span>;
      case 1:
        return <span className="text-gray-500">{strings.pending}</span>;
      case 2:
        return <span className="text-blue-600">{strings.completed}</span>;
      case 3:
        return <span className="text-green-600">{strings.waiting}</span>;
      case 4:
        return <span className="text-orange-400">{strings.paid}</span>;
      case 5:
        return <span className="text-orange-400">{strings.accrued}</span>;
    }
  };

  const renderType = (fixed: boolean) => {
    if (fixed) {
      return <span>{strings.fixed}</span>;
    } else {
      return <span>{strings.flexible}</span>;
    }
  };

  const renderKind = (kind: number) => {
    switch (kind) {
      case -1:
        return <span>{strings.all}</span>;
      case 0:
        return <span>{strings.staked}</span>;
      case 1:
        return <span>{strings.unstaked}</span>;
      case 2:
        return <span>{strings.rewards}</span>;
      case 3:
        return <span>{strings.penalty}</span>;
      case 4:
        return <span>{strings.payment}</span>;
      default:
        return <span>{strings.unknown}</span>; // Fallback for unexpected values
    }
  };

  const [transFilterKind, setTransFilterKind] = useState(0);
  const [transFilterCoin, setTransFilterCoin] = useState('-');

  const transFilterKindStrings = [
    `${strings.all}`,
    `${strings.staked}`,
    `${strings.unstaked}`,
    `${strings.rewards}`,
    `${strings.penalty}`,
    `${strings.payment}`
  ]


  
  const calculateDates = () => {
    const now = new Date();
    const tenDaysAgo = new Date(now);
    tenDaysAgo.setDate(now.getDate() - 10);

    const formatDate = (date: Date) => {
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0"); // Months are zero-based
      const year = String(date.getFullYear()).slice(-2); // Extract the last two digits of the year
      return `${day}.${month}.${year}`; // Format as DD.MM.YY
    };

    return {
      start: formatDate(tenDaysAgo),
      end: formatDate(now),
    };
  };

  const { start, end } = calculateDates();

  const handleApplyTransFilter = async () => {
    setCurrentPage(1);
    applyTransFilter();
  };

  const applyTransFilter = async () => {
    // console.log("Apply user filter"); // trash

    let formattedFrom;
    let formattedTo;
    if (selected == undefined) {
      formattedFrom = start;
      formattedTo = end;
    } else {
      //@ts-ignore
      formattedFrom = formatDate(selected.from);
      //@ts-ignore
      formattedTo = formatDate(selected.to);
    }

    let abbr = transFilterCoin === strings.all ? 'all' : transFilterCoin;
    let kind = transFilterKind - 1;

    // console.log('======> Transactions filter: abbr=' + abbr + ' kind=' + kind ); // trash
    // console.log('======> Dates: from=' + formattedFrom + ' to=' + formattedTo ); // trash

    console.log("Applying filters fetch..."); // trash
    try {
      setLoadingTrans(true);
      const res = await fetch(
        `${userPanelUrl}/user/transactions?abbr=${abbr}&kind=${kind}&start=${formattedFrom}&end=${formattedTo}&page=${currentPage - 1}&limit=${resultsPerPage}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token: `${authtoken}`, // Assuming Bearer token
          },
        }
      );

      if (res.ok) {
        const jsonData = await res.json();
        setTransactions(jsonData.array);
        setTotalPages(jsonData.pages);
        setLoadingTrans(false);
        return jsonData || []; // Return transactions directly
      } else {
        setLoadingTrans(false);
        throw new Error("Apply filter transactions response failed!");
      }
    } catch (error) {
      setLoadingTrans(false);
      throw new Error("Apply filter transactions response retriesfailed!");
    }
  };

/*
  useEffect(() => {
    if (!isTransactionsView) {
      applyTransFilter(); 
    }
  }, [isTransactionsView]);
*/


  const handleInputChange = (e: any) => {
    const value = e.target.value;
    // Allow empty string or whole numbers only
    if (value === "" || /^[0-9]+$/.test(value)) {
      setTransactionStatus(value);
    }
  };

  // show stalled info
  if( isStalled ) {
    console.log('*** Stalled (Under construction)****')
    return (
    <div
        style={{
          fontFamily: 'Source Sans 3', 
          display: "flex",
          flexDirection: "column", // Stack components vertically
          justifyContent: "top",
          alignItems: "center", // Center horizontally
          height: "100vh", // Full viewport height
          gap: "20px", // Add space between the Stalled components
        }}
      > 

      <div className="left-0 w-full min-h-screen flex flex-col items-left bg-gr bg-[#f5f5fa]">
        <div className="left-0 w-full h-fit p-4 lg:p-6 rounded-xl bg-white">
          <Stalled text={strings.earn} effect={0} delay={0} fontSize={80} />
          <Stalled text={strings.iscoming} effect={0} delay={2} fontSize={30} />
          <Stalled text={strings.soon} effect={0} delay={4} fontSize={20} />
        </div>
      </div>
    </div>

    );}

  return (
    <div className="left-0 w-full min-h-screen flex flex-col items-left bg-gr bg-[#f5f5fa]">
      <div className="left-0 w-full h-fit p-4 lg:p-6 rounded-xl bg-white">
        <div className="left-0 w-full flex justify-between items-center mb-4">
          <h2 className="flex font-semibold text-alpha-800 text-base md:text-lg lg:text-2xl">
            {strings.totalWalletValue}
          </h2>
          <LogoDemo
              src={ updateResponseStatus === 401 ? "/icon_invalid_session.svg" : "/icon_disconnected.svg" }
              fallback="logo"
              clickable={false}
              className={`flex size-8 ${isDisconnected ? "" : "hidden"}`}
            />
        </div>
        <div>
          {loading? (
            <div className="flex items-center justify-center" >
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
              {strings.loadingData}
            </div>
          ) : (
            <></>
          )}
        </div>


        <div className="table">
          <div className="flex flex-col ">
            <div className="py-2.5 flex gap-5" >
              <div>
                <h1 className="font-normal text-left min-w-15/100 sm:text-xl mb-3">
                  {strings.stakingBalance}
                </h1>
                <h1 className="font-medium text-blu text-left min-w-15/100 sm:text-xl">
                  {formatFloat(earn[0], '0') || 0} {earn[3]}
                </h1>
              </div>

              <div>
                <h1 className="font-normal text-left min-w-15/100 sm:text-xl mb-3">
                  {strings.totalRewards}
                </h1>
                <h1 className="font-medium text-blu text-left min-w-15/100 sm:text-xl flex flex-col sm:flex-row">
                  {formatFloat(earn[1], '0') || 0} {earn[3]}
                  <div className="font-medium text-gre text-sm inline ml-1">
                    +{formatFloat(earn[2], '0') || 0} {earn[3]} (%
                    {roundToTwoDecimals(calculatePercentage(earn[2], earn[1]))})
                  </div>
                </h1>
              </div>

              <p
                style={{ fontFamily: 'Arial, sans-serif', fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "clig" 0'  }}
                className={`font-normal text-right min-w-15/100 sm:text-xl mb-3 ${
                  !earn[4] ? "hidden" : "text-orange-500"
                }`}
              >
                {earn[6]} v({earn[5]})
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="left-0 w-full h-fit p-4 lg:p-6 rounded-xl mt-4 bg-white">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2
            className={`font-semibold text-alpha-800 text-base md:text-lg lg:text-2xl ${
              isTransactionsView ? "hidden" : ""
            }`}
          >
            {!isTransactionsView ? strings.transactions : strings.cryptoAssets}
          </h2>
          <Button
            className={`bg-blu hover:bg-blu/70 ${
              isTransactionsView ? "hidden" : ""
            }`}
            onClick={() => setTable()}
          >
            {" "}
            {isTransactionsView ? strings.transactions : strings.cryptoAssets}
          </Button>
        </div>

        <div
          className={`flex ${
            !isTransactionsView ? "justify-center" : "justify-between"
          } items-center mb-4`}
        >
          <h2
            className={`font-semibold text-alpha-800 text-base md:text-lg lg:text-2xl ${
              !isTransactionsView ? "hidden" : ""
            }`}
          >
            {!isTransactionsView ? strings.transactions : strings.cryptoAssets}
          </h2>
          <div
            className={`p-4 space-y-4 ${isTransactionsView ? "hidden" : ""}`}
          >
            <div className="flex flex-col justify-center items-center w-full sm:flex-row gap-2">
              <div className="relative flex-grow">
                <Button
                  className="h-9 text-blu hover:text-blu/70 bg-white hover:bg-white/70"
                  onClick={handleApplyTransFilter}
                >
                  {strings.apply}
                </Button>
                
                <Search className="hidden absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                <Input
                  type="text"
                  placeholder={`${strings.search}`}
                  value={transactionStatus}
                  onChange={handleInputChange}
                  className="hidden pl-8 h-9 text-sm"
                />
              </div>
              <span>{strings.filter}</span>

              <DropdownMenu>
                <DropdownMenuTrigger className="md:min-w-[120px] h-9" asChild>
                  <Button
                    variant="outline"
                    className="flex justify-between gap-2"
                  >
                    {
                      //@ts-ignore
                      transFilterCoin
                    }{" "}
                    <MdOutlineKeyboardArrowDown className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuLabel>{strings.asset}</DropdownMenuLabel>

                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    // @ts-ignore
                    value={transFilterCoin}
                    onValueChange={(value) => {
                      // console.log("paymasd: ", value); // trash
                      // @ts-ignore
                      setTransFilterCoin(value);
                    }}
                  >
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={strings.all}
                      className="gap-2"
                    >
                      {strings.all}
                    </DropdownMenuRadioItem>

                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value="CHANGE"
                      className="gap-2"
                    >
                      CHANGE
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value="HYDRA"
                      className="gap-2"
                    >
                      HYDRA
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value="ETH"
                      className="gap-2"
                    >
                      ETH
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value="USDC"
                      className="gap-2"
                    >
                      USDC
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger className="md:min-w-[120px] h-9" asChild>
                  <Button
                    variant="outline"
                    className="flex justify-between gap-2"
                  >
                    {
                      //@ts-ignore
                      transFilterKindStrings[transFilterKind]
                    }{" "}
                    <MdOutlineKeyboardArrowDown className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuLabel>{strings.kind}</DropdownMenuLabel>

                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    // @ts-ignore
                    value={transFilterKind}
                    onValueChange={(value) => {
                      // console.log("paymasd: ", value); // trash
                      // @ts-ignore
                      setTransFilterKind(value);
                    }}
                  >
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={0}
                      className="gap-2"
                    >
                      {transFilterKindStrings[0]}
                    </DropdownMenuRadioItem>

                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={1}
                      className="gap-2"
                    >
                      {transFilterKindStrings[1]}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={2}
                      className="gap-2"
                    >
                      {transFilterKindStrings[2]}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={3}
                      className="gap-2"
                    >
                      {transFilterKindStrings[3]}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={4}
                      className="gap-2"
                    >
                      {transFilterKindStrings[4]}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      // @ts-ignore
                      value={5}
                      className="gap-2"
                    >
                      {transFilterKindStrings[5]}
                    </DropdownMenuRadioItem>

                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <Popover onOpenChange={(open) => setIsOpenCalendar(open)}>
                <PopoverTrigger asChild>
                  <Button
                    id="date"
                    variant={"outline"}
                    className={cn(
                      "w-[240px] justify-start text-left font-normal h-9",
                      !selected && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selected?.from ? (
                      selected.to ? (
                        <>
                          {format(selected.from, "MM/dd/yy")} -{" "}
                          {format(selected.to, "MM/dd/yy")}
                        </>
                      ) : (
                        format(selected.from, "MM/dd/yy")
                      )
                    ) : (
                      <span>{strings.pick}</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  id="CalenderID"
                  className="w-auto p-0"
                  align="start"
                  side="bottom"
                  avoidCollisions={false}
                >
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={selected?.from}
                    selected={selected}
                    onSelect={setSelected}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <Button
            className={`bg-blu hover:bg-blu/70 ${
              !isTransactionsView ? "hidden" : ""
            }`}
            onClick={() => setTable()}
          >
            {" "}
            {isTransactionsView ? strings.transactions : strings.cryptoAssets}
          </Button>
        </div>

        <div className={`flex left-aligned ${isTransactionsView ? "hidden" : ""}`}>
          <PaginationDemo
            of={strings.of}
            pages={strings.pages}
            totalPages={totalPages}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            refreshFunction={null}
          />
          <div className="flex" >
            {loadingTrans? (
              <div className="flex items-center justify-center" >
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              </div>
            ) : (
              <></>
            )}
          </div>

        </div>
        {loading ? (
          <p>{strings.loadingData}</p>
        ) : isTransactionsView ? (
          // Alternate table view (Transactions table)
          coinsList.length > 0 ? (
            
            <table className="table">
              <thead className="border-b bg-bbbeta border-bbeta">
                <tr className="py-2.5">
                  <th className="font-normal text-left min-w-15/100">
                    {strings.asset}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.stakingOptions}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.estAPR}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.stakingBalance}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.balanceValue}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.totalRewards}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.rewardValue}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.actions}
                  </th>
                </tr>
              </thead>
              <tbody>
                {coinsList.map((stake: Asset) => (
                  <tr
                    className="border-b border-bbeta lg:even:bg-beta_big"
                    key={stake.coin_id}
                  >
                    <td
                      className="border-y border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                      data-label={strings.asset}
                    >
                      <div className="flex justify-end lg:items-center lg:justify-start gap-2 font-semibold smaller">
                        {/* Logo */}
                        <LogoDemo
                          //@ts-ignore
                          src={coinLogos[stake.coin_abbr]}
                          fallback="logo"
                          className="size-5 lg:size-5"
                        />
                        {stake.coin_abbr}
                      </div>
                    </td>
                    <td
                      data-label={strings.stakingOptions}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {stake.options === 0
                        ? strings.flexible
                        : stake.options === 1
                        ? strings.fixed
                        : stake.options === 2
                        ? strings.flexibleFixed
                        : strings.unknown}
                    </td>
                    <td
                      data-label={strings.estAPR}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {roundToTwoDecimals(stake.apr_min)}-
                      {roundToTwoDecimals(stake.apr_max)}%
                    </td>
                    <td
                      data-label={strings.stakingBalance}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {formatFloat(stake.staking, '-')}{" "}
                      <div className="text-gra inline">{stake.coin_abbr}</div>
                    </td>
                    <td
                      data-label={strings.balanceValue}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {formatFloat(stake.staking_value, '-')} {earn[3]}
                    </td>
                    <td
                      data-label={strings.totalRewards}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {formatFloat(stake.rewards, '-')}{" "}
                      <div className="text-gra inline">{stake.coin_abbr}</div>
                    </td>
                    <td
                      data-label={strings.rewardValue}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {formatFloat(stake.rewards_value,'-')} {earn[3]}
                    </td>
                    <td
                      data-label={strings.actions}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      <div className="flex lg:justify-center justify-end gap-4 lg:gap-0">
                        <LogoDemo
                          src="/icon_stake.svg"
                          onClick={() =>
                            showStake(stake.coin_id, stake.coin_abbr)
                          }
                          clickable={true}
                          fallback="logo"
                          id={stake.coin_id}
                          data-abr={stake.coin_abbr}
                          className="size-5 lg:size-7 transition duration-300 ease-in-out transform lg:border lg:border-[#e6e2f9] lg:mr-0 lg:ml-2 lg:hover:bg-white lg:bg-[#e6e2f9] lg:p-1 rounded-md rotate-180"
                        />
                        <LogoDemo
                          src="/icon_unstake.svg"
                          onClick={() =>
                            showUnstake(stake.coin_id, stake.coin_abbr)
                          }
                          fallback="logo"
                          clickable={true}
                          className="size-5 lg:size-7 lg:hover:bg-white lg:bg-[#e6e2f9] lg:p-1 rounded-md rotate-180 lg:mr-0 lg:ml-2 lg:border lg:border-[#e6e2f9] transition duration-300 ease-in-out transform"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            registrationFailed ?
              <p>{strings.registrationFailed}</p>
            :
              <p>{strings.bePatient}</p>
          )
        ) : // Default view (Crypto Assets table)
        transactions.length > 0 ? (
          <div>
            <table className="table">
              <thead className="border-b bg-bbbeta border-bbeta">
                <tr className="py-2.5">
                  <th className="font-normal text-left min-w-15/100">
                    {strings.asset}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.stakingOptions}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.kind}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.amount}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.status}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.transactionDate}
                  </th>
                  <th className="font-normal text-left min-w-15/100">
                    {strings.completionDate}
                  </th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((trans: Transaction) => (
                  <tr
                    className="border-b border-bbeta lg:even:bg-beta_big"
                    data-label={strings.asset}
                  >
                    <td
                      className="border-y border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                      data-label={trans.abbr}
                    >
                      <div className="flex justify-end lg:items-center lg:justify-start gap-2 font-semibold smaller">
                        {/* Logo */}
                        <LogoDemo
                          //@ts-ignore
                          src={coinLogos[trans.abbr]}
                          fallback="logo"
                          className="size-5 lg:size-5"
                        />
                        {trans.abbr}
                      </div>
                    </td>

                    <td
                      data-label={strings.estAPR}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {trans.fixed !== false &&
                        `${trans.maturity}-${strings.days}`}{" "}
                      {renderType(trans.fixed)} {trans.apr}%{" "}
                      {strings.estAPR}
                    </td>
                    <td
                      data-label={strings.stakingBalance}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {renderKind(trans.kind)}
                    </td>
                    <td
                      data-label={strings.balanceValue}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {formatFloat(trans.amount)}
                    </td>
                    <td
                      data-label={strings.totalRewards}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {renderStatus(trans.status)}
                    </td>
                    <td
                      data-label={strings.rewardValue}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {dateUTC2Local(trans.start)}
                    </td>
                    <td
                      data-label={strings.rewardValue}
                      className="border-b border-bbeta lg:border-0 even:bg-beta lg:even:bg-transparent"
                    >
                      {dateUTC2Local(trans.end)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationDemo
              of={strings.of}
              pages={strings.pages}
              totalPages={totalPages}
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              refreshFunction={null}
            />
          </div>
        ) : (
          <p>{strings.noData}</p>
        )}

        {sharedUnstake && (
          <ModalComponentUnstake
            sharedUnstake={sharedUnstake}
            setSharedUnstake={setSharedUnstake}
            coin_id={sharedID}
            coin_abr={sharedAbr}
            token={authtoken}
            lang={lang}
          />
        )}
        {sharedStake && (
          <ModalComponentStake
            sharedStake={sharedStake}
            setSharedStake={setSharedStake}
            coin_id={sharedID}
            coin_abr={sharedAbr}
            token={authtoken}
            lang={lang}
            currency={earn[3]}
          />
        )}
      </div>
    </div>
  );
};

export default Main;
