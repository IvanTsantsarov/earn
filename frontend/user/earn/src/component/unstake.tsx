import React, { useState, useEffect, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import Box from "./box";
import BoxInfo from "./boxinfo";
import { MdArrowBackIosNew } from "react-icons/md";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { string } from "zod";
import { Loader2 } from "lucide-react";
import { formatFloat, dateUTC2Local } from "@/utils/format.js";

interface ModalProps {
  sharedUnstake: boolean;
  setSharedUnstake: (close: boolean) => void;
  coin_id: number | undefined;
  coin_abr: string | undefined;
  token: string | undefined;
  lang: any;
}

interface AvailableStake {
  fixed: boolean;
  id: number;
  apr: number;
  maturity: number;
  min: number;
}

interface StakeInfo {
  fixed: boolean;
  redemption: number;
  maturity: number;
  penalty: number;
  amount: number;
  date_start: string;
  date_mat: string;
  reward_last:string;
  reward_all: number;
  
}

const ip = process.env.user_panel_url;

const Modal: React.FC<ModalProps> = ({
  sharedUnstake,
  setSharedUnstake,
  coin_id,
  coin_abr,
  token,
  lang,
}) => {
  const closeModal = () => {
    // Inside the iframe
    const message = "HideBackdrop";
    const targetOrigin = process.env.extern_url + ""; // Replace with parent domain
    window.parent.postMessage(message, targetOrigin);
    setSharedUnstake(false);
    document.body.classList.remove("overflow-y-hidden");
  };

  const inputRef = useRef<HTMLInputElement>(null); // Create a ref for the input element
  const [showOptions, setShowOptions] = useState(false);
  const [next, setNext] = useState(false);
  const [showStake, setShowStake] = useState(false);
  const [response, setResponse] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState(false);
  const [flexible, setFlexible] = useState(true);
  const [availableStakes, setAvailableStakes] = useState<AvailableStake[]>([]);
  const [chosenStake, setChosenStake] = useState<AvailableStake | null>(null);
  const [stakeInfo, setStakeInfo] = useState<StakeInfo | null>(null);
  const [balance, setBalance] = useState<number | undefined>(0);
  const [amount, setAmount] = useState('');
  const [over, setOver] = useState(false);
  const [under, setUnder] = useState(false);
  const [isValidAmount, setValidAmount] = useState(false);

  const [loadingUnstake, setloadingUnstake] = useState(false);

  useEffect(() => {
    // Inside the iframe
    const message = "ShowBackdrop";
    const targetOrigin = process.env.extern_url + ""; // Replace with parent domain
    window.parent.postMessage(message, targetOrigin);
    const fetchData = async () => {
      const data = await fetchAvailableStakes();
      setAvailableStakes(data);
    };
    fetchData();
  }, []);

  const fetchAvailableStakes = async (): Promise<AvailableStake[]> => {
    try {
      const res = await fetch(`${ip}/user/stakes?coin_id=${coin_id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          token: `${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        //setBalance(data.balance);
        return data.stakes;
      } else {
        console.error("Response is NOT ok: ", res.statusText);
        return [];
      }
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  const fetchStake = async (id: number): Promise<StakeInfo[]> => {
    try {
      const res = await fetch(`${ip}/user/stake?stake_id=${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          token: `${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setStakeInfo(data);
        setBalance( stakeInfo?.amount);
        return data;
      } else {
        console.error("Response is NOT ok: ", res.statusText);
        return [];
      }
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  const put_unstake = async () => {
    setloadingUnstake(true);
    try {
      const res = await fetch(
        `${ip}/user/unstake?user_id=1&stake_id=${chosenStake?.id}&amount=${amount}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            token: `${token}`,
          },
        }
      );

      if (res.ok) {
        setMsg(`${strings["Successfully unstaked"]} ${amount} ${coin_abr} !`);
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
      setloadingUnstake(false);
    }
  };

  const ProfileList: React.FC<{
    availableStakes: AvailableStake[];
    onClick: (id?: number) => void;
  }> = ({ availableStakes, onClick }) => {
    return (
      <div className="flex flex-col space-y-4">
        {availableStakes.map((profile) => (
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
              <span className="text-gra">APR</span>
            </h1>
          </div>
        ))}
      </div>
    );
  };

  const handleProfileClick = async (id?: number) => {
    console.log("AvailableStake clicked, id:", id);
    if (id !== undefined) {
      const selectedProfile = availableStakes.find((profile) => profile.id === id);
      let data = await fetchStake(id);
      setChosenStake(selectedProfile || null);
      handleStake();
    }
  };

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
      .padStart(2, "0")} / ${currentDate
      .getMonth()
      .toString()
      .padStart(2, "0")} / ${currentDate.getFullYear()}`;

    return formattedDate;
  };

  
  const floatRegex = /^(?:\d{1,16}|\d{0,15}\.\d{1,15}|\d{1,15}\.)$/;
  

  const onMinMaxAmountClick = () => {

    const numAmount = Number(amount)
    // @ts-ignore
    if( numAmount < chosenStake?.min){
      // @ts-ignore
      setAmount( chosenStake?.min )
      setUnder(false);
      setOver(false);
      setValidAmount(true) 
      return;
    }

    //@ts-ignore
    if( numAmount > stakeInfo?.amount){
        // @ts-ignore
        setAmount( stakeInfo?.amount )
        setUnder(false);
        setOver(false);
        setValidAmount(true) 
        return;
      }
  
  }

  
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let value = event.target.value;

    setValidAmount(false)
    // setOver(false);

    // Empty string replace with zero
    if (value === ''){
        value ='0' 
        // console.log("Value is empty"); // trash ijh
        setAmount(value);
    }

    // Value is only a dot
    if( value.length === 1 ) {
      if( value.charAt(0) === '.' ) {
          // console.log("Value only dot"); // trash ijh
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
          // console.log("value invalid:", value); // trash ijh
          setAmount('0');
          return; // Do nothing if the input is not a valid number
        }
  
        setAmount(value);
    }

    // Prevent non-numeric characters from being entered
    if (!floatRegex.test(value)) {
        // console.log("Regex false:" + value); // trash ijh
        return; // Do nothing if the input is not a valid number
    }

    const numValue = Number(value)

    // Not A Number check
    if (isNaN(numValue)) {
        // console.log("NaN:" + value); // trash ijh
        return;
    }

    // @ts-ignore
    const isOver = numValue > stakeInfo?.amount;
    setOver( isOver )

    // @ts-ignore
    const isUnder = numValue < chosenStake?.min;
    setUnder(isUnder);

    setAmount(value);

    setValidAmount(!isUnder && !isOver)
  };

  const getMaturityDate = (days: any): string => {
    const currentDate = new Date();
    currentDate.setDate(currentDate.getDate() + days);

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

  const addDaysToDate = (dateString: string, incrementDays: number): string => {
    // Parse the date string
    const [datePart, timePart] = dateString.split(" ");
    const [day, month, year] = datePart.split(".").map(Number);
    const [hours, minutes, seconds] = timePart.split(":").map(Number);

    // Create a Date object
    const date = new Date(
      `20${year}-${month}-${day}T${hours}:${minutes}:${seconds}`
    );

    // Add the specified number of days
    date.setDate(date.getDate() + incrementDays);

    // Format the new date back into the "DD.MM.YY HH:MM:SS" format
    const newDay = date.getDate().toString().padStart(2, "0");
    const newMonth = (date.getMonth() + 1).toString().padStart(2, "0");
    const newYear = date.getFullYear().toString().slice(-2);
    const newHours = date.getHours().toString().padStart(2, "0");
    const newMinutes = date.getMinutes().toString().padStart(2, "0");
    const newSeconds = date.getSeconds().toString().padStart(2, "0");

    return `${newDay}.${newMonth}.${newYear} ${newHours}:${newMinutes}:${newSeconds}`;
  };

  const getNextDayDate = (): string => {
    const currentDate = new Date();
    currentDate.setDate(currentDate.getDate() + 1);

    let hour = currentDate.getHours();
    let minute = currentDate.getMinutes();

    if (minute > 0) {
      hour += 1;
      minute = 0;
    }

    const formattedDate = `${currentDate
      .getDate()
      .toString()
      .padStart(2, "0")} / ${currentDate
      .getMonth()
      .toString()
      .padStart(2, "0")} / ${currentDate.getFullYear()}`;

    return formattedDate;
  };

  const getPayoutType = (maturity: number | undefined): string => {
    if (maturity == undefined) return "Compounded daily";
    if (maturity >= 30) {
      return "Compounded monthly";
    } else if (maturity >= 7) {
      return "Compounded weekly";
    } else {
      return "Compounded daily";
    }
  };

  const toggleOptions = () => {
    setShowOptions(!showOptions);
  };

  const handleStake = () => {
    setShowStake(true);
  };

  const openNext = () => {
    // @ts-ignore
    setAmount(0);
    setNext(true);
  };

  const closeNext = () => {
    setNext(false);
  };

  const closer = () => {
    setShowStake(false);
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
    setSharedUnstake(!sharedUnstake);
    setShowStake(false);
  };

  const roundToTwoDecimals = (num: number): number => {
    return parseFloat(num.toFixed(2));
  };

  const handlePercentageClick = (percentage: number) => {
    //@ts-ignore
    const calculatedAmount = (stakeInfo?.amount * percentage) / 100;
    setUnder(false);
    setOver(false);
    const inputElement = document.getElementById("inter") as HTMLInputElement;
    if (inputElement) {
      // @ts-ignore
      inputElement.value = calculatedAmount;
      // @ts-ignore
      setAmount(parseFloat(calculatedAmount));
    }
  };
  const calculateNextReward = (days:number = 1): string => {
    if (stakeInfo && chosenStake) {
      const dailyAPR = chosenStake.apr / 100 / 365;
      const dailyReward = stakeInfo.amount * dailyAPR * days;
      return dailyReward.toFixed(6) + ` ${coin_abr}`;
    }
    return `0.000000 ${coin_abr}`;
  };

  const bulgarianStrings = {
    "No stakes found": "Няма намерени стейкове",
    Flexible: "Гъвкав",
    Loading: "Зарежда се",
    Unstake: "Освободи",
    "Successfully unstaked": "Успешно прекратено залагане",
    "Staking Option": "Стейкинг Опция",
    Back: "Назад",
    APR: "ГПР",
    day: "ден",
    days: "дни",
    "days fixed": "дни фиксирани",
    Amount: "Сума",
    "Minimum amount is": "Минималната сума е",
    "Max amount is": "Максималната сума е",
    "Account balance": "Баланс на акаунта",
    Buy: "Купи",
    Deposit: "Депозит",
    "Redemption period": "Период на изплащане",
    Penalty: "Глоба",
    "Accrual start date": "Дата на натрупване",
    "Accrual start date info": "Дата, от която започва начисляването",
    "Total staked balance": "Обща залагана сума",
    "Expected total rewards": "Очаквани общи награди",
    "Maturity date": "Дата на падежа",
    "Last earned reward": "Последно спечелена награда",
    "Total earned rewards": "Общо спечелени награди",
    "Choose Unstake Option": "Изберете опция за освобождаване",
    "Unstaking failed!": "Освобождаването не успя!",
    "Unstaking Completed!": "Освобождаването е завършено!",
    "Proceed to unstake": "Продължи към освобождаване",
    "Maximum amount is": "Максималната сума е",
    "Your balance is": "Вашият баланс е",
    Disclaimer: "Отказ от отговорност",
    when: "Когато щракнете върху бутона Освободи, вие се съгласявате, че ще ви бъде начислена наказателна такса, която ще бъде извадена от сумата, която ще бъде премахната. Ще получите нетната сума във вашия гъвкав портфейл.",
    redemption:
      "Периодът на обратно изкупуване се определя от протокола за залагане. По време на периода на осребряване няма да се натрупват награди. След изтичане на периода на обратно изкупуване, активите ще бъдат кредитирани автоматично във вашия гъвкав портфейл.",
    penalty:
      "Ако заложите с фиксиран срок, все още можете да премахнете част или всичките си заложени активи преди датата на падежа, но ще бъдете таксувани с наказателна такса, която е процент от общата незаложена сума и няма да получите никакви награди върху незаложената сума.",
    "Maturity Desc":
      "Заложеното заедно с всички натрупани награди ще бъде автоматично освободени в баланса на гъвкавия портфейл на датата на падежа.",
  };

  const englishStrings = {
    "No stakes found": "No stakes found",
    day: "day",
    Loading: "Loading",
    "Successfully unstaked": "Successfully unstaked",
    days: "days",
    Flexible: "Flexible",
    Unstake: "Unstake",
    "Staking Option": "Staking Option",
    "days fixed": "days fixed",
    Back: "Back",
    APR: "APR",
    Amount: "Amount",
    "Minimum amount is": "Minimum amount is",
    "Max amount is": "Max amount is",
    "Account balance": "Account balance",
    Buy: "Buy",
    Deposit: "Deposit",
    "Redemption period": "Redemption period",
    Penalty: "Penalty",
    "Accrual start date": "Accrual start date",
    "Accrual start date info": "The moment when the staked amount starts earning rewards.",
    "Total staked balance": "Total staked balance",
    "Expected total rewards": "Expected total rewards",
    "Maturity date": "Maturity date",
    "Last earned reward": "Last earned reward",
    "Total earned rewards": "Total earned rewards",
    "Choose Unstake Option": "Choose Unstake Option",
    "Unstaking failed!": "Unstaking failed!",
    "Unstaking Completed!": "Unstaking Completed!",
    "Proceed to unstake": "Proceed to unstake",
    "Maximum amount is": "Maximum amount is",
    "Your balance is": "Your balance is",
    Disclaimer: "Disclaimer",
    when: "When you click on the Unstake button you agree that you will be charged a Penalty fee, which will be subtracted from the amount to be unstaked. You will receive the net amount in your Flexible wallet.",
    redemption:
      "The redemption period is set by the staking protocol. No rewards will be accrued during the redemption period. After the redemption period is over, the assets will be credited to your Flexible wallet automatically.",
    penalty:
      "If you stake with a fixed term, you can still unstake part or all of your staked assets before the maturity date, however, you will be charged a penalty fee that is a percentage of the total amount being unstaked and you won’t receive any rewards on the unstaked amount.",
    "Maturity Desc":
      "The staked balance along with any accumulated rewards will be automatically released to the flex wallet balance on the due date.",
  };

  const strings = lang === "en" ? englishStrings : bulgarianStrings;
  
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
      console.log("Modal h: ", message);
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

  return (
    <div
      id="modelConfirm"
      className={`fixed z-50 inset-0 bg-black bg-opacity-50 overflow-y-auto max-h-full w-full px-4 ${
        sharedUnstake ? "block" : "hidden"
      }`}
    >
      {showStake && !response && (
        <div
          className="relative top-7 mx-auto shadow-xl rounded-md bg-white max-w-md"
          ref={modalRef}
        >
          <div className="flex justify-between items-baseline p-2">
            <div>
              {!next ? (
                <h1
                  className="flex items-center cursor-pointer bg-transparent text-gray-400 hover:bg-gray-200 hover:text-gray-900 rounded-lg text-base p-1.5"
                  onClick={closer}
                >
                  <MdArrowBackIosNew /> {strings.Back}
                </h1>
              ) : (
                <h1
                  className="flex items-center cursor-pointer bg-transparent text-gray-400 hover:bg-gray-200 hover:text-gray-900 rounded-lg text-base p-1.5"
                  onClick={closeNext}
                >
                  <MdArrowBackIosNew /> {strings.Back}
                </h1>
              )}
            </div>
            <div className="w-full text-center">
              <h1 className="text-2xl mr-3">
                {strings.Unstake} {coin_abr}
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
          <div className="flex px-6 gap-2 justify-center w-full mb-4">
            <div className="w-1/2 bg-blu h-[4px] rounded-full"></div>
            <div
              className={`w-1/2 h-[4px] rounded-full ${
                next ? "bg-blu" : "bg-gray-300"
              }`}
            ></div>
          </div>
          <div className="p-6 pt-0 w-full">
            <form className="w-full max-w-full">
              {next ? (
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
                            {strings["Minimum amount is"]} {chosenStake?.min}
                          </span>
                        )
                      }
                      {
                        // @ts-ignore
                        over && (
                          <span className="text-red-600 inline ml-2 hover:cursor-pointer">
                            {" "}
                            {strings["Max amount is"]} {stakeInfo?.amount}
                          </span>
                        )
                      }
                      </div>
                    </Label>
                    <Input
                      id="inter"
                      type="text"
                      value={amount}
                      placeholder={`Min. amount 0.02 ${coin_abr}`}
                      //@ts-ignore
                      onChange={handleChange}
                    />
                  </div>
                  <Label htmlFor="name" className="relative">
                    {strings["Account balance"]}{" "}
                    <span className="font-light text-sm">
                      {stakeInfo?.amount} {coin_abr}{" "}
                    </span>
                    {showOptions && (
                      <div className="bg-gray-100 p-5 h-[6rem] w-[6rem] text-gray-400 space-y-7 rounded-xl flex flex-col items-start justify-center absolute z-10 inset-0 left-[60%] top-5">
                        <h1>{strings.Buy}</h1>
                        <h1>{strings.Deposit}</h1>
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
                  {stakeInfo?.fixed ? (
                    <BoxInfo
                      data={strings.Penalty}
                      data1={`${stakeInfo?.penalty}%`}
                      data3={strings.penalty}
                    />
                  ) : (
                    <BoxInfo
                      data={strings["Redemption period"]}
                      data1={`${stakeInfo?.redemption} ${
                        stakeInfo?.redemption === 1
                          ? `${strings.day}`
                          : `${strings.days}`
                      }`}
                      data3={strings.redemption}
                    />
                  )}
                </div>
              ) : (
                <div className="grid w-full items-center gap-4">
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="name">{strings["Staking Option"]}</Label>
                    <div
                      className="w-full h-10 bg-gray-200 border-gray-300 border-2 flex items-center rounded-lg p-3 justify-between cursor-pointer"
                      onFocus={handleFocus}
                      onKeyDown={handleKeyDown}
                      ref={inputRef}
                    >
                      {chosenStake?.fixed ? (
                        <>
                          <h1 className="select-none" id="name">
                            {chosenStake.fixed
                              ? `${chosenStake.maturity} ${strings["days fixed"]}`
                              : `${strings.Flexible}`}
                          </h1>
                          <h1>
                            <span className="text-blu">
                              {roundToTwoDecimals(chosenStake.apr)}%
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
                              {roundToTwoDecimals(chosenStake?.apr || 0)}%
                            </span>{" "}
                            <span className="text-gra">{strings.APR}</span>
                          </h1>
                        </>
                      )}
                    </div>
                  </div>
                  {!stakeInfo?.fixed && (
                    <BoxInfo
                      data={strings["Redemption period"]}
                      data1={`${stakeInfo?.redemption} ${
                        stakeInfo?.redemption === 1
                          ? `${strings.day}`
                          : `${strings.days}`
                      }`}
                      data3={strings.redemption}
                    />
                  )}

                  <BoxInfo
                    data={strings["Accrual start date"]}
                    data1={dateUTC2Local(stakeInfo?.date_start)}
                    data3={strings["Accrual start date info"]}
                  />
                  <Box
                    data={strings["Total staked balance"]}
                    data1={stakeInfo?.amount.toString()}
                  />

                  {stakeInfo?.fixed ? (
                    <>
                      <Box
                        data={strings["Expected total rewards"]}
                        data1={calculateNextReward(stakeInfo?.maturity)}
                      />
                      <BoxInfo
                        data={strings["Maturity date"]}
                        data1={dateUTC2Local(stakeInfo?.date_mat)}
                        data3={strings["Maturity Desc"]}
                      />
                      <BoxInfo
                        data={strings.Penalty}
                        data1={`${stakeInfo?.penalty}%`}
                        data3={strings.penalty}
                      />
                    </>
                  ) : (
                    <>
                      <Box
                        data={strings["Last earned reward"]}
                        data1={`${formatFloat(stakeInfo?.reward_last)} ${coin_abr}`}
                      />
                      <Box
                        data={strings["Total earned rewards"]}
                        data1={`${formatFloat(stakeInfo?.reward_all)} ${coin_abr}`}
                      />
                    </>
                  )}

                  {/*!chosenStake?.fixed ? (
                  <Box data={"Redemption period"} data1={`${chosenStake?.redemption} days`} />
                ) : (
                  <>
                    <Box data={"Maturity date"} data1={getMaturityDate(chosenStake.maturity)} />
                    <Box data={"Penalty"} data1={`${roundToTwoDecimals(chosenStake.penalty)}%`} />
                  </>
                )*/}
                </div>
              )}
            </form>
            {!next ? (
              <Button
                className="w-full bg-blu text-white mt-4"
                onClick={openNext}
              >
                {strings["Proceed to unstake"]}
              </Button>
            ) : (
              <>
                {
                  //@ts-ignore
                  amount < chosenStake?.min || amount > stakeInfo?.amount ? (
                    <>
                      {stakeInfo?.fixed && (
                        <p className="text-gra text-xs italic mt-2">
                          <span className="font-bold">
                            {strings.Disclaimer}:{" "}
                          </span>{" "}
                          {strings.when}
                        </p>
                      )}

                      <Button
                        className="w-full bg-blu text-white mt-4"
                        disabled
                      >
                        {strings.Unstake} {amount} {coin_abr}
                      </Button>
                    </>
                  ) : (
                    <>
                      {stakeInfo?.fixed && (
                        <p className="text-gra text-xs italic mt-2">
                          <span className="font-bold">
                            {strings.Disclaimer}:{" "}
                          </span>{" "}
                          {strings.when}
                        </p>
                      )}
                      <Button
                        className="w-full bg-blu text-white mt-4"
                        onClick={put_unstake}
                        disabled={loadingUnstake} // Disable button while loading
                      >
                        {loadingUnstake ? (
                          <div className="flex items-center justify-center">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                            {/* Add a spinner if needed */}
                            {strings.Loading}{" "}
                            {/* Change to "Loading..." or another string */}
                          </div>
                        ) : (
                          <>
                            {strings.Unstake} {amount} {coin_abr}
                          </>
                        )}
                      </Button>
                    </>
                  )
                }
              </>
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
              {strings["Choose Unstake Option"]} {coin_abr}
            </Label>
            <div className="mt-5">
              {availableStakes ? (
                availableStakes.length > 0 ? (
                  <ProfileList
                    availableStakes={availableStakes}
                    onClick={handleProfileClick}
                  />
                ) : (
                  <p>{strings["No stakes found"]}</p>
                )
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
                  {strings["Unstaking failed!"]}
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
                  {strings["Unstaking Completed!"]}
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

const ModalComponentUnstake: React.FC<ModalProps> = ({
  sharedUnstake,
  setSharedUnstake,
  coin_id,
  coin_abr,
  token,
  lang,
}) => {
  return (
    <div>
      <Modal
        sharedUnstake={sharedUnstake}
        setSharedUnstake={setSharedUnstake}
        coin_id={coin_id}
        coin_abr={coin_abr}
        token={token}
        lang={lang}
      />
    </div>
  );
};

export default ModalComponentUnstake;
