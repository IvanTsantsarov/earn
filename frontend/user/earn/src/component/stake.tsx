import React, { useState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { Circle } from "lucide-react";
import Link from 'next/link';
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Box from "./box";
import BoxInfo from "./boxinfo";
import { MdArrowBackIosNew } from "react-icons/md";
import { GrClose } from "react-icons/gr";
import { BsPlusCircle } from "react-icons/bs";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AiOutlineInfoCircle } from "react-icons/ai";
import { formatFloat, dateUTC2Local } from "@/utils/format";

interface ModalProps {
  sharedStake: boolean;
  setSharedStake: (close: boolean) => void;
  coin_id: number | undefined;
  coin_abr: string | undefined;
  token: string | undefined;
  lang: any;
  currency:string;
}

interface Profile {
  id: number;
  fixed: boolean;
  min: number;
  apr: number;
  maturity: number;
  penalty: number;
  redemption: number;
  date_start:string;
  date_mat:string;
}

const Modal: React.FC<ModalProps> = ({
  sharedStake,
  setSharedStake,
  coin_id,
  coin_abr,
  token,
  lang,
  currency
}) => {
  const closeModal = () => {
    // Inside the iframe
    const message = "HideBackdrop";
    const targetOrigin = process.env.extern_url + ""; // Replace with parent domain
    window.parent.postMessage(message, targetOrigin);
    // console.log('*************** SHADOW OFF' ); // trash
    setSharedStake(false);
    document.body.classList.remove("overflow-y-hidden");
  };


  const inputRef = useRef<HTMLInputElement>(null);

  const focus = () => {
    if (inputRef.current) {
    // console.log('Focus on ' + inputRef.current) // trash
      inputRef.current.focus();
    }
  };

  
  const [showOptions, setShowOptions] = useState(false);
  const [showStake, setShowStake] = useState(false);
  const [response, setResponse] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState(false);
  const [flexible, setFlexible] = useState(true);
  const [isCheckedAccept, setChecketAccept] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [preferences, setPreferences] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [over, setOver] = useState(false);
  const [under, setUnder] = useState(false);
  const [noBalance, setNoBalance] = useState(false);
  const [isValidAmount, setValidAmount] = useState(false);

  useEffect(() => {
    // Inside the iframe
    const message = "ShowBackdrop";
    const targetOrigin = process.env.extern_url + ''; // Replace with parent domain
    window.parent.postMessage(message, targetOrigin); // trash comment
    // console.log('*************** SHADOW ON' ); // trash
    const fetchData = async () => {
      const data = await fetchProfiles();
      setProfiles(data);
    };
    fetchData();
  }, []);

  const handleFocus = (event: any) => {
    event.target.blur(); // Prevent the input from being focused
  };

  const handleKeyDown = (event: any) => {
    event.preventDefault(); // Prevent any key press
  };

  const getCurrentDate = (): string => {
    const currentDate = new Date();
    let hour = currentDate.getHours();
    let minute = currentDate.getMinutes();

    if (minute > 0) {
      hour += 1;
      minute = 0;
    }

    const formattedDate = `${currentDate
      .getDate()
      .toString()
      .padStart(2, "0")} / ${(currentDate.getMonth() + 1)
      .toString()
      .padStart(2, "0")} / ${currentDate.getFullYear()}`;

    return formattedDate;
  };

  const floatRegex = /^(?:\d{1,16}|\d{0,15}\.\d{1,15}|\d{1,15}\.)$/;
  

  const onMinMaxAmountClick = () => {

    const numAmount = Number(amount)

    // @ts-ignore
    if( preferences?.min > balance ) {
      return
    }

    // @ts-ignore
    if( numAmount < preferences?.min){
      // console.log('onMazMin Max'); // trash
      // @ts-ignore
      setAmount( preferences?.min )
      setUnder(false);
      setOver(false);
      setNoBalance(false);
      setValidAmount(true) 
      return
    }

    if( numAmount > balance){
      // console.log('onMaxMin Max'); // trash
      setAmount( balance.toString() )
      setUnder(false);
      setOver(false);
      setNoBalance(false);
      setValidAmount(true) 
      return;
    }
    
    // console.log('minmax ok', numAmount, " ", amount); // trash
  }

  function testValue(value:string) {
    setValidAmount(false)
    // console.log('*** Valid amount start:', isValidAmount)

      // @ts-ignore
      if( preferences?.min > balance ) {
        setAmount( '0' )
        setUnder(false);
        setOver(false);
        setNoBalance(true);
        setValidAmount(false) 
        return
      }
    

    // Empty string replace with zero
    if (value === ''){
        value ='0' 
        console.log("Value is empty"); // trash ijh
        setAmount(value);
    }

    // Value is only a dot
    if( value.length === 1 ) {
      if( value.charAt(0) === '.' ) {
          console.log("Value only dot"); // trash ijh
          value = '0.'
          setAmount(value);
          return;
      }
    }

    // Fixes number starting with zero 
    if (value.length > 1 && (value.charAt(0) === '0' && value.charAt(1) !== '.') ) {
        console.log("Value started with zero"); // trash ijh
        value = value.substring(1);
        if (!floatRegex.test(value)) {
          console.log("value invalid:", value); // trash ijh
          setAmount('0');
          return; // Do nothing if the input is not a valid number
        }
  
        setAmount(value);
    }

    // Prevent non-numeric characters from being entered
    if (!floatRegex.test(value)) {
        console.log("Regex false:" + value); // trash ijh
        return; // Do nothing if the input is not a valid number
    }

    const numValue = Number(value)

    // Not A Number check
    if (isNaN(numValue)) {
        console.log("NaN:" + value); // trash ijh
        return;
    }

    
    // @ts-ignore
    const isUnder = numValue < preferences?.min
    setUnder(isUnder);

    const isOver = numValue > balance
    setOver( isOver )

    setAmount(value);

    setValidAmount(!isUnder && !isOver)

  }
  // Staking amount inserting check
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let value = event.target.value;
    testValue(value);
  };

  const getMaturityDate = (days: number): string => {
    const currentDate = new Date();
    currentDate.setDate(currentDate.getDate() + days + 1);

    let hour = currentDate.getHours();
    let minute = currentDate.getMinutes();

    if (minute > 0) {
      hour += 1;
      minute = 0;
    }

    const formattedDate = `${currentDate
      .getDate()
      .toString()
      .padStart(2, "0")} / ${(currentDate.getMonth() + 1).toString()
      .padStart(2, "0")} / ${currentDate.getFullYear()}`;

    return formattedDate;
  };

  
  const handleCheckedAccept = () => {
    setChecketAccept(!isCheckedAccept);
  };

  const toggleOptions = () => {
    setShowOptions(!showOptions);
  };

  const handleStake = () => {
    setShowStake(true);
  };

  const handleFlexible = () => {
    setFlexible(true);
    handleStake();
  };

  const handleFixed = () => {
    setFlexible(false);
    handleStake();
  };

  const close = () => {
    setSharedStake(!sharedStake);
    setShowStake(false);
  };

  const ip = process.env.user_panel_url;
  
  const fetchProfiles = async (): Promise<Profile[]> => {
    try {
      // console.log(" **** FETCHING PRFILES START" );
      const res = await fetch(
        `${ip}/user/stake/profiles?user_id=1&coin_id=${coin_id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token: `${token}`,
          },
        }
      );

      // console.log(" **** FETCHING PRFILES END" );

      if (res.ok) {
        const data = await res.json();
        // console.log("Data: ", data);
        // console.log("Balance: ", data.balance);
        setBalance(data.balance);
        return data.profiles;
      } else {
        console.error("Fetch profiles response failed: ", res.statusText);
        return [];
      }
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  const put_stake = async () => {
    setLoading(true); // Set loading to true when request starts
    try {
      const res = await fetch(
        `${ip}/user/stake?user_id=1&profile_id=${preferences?.id}&amount=${amount}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            token: `${token}`,
          },
        }
      );

      if (res.ok) {
        setMsg(`${strings["Stake completed!"]} ${amount} ${coin_abr} !`);
        setError(false);
        setResponse(true);
      } else {
        const data = await res.json();
        setError(true);
        setMsg(`${data.Error}`);
        setResponse(true);
      }
    } catch (error) {
      setError(true);
      console.error(error);
      return [];
    } finally {
      setLoading(false); // Set loading to false when request finishes
    }
  };

  const ProfileList: React.FC<{
    profiles: Profile[];
    onClick: (id?: number) => void;
  }> = ({ profiles, onClick }) => {
    return (
      <div className="flex flex-col space-y-4">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="w-full h-10 border-gray-300 border-2 bg-gray-200 flex items-center rounded-lg p-3 justify-between cursor-pointer hover:opacity-50"
            onClick={() => onClick(profile.id)}
          >
            <h1 className="select-none" id="name">
              {profile.fixed
                ? `${profile.maturity} ${strings["days fixed"]}`
                : `${strings.Flexible}`}
            </h1>
            <h1>
              <span className="text-blu">
                {roundToTwoDecimals(profile.apr)}%
              </span>{" "}
              <span className="text-gra">{strings.APR}</span>
            </h1>
          </div>
        ))}
      </div>
    );
  };

  const handleProfileClick = (id?: number) => {
    console.log("Profile clicked, id:", id);
    if (id !== undefined) {
      const selectedProfile = profiles.find((profile) => profile.id === id);
      setPreferences(selectedProfile || null);
      handleStake();
    }
  };

  const roundToTwoDecimals = (num: number): number => {
    return parseFloat(num.toFixed(2));
  };

  const handlePercentageClick = (percentage: number) => {
    const calculatedAmount = (balance * percentage) / 100;
    setUnder(false);
    setOver(false);
    const inputElement = document.getElementById("inter") as HTMLInputElement;
    if (inputElement) {
      // @ts-ignore
      inputElement.value = calculatedAmount;
      testValue(calculatedAmount.toFixed())
    }
  };

  const calculateNextReward = (days:number = 1): string => {
    const numAmount = Number(amount)
    if (preferences && numAmount > 0) {
      const dailyAPR = preferences.apr / 100.0 / 365.0;
      const dailyReward = numAmount * dailyAPR * days;
      return dailyReward.toFixed(6) + ` ${coin_abr}`;
    }
    return `0.000000 ${coin_abr}`;
  };

  const englishStrings = {
    Back: "Back",
    Loading: "Loading",
    "Compounded daily": "Compounded daily",
    APR: "APR",
    Stake: "Stake",
    "Minimum amount is": "Minimum amount is",
    "Max amount is": "Max amount is",
    "Not enought balance": "Not enought balance",
    "Account balance": "Account balance",
    Buy: "Buy",
    Sell: "Sell",
    Deposit: "Deposit",
    "Payout type": "Payout type",
    "Accrual start date": "Accrual start date",
    "Accrual start date info": "The moment when the staked amount starts earning rewards.",
    "Next payout date": "Next payout date",
    "Next payout date info": "Accrued rewards are paid out every 24 hours following the accrual start date. All rewards are automatically compounded (added to the total staked balance of the user).",
    "Expected reward": "Expected reward",
    "Expected next reward": "Expected next reward",
    "Expected reward info": " Estimated reward based on chosen staking option, respective APR, and staked amount.",
    "Estimated amount of next reward": "Estimated amount of next reward",
    "Redemption period": "Redemption period",
    "Redemption period info": "A waiting period before the unstaked amount and any accrued yields are released to the user's Flexible wallet, during which rewards are not generated.",
    "Maturity date": "Maturity date",
    "Maturity date info": "Only fixed-term staking options have a maturity date. It denotes the moment when the staked balance and the total reward are released to the user's Flexible wallet. Maturity dates are different for each user, depending on when they started staking (given the accrual start date).",
    Penalty: "Penalty",
    Flexible: "Flexible",
    "I accept the": "I accept",
    "Terms & Conditions of Changex Earn": "Terms & Conditions of Changex Earn",
    "Stake failed!": "Stake failed!",
    "Stake completed!": "Stake completed!",
    OK: "OK",
    "Staking Option": "Staking Option",
    Amount: "Amount",
    "Choose Staking Options": "Choose Staking Options",
    "days fixed": "days fixed",
    day: "day",
    days: "days",
    "Compounded weekly": "Compounded weekly",
    "Compounded monthly": "Compounded monthly",
    penalty:
      "If you stake with a fixed term, you can still unstake part or all of your staked assets before the maturity date, however, you will be charged a penalty fee that is a percentage of the total amount being unstaked and you won’t receive any rewards on the unstaked amount.",
  };

  const bulgarianStrings = {
    Flexible: "Гъвкав",
    Loading: "Зарежда се",
    "Compounded daily": "Съставен ежедневно",
    "Compounded weekly": "Съставен седмично",
    "Compounded monthly": "Съставен месечно",
    Back: "Назад",
    APR: "ГПР",
    Stake: "Заложи",
    "Minimum amount is": "Минималната сума е",
    "Max amount is": "Максималната сума е",
    "Not enought balance": "Недостатъчна наличност",
    "Account balance": "Баланс по сметката",
    Buy: "Купи",
    Sell: "Продай",
    Deposit: "Депозирай",
    "Payout type": "Тип на изплащане",
    "Accrual start date": "Начална дата на начисляване",
    "Accrual start date info": "Дата, от която започва начисляването",
    "Next payout date": "Следваща дата на изплащане",
    "Next payout date info": "Наградите се изплащат на 24 часа със започването на начисляването. Те се натрупват на принципа на сложната лихва.",
    "Expected reward": "Очаквана награда",
    "Expected next reward": "Очаквана следваща награда",
    "Expected reward info": "Очаквана награда според избраният профил (респ. годишната лихва) и заложената сума.",
    "Estimated amount of next reward": "Очакван размер на следващата награда",
    "Redemption period": "Период за осребряване",
    "Redemption period info": "Период на изчакване в дни при гъвкавият стейк, след който парите се получават в портфейла на клиента.",
    "Maturity date": "Дата на падеж",
    "Maturity date info": "При фиксирания стейк това е датата на който приключва и задържаната сума, заедно с наградата се връща в портфейла на клиента.",
    Penalty: "Наказание",
    "I accept the": "Приемам",
    "Terms & Conditions of Changex Earn": "Общите условия на Changex Earn",
    "Stake failed!": "Залагането не успя!",
    "Stake completed!": "Залагането е завършено!",
    OK: "ОК",
    "Staking Option": "Опция за залагане",
    Amount: "Сума",
    "Choose Staking Options": "Изберете опции за залагане",
    "days fixed": "дни фиксирани",
    day: "ден",
    days: "дни",
    penalty:
      "Ако заложите с фиксиран срок, все още можете да премахнете част или всичките си заложени активи преди датата на падежа, но ще бъдете таксувани с наказателна такса, която е процент от общата незаложена сума и няма да получите никакви награди върху незаложената сума.",
  };

  // console.log('Stake modal currency is:' + currency)
  const strings = lang === "en" ? englishStrings : bulgarianStrings;
  const linkBuy = process.env.extern_url + "/" + lang + "/buy/" + coin_abr + "-" + currency;
  const linkDeposit = process.env.extern_url + "/" + lang + "/balances?deposit=" + coin_abr;

  // Function to calculate and send the new height
  const modalRef = useRef(null);

  useEffect(() => {
    // Function to post the modal height to the parent window
    const sendHeightToParent = (height: any) => {
      let customHeight = height + 30;
      let message = `SetHeight:${customHeight}`;
      if (customHeight < document.body.clientHeight) {
        customHeight = document.body.clientHeight;
        message = `SetHeight:${customHeight}`;
      }
      // console.log("Modal h: ", message); // trash
      const targetOrigin = process.env.extern_url + ""; // Replace with parent domain
      window.parent.postMessage(message, targetOrigin);
      // console.log("CLIENT HEIGHT sentet height: ", message);
    };

    // Initialize the ResizeObserver
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        if (entry.target === modalRef.current) {
          // Send the new height to the parent
          sendHeightToParent(entry.contentRect.height);
        }
      }
    });

    // Start observing the modal element for height changes
    if (modalRef.current) {
      observer.observe(modalRef.current);
    }

    // Cleanup on component unmount
    return () => {
      if (modalRef.current) {
        observer.unobserve(modalRef.current);
      }
    };
  }, [showStake]);

  const redirectToBuy: React.MouseEventHandler<HTMLHeadingElement> = (event) => {
      // @ts-ignore
      window.top.location.href = linkBuy;
      // alert('*** Redirects to buy:' + linkBuy); // trash
  };

  const redirectToDeposit: React.MouseEventHandler<HTMLHeadingElement> = (event) => {
    // @ts-ignore
    window.top.location.href = linkDeposit
    // alert('*** Redirects to deposit:' + linkDeposit); // trash
};

  return (
    <div
      id="modelConfirm" // Attach ref to the modal element
      className={`fixed z-50 inset-0 bg-black bg-opacity-50 overflow-y-auto max-h-full w-full px-4 ${
        sharedStake ? "block" : "hidden"
      }`}
    >
      {showStake && !response && (
        <div
          className="relative top-7 mx-auto shadow-xl rounded-md bg-white max-w-md"
          ref={modalRef}
        >
          <div className="flex justify-between items-baseline p-2">
            <div>
              <h1
                className="flex items-center cursor-pointer bg-transparent text-gray-400 hover:bg-gray-200 hover:text-gray-900 rounded-lg text-base p-1.5"
                onClick={() => setShowStake(false)}
              >
                <MdArrowBackIosNew /> {strings.Back}
              </h1>
            </div>
            <div>
              <h1 className="text-2xl mr-4">
                {strings.Stake} {coin_abr}
              </h1>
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
            <form className="w-full max-w-full">
              <div className="grid w-full items-center gap-4">
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="name">{strings["Staking Option"]}</Label>
                  <div
                    className="w-full h-10 bg-gray-200 border-gray-300 border-2 flex items-center rounded-lg p-3 justify-between cursor-pointer"
                    onFocus={handleFocus}
                    onKeyDown={handleKeyDown}
                    ref={inputRef}
                  >
                    {preferences?.fixed ? (
                      <>
                        <h1 className="select-none" id="name">
                          {preferences.fixed
                            ? `${preferences.maturity} ${strings["days fixed"]}`
                            : `${strings.Flexible}`}
                        </h1>
                        <h1>
                          <span className="text-blu">
                            {roundToTwoDecimals(preferences.apr)}%
                          </span>{" "}
                          <span className="text-gra">{strings.APR}</span>
                        </h1>
                      </>
                    ) : (
                      <>
                        <h1 className="select-none" id="name">
                          {strings.Flexible}
                        </h1>
                        <h1>
                          <span className="text-blu">
                            {roundToTwoDecimals(preferences?.apr || 0)}%
                          </span>{" "}
                          <span className="text-gra">{strings.APR}</span>
                        </h1>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-col space-y-1.5 relative">
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="name">
                      <div
                        className="w-full cursor-pointer"
                        onClick={() => onMinMaxAmountClick()}
                      >
                          {strings.Amount}
                          {
                            // @ts-ignore
                            under && (
                              <span className="text-red-600 inline ml-2 hover:cursor-pointer">
                                {" "}
                                {strings["Minimum amount is"]} {preferences?.min}
                              </span>
                            )
                          }
                          {
                            // @ts-ignore
                            over && (
                              <span className="text-red-600 inline ml-2 hover:cursor-pointer">
                                {" "}
                                {strings["Max amount is"]} {balance}
                              </span>
                            )
                          }
                          {
                            // @ts-ignore
                            noBalance && (
                              <span className="text-red-600 inline ml-2 hover:cursor-pointer">
                                {" "}
                                {strings["Not enought balance"]} {balance}
                              </span>
                            )
                          }

                        </div>
                    </Label>
                    <Input
                      id="inter"
                      type="text"
                      value={amount}
                      placeholder={`Min. amount ${preferences?.min} ${coin_abr}`}
                      //@ts-ignore
                      onChange={handleChange}
                    />
                  </div>
                  <Label htmlFor="name" className="relative">
                    {strings["Account balance"]}{" "}
                    <span className="font-light text-sm">
                      {balance} {coin_abr}{" "}
                      <BsPlusCircle
                        className="inline text-blue-800 text-lg cursor-pointer"
                        onClick={toggleOptions}
                      />
                    </span>
                    {showOptions && (
                      <div className="bg-gray-100 p-5 h-[6rem] w-[6rem] text-gray-400 space-y-7 rounded-xl flex flex-col items-start justify-center absolute z-10 inset-0 left-[60%] top-5">
                        <h1 onClick={redirectToBuy} style={{ cursor: 'pointer', color: 'blue', textDecoration: 'underline' }}>{strings.Buy}</h1>
                        <h1 onClick={redirectToDeposit} style={{ cursor: 'pointer', color: 'blue', textDecoration: 'underline' }}>{strings.Deposit}</h1>
                      </div>
                    )}
                  </Label>
                  <div className="w-full h-20 p-1 gap-2 text-blu flex flex-wrap items-center justify-center">
                    <Button
                      variant="outline"
                      className="w-1/5 h-3/4"
                      onClick={() => handlePercentageClick(25)}
                    >
                      25%
                    </Button>
                    <Button
                      variant="outline"
                      className="w-1/5 h-3/4"
                      onClick={() => handlePercentageClick(50)}
                    >
                      50%
                    </Button>
                    <Button
                      variant="outline"
                      className="w-1/5 h-3/4"
                      onClick={() => handlePercentageClick(75)}
                    >
                      75%
                    </Button>
                    <Button
                      variant="outline"
                      className="w-1/5 h-3/4"
                      onClick={() => handlePercentageClick(100)}
                    >
                      100%
                    </Button>
                  </div>
                </div>
                <BoxInfo
                  data={strings["Accrual start date"]}
                  data1={dateUTC2Local(preferences?.date_start, false)}
                  data3={strings["Accrual start date info"]}
                />
                {!preferences?.fixed ? (
                  <>
                    <BoxInfo
                      data={strings["Next payout date"]}
                      data1={dateUTC2Local(preferences?.date_mat, false)}
                      data3={strings["Next payout date info"]}
                    />
                    <BoxInfo
                      data={strings["Expected next reward"]}
                      data1={calculateNextReward()}
                      data3={strings["Expected reward info"]}
                    />
                    <BoxInfo
                      data={strings["Redemption period"]}
                      data1={`${preferences?.redemption} ${strings.days}`}
                      data3={strings["Redemption period info"]}
                    />
                  </>
                ) : (
                  <>
                    <BoxInfo
                      data={strings["Maturity date"]}
                      data1={dateUTC2Local(preferences?.date_mat, false)}
                      data3={strings["Maturity date info"]}
                    />
                    <BoxInfo
                      data={strings["Expected reward"]}
                      data1={calculateNextReward(preferences?.maturity)}
                      data3={strings["Expected reward info"]}
                    />
                    <BoxInfo
                      data={strings.Penalty}
                      data1={`${roundToTwoDecimals(preferences.penalty)}%`}
                      data3={strings.penalty}
                    />
                  </>
                )}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="terms"
                    checked={isCheckedAccept}
                    onClick={handleCheckedAccept}
                  />
                  <label
                    htmlFor="terms"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {strings["I accept the"]}{" "}
                    <a
                      href="https://app.changex.io/en/legal/terms"
                      target="_blank"
                      className="text-blu hover:underline"
                    >
                      {strings["Terms & Conditions of Changex Earn"]}
                    </a>
                  </label>
                </div>
              </div>
            </form>
            {isCheckedAccept ? (
              <>
                {!under && !over && isValidAmount? (
                  <Button
                    className="w-full bg-blu text-white mt-4"
                    onClick={put_stake}
                    disabled={loading}
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                        {/* Add a spinner if you have one */}
                        {strings.Loading}{" "}
                        {/* You can replace this with "Loading..." or a localized string */}
                      </div>
                    ) : (
                      <>
                        {strings.Stake} {amount} {coin_abr}
                      </>
                    )}
                  </Button>
                ) : (
                  <Button className="w-full bg-blu text-white mt-4" disabled>
                    {strings.Stake} {amount} {coin_abr}
                  </Button>
                )}
              </>
            ) : (
              <Button className="w-full bg-blu text-white mt-4" disabled>
                {strings.Stake} {amount} {coin_abr}
              </Button>
            )}
          </div>
        </div>
      )}

      {!showStake && !response && (
        <div className="relative top-40 mx-auto shadow-xl rounded-md bg-white max-w-md">
          <div className="flex justify-end p-2">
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

          <div className="p-6 pt-0 text-center">
            <Label className="text-2xl font-normal mt-5 mb-6">
              {strings["Choose Staking Options"]} {coin_abr}
            </Label>
            <div className="mt-5">
              {profiles && profiles.length > 0 ? (
                <ProfileList profiles={profiles} onClick={handleProfileClick} />
              ) : (
                <p>{strings.Loading}...</p>
              )}
            </div>
          </div>
        </div>
      )}

      {response && (
        <div className="relative top-40 mx-auto shadow-xl rounded-md bg-white max-w-md">
          <div className="p-6 pt-0 text-center flex justify-center flex-col items-center">
            {error ? (
              <>
                <div className="mt-7">
                  <svg
                    width="88"
                    height="88"
                    viewBox="0 0 88 88"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_4563_528)">
                      <path
                        d="M43.998 7.49314e-08C38.2199 -1.117e-08 32.4983 1.13809 27.16 3.3493C21.8217 5.56051 16.9711 8.80152 12.8853 12.8873C8.79957 16.9731 5.55856 21.8236 3.34735 27.1619C1.13614 32.5003 -0.00195312 38.2218 -0.00195312 44C-0.00195312 49.7782 1.13614 55.4997 3.34735 60.8381C5.55856 66.1764 8.79957 71.0269 12.8853 75.1127C16.9711 79.1985 21.8217 82.4395 27.16 84.6507C32.4983 86.8619 38.2199 88 43.998 88C55.6676 87.9993 66.8589 83.363 75.11 75.1109C83.3611 66.8588 87.9962 55.667 87.9955 43.9974C87.9948 32.3279 83.3584 21.1366 75.1064 12.8855C66.8543 4.63437 55.6624 -0.000680474 43.9929 7.49314e-08H43.998ZM44.0032 84.4888C35.9952 84.4892 28.167 82.115 21.5084 77.6664C14.8498 73.2177 9.65986 66.8945 6.59498 59.4963C3.5301 52.098 2.72788 43.9571 4.28979 36.1029C5.85169 28.2488 9.70755 21.0341 15.3698 15.3714C21.032 9.70865 28.2463 5.85213 36.1003 4.28952C43.9543 2.72691 52.0953 3.52838 59.4938 6.5926C66.8924 9.65681 73.2161 14.8461 77.6653 21.5043C82.1146 28.1625 84.4895 35.9906 84.4898 43.9985C84.477 54.7328 80.2073 65.0238 72.6173 72.6143C65.0274 80.2048 54.7374 84.4752 44.0032 84.4888Z"
                        fill="#DC2E3A"
                      />
                      <path
                        d="M45.8783 44.0001L60.611 29.2673C61.1297 28.7486 61.1297 27.9077 60.611 27.389C60.0923 26.8704 59.2513 26.8703 58.7327 27.389L44 42.1218L29.2673 27.389C28.7486 26.8703 27.9077 26.8703 27.389 27.389C26.8704 27.9077 26.8703 28.7487 27.389 29.2673L42.1217 44L27.389 58.7328C26.8703 59.2514 26.8703 60.0924 27.389 60.6111C27.6483 60.8704 27.9883 61 28.3282 61C28.6681 61 29.008 60.8704 29.2674 60.6111L44 45.8784L58.7326 60.6111C58.9919 60.8704 59.3319 61 59.6718 61C60.0117 61 60.3516 60.8704 60.611 60.6111C61.1297 60.0924 61.1297 59.2514 60.611 58.7328L45.8783 44.0001Z"
                        fill="#DC2E3A"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_4563_528">
                        <rect width="88" height="88" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </div>
                <Label className="text-4xl mt-7 mb-3 text-[#DC2E3A] font-bold">
                  {strings["Stake failed!"]}
                </Label>
              </>
            ) : (
              <>
                <div className="mt-7">
                  <svg
                    width="88"
                    height="88"
                    viewBox="0 0 88 88"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <g clipPath="url(#clip0_4563_535)">
                      <path
                        d="M62.6372 28.6323L35.6212 55.6461L25.3714 45.3911C25.2084 45.2281 25.015 45.0988 24.8021 45.0106C24.5892 44.9224 24.3609 44.877 24.1305 44.8769C23.9 44.8769 23.6718 44.9222 23.4588 45.0104C23.2459 45.0986 23.0524 45.2278 22.8894 45.3908C22.7264 45.5537 22.5971 45.7472 22.5089 45.9601C22.4207 46.173 22.3752 46.4012 22.3752 46.6317C22.3752 46.8621 22.4205 47.0904 22.5087 47.3033C22.5969 47.5163 22.7261 47.7097 22.889 47.8727L35.6212 60.6107L65.118 31.1146C65.447 30.7856 65.6318 30.3394 65.6318 29.8742C65.6318 29.4089 65.447 28.9627 65.118 28.6337C64.7891 28.3048 64.3429 28.1199 63.8776 28.1199C63.4124 28.1199 62.9662 28.3048 62.6372 28.6337V28.6323ZM43.998 7.49314e-08C38.2199 -1.117e-08 32.4983 1.13809 27.16 3.3493C21.8217 5.56051 16.9711 8.80152 12.8853 12.8873C8.79957 16.9731 5.55856 21.8236 3.34735 27.1619C1.13614 32.5003 -0.00195312 38.2218 -0.00195312 44C-0.00195312 49.7782 1.13614 55.4997 3.34735 60.8381C5.55856 66.1764 8.79957 71.0269 12.8853 75.1127C16.9711 79.1985 21.8217 82.4395 27.16 84.6507C32.4983 86.8619 38.2199 88 43.998 88C55.6676 87.9993 66.8589 83.363 75.11 75.1109C83.3611 66.8588 87.9962 55.667 87.9955 43.9974C87.9948 32.3279 83.3584 21.1366 75.1064 12.8855C66.8543 4.63437 55.6624 -0.000680474 43.9929 7.49314e-08H43.998ZM44.0032 84.4888C35.9952 84.4892 28.167 82.115 21.5084 77.6664C14.8498 73.2177 9.65986 66.8945 6.59498 59.4963C3.5301 52.098 2.72788 43.9571 4.28979 36.1029C5.85169 28.2488 9.70755 21.0341 15.3698 15.3714C21.032 9.70865 28.2463 5.85213 36.1003 4.28952C43.9543 2.72691 52.0953 3.52838 59.4938 6.5926C66.8924 9.65681 73.2161 14.8461 77.6653 21.5043C82.1146 28.1625 84.4895 35.9906 84.4898 43.9985C84.477 54.7328 80.2073 65.0238 72.6173 72.6143C65.0274 80.2048 54.7374 84.4752 44.0032 84.4888Z"
                        fill="#3418D8"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_4563_535">
                        <rect width="88" height="88" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </div>
                <Label className="text-4xl mt-7 mb-3 text-[#3418D8] font-bold">
                  {strings["Stake completed!"]}
                </Label>
              </>
            )}
            <p>{msg}</p>
            <Button
              className="w-full bg-blu text-white mt-7 font-bold"
              onClick={closeModal}
            >
              OK
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

const ModalComponentStake: React.FC<ModalProps> = ({
  sharedStake,
  setSharedStake,
  coin_id,
  coin_abr,
  token,
  lang,
  currency
}) => {
  return (
    <div>
      <Modal
        sharedStake={sharedStake}
        setSharedStake={setSharedStake}
        coin_id={coin_id}
        coin_abr={coin_abr}
        token={token}
        lang={lang}
        currency={currency}
      />
    </div>
  );
};

export default ModalComponentStake;
