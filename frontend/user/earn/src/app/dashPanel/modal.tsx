import React, { useState, useEffect, useRef } from 'react';
import { Circle } from 'lucide-react';
import { coinLogos } from "@/store/common";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Box from '@/component/box';
import { MdArrowBackIosNew } from "react-icons/md";
import { GrClose } from "react-icons/gr";
import { BsPlusCircle } from "react-icons/bs";
import { Checkbox } from "@/components/ui/checkbox";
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
import { string } from 'zod';


interface ModalProps {
    sharedState: boolean;
    setSharedState: (close: boolean) => void;
    token: string | null;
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

interface Logos {
    ETH: string,
    BTC: string,
    LTC: string,
    CHANGE: string,
    BNB: string,
    USDC:string,
    HYDRA:string
  }

const Modal: React.FC<ModalProps> = ({ sharedState, setSharedState, token }) => {
    const closeModal = () => {
        setSharedState(false);
        document.body.classList.remove('overflow-y-hidden');
    };

    const inputRef = useRef<HTMLInputElement>(null);
    const [showOptions, setShowOptions] = useState(false);
    const [showStake, setShowStake] = useState(true);
    const [response, setResponse] = useState(false);
    const [msg, setMsg] = useState("");
    const [error, setError] = useState(false);
    const [flexible, setFlexible] = useState(true);
    const [isChecked1, setIsChecked1] = useState(false);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [preferences, setPreferences] = useState<Profile | null>(null);
    const [balance, setBalance] = useState(0);
    const [amount, setAmount] = useState(0);
    const [amount1, setAmount1] = useState(undefined);
    const [amount2, setAmount2] = useState(0);
    const [amount3, setAmount3] = useState(undefined);
    const [amount4, setAmount4] = useState(0);
    const [fixed, setFixed] = useState(true); // Default value can be 'Fixed' or 'Flexible'
    const [active, setActive] = useState(1);
    const [positionCoin, setPositionCoin] = useState("CHANGE");
    const [positionstaus, setPositionStaus] = useState("Daily");

    const [over, setOver] = useState(false);
    const [under, setUnder] = useState(false);

    const handlerer = () => {
        console.log(fixed);
    }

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

        const formattedDate = `${currentDate.getDate().toString().padStart(2, '0')} / ${currentDate.getMonth().toString().padStart(2, '0')} / ${currentDate.getFullYear()} ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`;

        return formattedDate;
    }

    const isValidNumber = (input: any) => {
        // Regular expression to validate a number with up to 9 decimal places
        return /^-?\d*\.?\d{0,16}$/.test(input);
      };

      const isValidNumber1 = (input: any) => {
         // Regular expression to validate an integer (including negative numbers)
         return /^-?\d*\d{0,16}$/.test(input);
      };

      const handleChange = (event: any) => {
        const value = event.target.value;
        //console.log("fired: ", value);
        
        if (isNaN(value)) {
            setAmount(0);
        }

        if (isValidNumber(value)) {
          setAmount(value);
        }
      };

      const handleChange1 = (event: any) => {
        const value = event.target.value;
        //console.log("fired: ", value);
        
        if (isNaN(value)) {
          //@ts-ignore
            setAmount1(0);
        }

        if (isValidNumber1(value)) {
          setAmount1(value);
        }
      };

      const handleChange2 = (event: any) => {
        const value = event.target.value;
        //console.log("fired: ", value);
        
        if (isNaN(value)) {
            setAmount2(0);
        }

        if (isValidNumber1(value)) {
          setAmount2(value);
        }
      };

      const handleChange3 = (event: any) => {
        const value = event.target.value;
        //console.log("fired: ", value);
        
        if (isNaN(value)) {
          //@ts-ignore
            setAmount3(0);
        }

        if (isValidNumber(value)) {
          setAmount3(value);
        }
      };

      const handleChange4 = (event: any) => {
        const value = event.target.value;
        //console.log("fired: ", value);
        
        if (isNaN(value)) {
            setAmount4(0);
        }

        if (isValidNumber(value)) {
          setAmount4(value);
        }
      };

    // Handler for changing the dropdown value
    const handleChange5 = (e: any) => {
            setFixed(true);
            // console.log("set to true",fixed);
    };

    const handleChange7 = (e: any) => {
        setActive(1);
};

const handleChange8 = (e: any) => {
    setActive(0);
};

    const handleChange6 = (e: any) => {
        setFixed(false);
        // console.log("set to false",fixed);
};

    const getMaturityDate = (days: number): string => {
        const currentDate = new Date();
        currentDate.setDate(currentDate.getDate() + days);

        let hour = currentDate.getHours();
        let minute = currentDate.getMinutes();

        if (minute > 0) {
            hour += 1;
            minute = 0;
        }

        const formattedDate = `${currentDate.getDate().toString().padStart(2, '0')} / ${currentDate.getMonth().toString().padStart(2, '0')} / ${currentDate.getFullYear()} ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`;

        return formattedDate;
    }

    const getNextDayDate = (): string => {
        const currentDate = new Date();
        currentDate.setDate(currentDate.getDate() + 1);

        let hour = currentDate.getHours();
        let minute = currentDate.getMinutes();

        if (minute > 0) {
            hour += 1;
            minute = 0;
        }

        const formattedDate = `${currentDate.getDate().toString().padStart(2, '0')} / ${currentDate.getMonth().toString().padStart(2, '0')} / ${currentDate.getFullYear()} ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`;

        return formattedDate;
    }

    const getPayoutType = (maturity: number | undefined): string => {
        if (maturity == undefined) return 'Compounded daily';
        if (maturity >= 30) {
            return 'Compounded monthly';
        } else if (maturity >= 7) {
            return 'Compounded weekly';
        } else {
            return 'Compounded daily';
        }
    };

    const handleCheckboxChange1 = () => {
        setIsChecked1(!isChecked1);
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
        setSharedState(!sharedState);
        setShowStake(false);
    }

    const ip = process.env.admin_panel_url;
    
    const compounds: { [key: string]: number } = {
      "Daily": 0,
      "Weekly": 1,
      "Bi-Monthly": 2,
      "Monthly": 3
    }

    const put_stake = async () => {
        try {
            const res = await fetch(`${ip}/admin/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'TOKEN': `${token}`
                },
                body: JSON.stringify({
                    abbr: positionCoin,
                    fixed: fixed,
                    apr: parseFloat(`${amount4}`),
                    min: parseFloat(`${amount}`),
                    redemption: parseInt(`${amount2}`, 10),
                    maturity: parseInt(`${amount1}`, 10),
                    penalty: parseFloat(`${amount3}`),
                    valid: active,
                    compound: compounds[positionstaus],
                })
            });

            if (res.ok) {
                setMsg(`Successfully Created Staking Profile!`);
                setError(false);
                setResponse(true);
            } else {
                const data = await res.text();
                setError(true);
                setMsg(`Error! Response: ${data}`);
                setResponse(true);
            }
        } catch (error) {
            console.error(error);
            return [];
        }
    };

    const roundToTwoDecimals = (num: number): number => {
        return parseFloat(num.toFixed(2));
    };


    return (
        <div
            id="modelConfirm"
            className={`fixed z-50 inset-0 bg-gray-900 bg-opacity-60 overflow-y-auto h-full w-full px-4 ${sharedState ? 'block' : 'hidden'}`}
        >
            {showStake && !response && (
        <div className="relative top-7 mx-auto shadow-xl rounded-md bg-white max-w-md">
        <div className="flex justify-between items-baseline p-2">
        <div>
        </div>
        <div>
            <h1 className='text-2xl ml-4'>Create New Profile</h1>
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
              <div className="grid w-full items-center gap-4">

              <div className='space-y-2'>

              <Label htmlFor="name">Coin</Label>
                <br/>

              <DropdownMenu>
      <DropdownMenuTrigger asChild>

        <Button variant="outline" className='gap-2'><img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          //@ts-ignore
          src={`${coinLogos[positionCoin]}`}
        /> {positionCoin}</Button>


      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>Choose The Coin</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={positionCoin} onValueChange={setPositionCoin}>
          <DropdownMenuRadioItem value="CHANGE" className='gap-2'> <img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          src={`${coinLogos["CHANGE"]}`}
        /> CHANGE</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="HYDRA" className='gap-2'><img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          src={`${coinLogos["HYDRA"]}`}
        /> HYDRA</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="ETH" className='gap-2'><img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          src={`${coinLogos["ETH"]}`}
        /> ETH</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="USDC" className='gap-2'><img
          alt="Product image"
          className="aspect-square rounded-md object-cover size-8"
          src={`${coinLogos["USDC"]}`}
        /> USDC</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>


              </div>

              <div className='space-y-2'>
              <Label htmlFor="name">Type</Label>
              <div className="flex space-x-2">
                <Button
                    onClick={handleChange5}
                    className={`px-6 py-2 min-w-[90px] sm:min-w-[120px] hover:bg-accent rounded-lg p-2 text-black ${fixed === true ? 'bg-blu text-white hover:bg-blu' : 'bg-white border'}`}
                >
                    Fixed
                </Button>
                <Button
                    onClick={handleChange6}
                    className={`px-6 py-2 min-w-[90px] hidden sm:min-w-[120px] hover:bg-accent text-black rounded-lg p-2 ${fixed === false ? 'bg-blu text-white hover:bg-blu' : 'bg-white border'}`}
                >
                    Flexible
                </Button>
            </div>
              </div>

              <div className='space-y-2'>
              <Label htmlFor="name">Active/Inactive</Label>
              <div className="flex space-x-2">
                <Button
                    onClick={handleChange7}
                    className={`px-6 py-2 min-w-[90px] sm:min-w-[120px] hover:bg-accent rounded-lg p-2 text-black ${active === 1 ? 'bg-blu text-white hover:bg-blu' : 'bg-white border'}`}
                >
                    Active
                </Button>
                <Button
                    onClick={handleChange8}
                    className={`px-6 py-2 min-w-[90px] sm:min-w-[120px] hover:bg-accent text-black rounded-lg p-2 ${active === 0 ? 'bg-blu text-white hover:bg-blu' : 'bg-white border'}`}
                >
                    Inactive
                </Button>
            </div>
              </div>

              <div className='space-y-2'>
              <Label htmlFor="name">APR</Label>
                <Input
                id="inter"
                type="text" 
                value={amount4}
      placeholder={`Enter The APR`}
      //@ts-ignore
      onChange={handleChange4}
    />
              </div>

              <div className='space-y-2'>
              <Label htmlFor="name">Min. Amount</Label>
                <Input
                id="inter"
                type="text" 
                value={amount}
      placeholder={`Enter min. amount`}
      //@ts-ignore
      onChange={handleChange}
    />
              </div>

              <div className='space-y-2'>
              <Label htmlFor="name">Redemption</Label>
                <Input
                id="inter"
                type="text" 
                value={amount2}
      placeholder={`Enter The Redemption Period`}
      //@ts-ignore
      onChange={handleChange2}
    />
              </div>

              {(fixed) && (
                <div className='space-y-2'>
                <Label htmlFor="name">Maturity</Label>
                  <Input
                  id="inter"
                  type="text" 
                  value={amount1}
        placeholder={`Enter The Maturity Period`}
        //@ts-ignore
        onChange={handleChange1}
      />
                </div>
              )}

              {(fixed) && (
                <div className='space-y-2'>
                <Label htmlFor="name">Penalty</Label>
                  <Input
                  id="inter"
                  type="text" 
                  value={amount3}
        placeholder={`Enter The Penalty`}
        //@ts-ignore
        onChange={handleChange3}
      />
                </div>
              )}

              </div>
            </form>
              {!under && !over ? (
                <Button className="w-full bg-blu text-white mt-4" onClick={put_stake}>Create Staking Profile</Button>
              ) : (
                <Button className="w-full bg-blu text-white mt-4" disabled>Create Staking Profile</Button>
              )
              }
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
    </div>
      )}

{response && (
        <div className="relative top-40 mx-auto shadow-xl rounded-md bg-white max-w-md">


        <div className="p-6 pt-0 text-center flex justify-center flex-col items-center">
            
            {error ? (
                <>
                <div className='mt-7'>
            <svg width="88" height="88" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clipPath="url(#clip0_4563_528)">
<path d="M43.998 7.49314e-08C38.2199 -1.117e-08 32.4983 1.13809 27.16 3.3493C21.8217 5.56051 16.9711 8.80152 12.8853 12.8873C8.79957 16.9731 5.55856 21.8236 3.34735 27.1619C1.13614 32.5003 -0.00195312 38.2218 -0.00195312 44C-0.00195312 49.7782 1.13614 55.4997 3.34735 60.8381C5.55856 66.1764 8.79957 71.0269 12.8853 75.1127C16.9711 79.1985 21.8217 82.4395 27.16 84.6507C32.4983 86.8619 38.2199 88 43.998 88C55.6676 87.9993 66.8589 83.363 75.11 75.1109C83.3611 66.8588 87.9962 55.667 87.9955 43.9974C87.9948 32.3279 83.3584 21.1366 75.1064 12.8855C66.8543 4.63437 55.6624 -0.000680474 43.9929 7.49314e-08H43.998ZM44.0032 84.4888C35.9952 84.4892 28.167 82.115 21.5084 77.6664C14.8498 73.2177 9.65986 66.8945 6.59498 59.4963C3.5301 52.098 2.72788 43.9571 4.28979 36.1029C5.85169 28.2488 9.70755 21.0341 15.3698 15.3714C21.032 9.70865 28.2463 5.85213 36.1003 4.28952C43.9543 2.72691 52.0953 3.52838 59.4938 6.5926C66.8924 9.65681 73.2161 14.8461 77.6653 21.5043C82.1146 28.1625 84.4895 35.9906 84.4898 43.9985C84.477 54.7328 80.2073 65.0238 72.6173 72.6143C65.0274 80.2048 54.7374 84.4752 44.0032 84.4888Z" fill="#DC2E3A"/>
<path d="M45.8783 44.0001L60.611 29.2673C61.1297 28.7486 61.1297 27.9077 60.611 27.389C60.0923 26.8704 59.2513 26.8703 58.7327 27.389L44 42.1218L29.2673 27.389C28.7486 26.8703 27.9077 26.8703 27.389 27.389C26.8704 27.9077 26.8703 28.7487 27.389 29.2673L42.1217 44L27.389 58.7328C26.8703 59.2514 26.8703 60.0924 27.389 60.6111C27.6483 60.8704 27.9883 61 28.3282 61C28.6681 61 29.008 60.8704 29.2674 60.6111L44 45.8784L58.7326 60.6111C58.9919 60.8704 59.3319 61 59.6718 61C60.0117 61 60.3516 60.8704 60.611 60.6111C61.1297 60.0924 61.1297 59.2514 60.611 58.7328L45.8783 44.0001Z" fill="#DC2E3A"/>
</g>
<defs>
<clipPath id="clip0_4563_528">
<rect width="88" height="88" fill="white"/>
</clipPath>
</defs>
</svg>
            </div>
            <Label className="text-4xl mt-7 mb-3 text-[#DC2E3A] font-bold">Stake Profile Failed!</Label>
                </>
            ) : (
                <>
                <div className='mt-7'>
                <svg width="88" height="88" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clipPath="url(#clip0_4563_535)">
<path d="M62.6372 28.6323L35.6212 55.6461L25.3714 45.3911C25.2084 45.2281 25.015 45.0988 24.8021 45.0106C24.5892 44.9224 24.3609 44.877 24.1305 44.8769C23.9 44.8769 23.6718 44.9222 23.4588 45.0104C23.2459 45.0986 23.0524 45.2278 22.8894 45.3908C22.7264 45.5537 22.5971 45.7472 22.5089 45.9601C22.4207 46.173 22.3752 46.4012 22.3752 46.6317C22.3752 46.8621 22.4205 47.0904 22.5087 47.3033C22.5969 47.5163 22.7261 47.7097 22.889 47.8727L35.6212 60.6107L65.118 31.1146C65.447 30.7856 65.6318 30.3394 65.6318 29.8742C65.6318 29.4089 65.447 28.9627 65.118 28.6337C64.7891 28.3048 64.3429 28.1199 63.8776 28.1199C63.4124 28.1199 62.9662 28.3048 62.6372 28.6337V28.6323ZM43.998 7.49314e-08C38.2199 -1.117e-08 32.4983 1.13809 27.16 3.3493C21.8217 5.56051 16.9711 8.80152 12.8853 12.8873C8.79957 16.9731 5.55856 21.8236 3.34735 27.1619C1.13614 32.5003 -0.00195312 38.2218 -0.00195312 44C-0.00195312 49.7782 1.13614 55.4997 3.34735 60.8381C5.55856 66.1764 8.79957 71.0269 12.8853 75.1127C16.9711 79.1985 21.8217 82.4395 27.16 84.6507C32.4983 86.8619 38.2199 88 43.998 88C55.6676 87.9993 66.8589 83.363 75.11 75.1109C83.3611 66.8588 87.9962 55.667 87.9955 43.9974C87.9948 32.3279 83.3584 21.1366 75.1064 12.8855C66.8543 4.63437 55.6624 -0.000680474 43.9929 7.49314e-08H43.998ZM44.0032 84.4888C35.9952 84.4892 28.167 82.115 21.5084 77.6664C14.8498 73.2177 9.65986 66.8945 6.59498 59.4963C3.5301 52.098 2.72788 43.9571 4.28979 36.1029C5.85169 28.2488 9.70755 21.0341 15.3698 15.3714C21.032 9.70865 28.2463 5.85213 36.1003 4.28952C43.9543 2.72691 52.0953 3.52838 59.4938 6.5926C66.8924 9.65681 73.2161 14.8461 77.6653 21.5043C82.1146 28.1625 84.4895 35.9906 84.4898 43.9985C84.477 54.7328 80.2073 65.0238 72.6173 72.6143C65.0274 80.2048 54.7374 84.4752 44.0032 84.4888Z" fill="#3418D8"/>
</g>
<defs>
<clipPath id="clip0_4563_535">
<rect width="88" height="88" fill="white"/>
</clipPath>
</defs>
</svg>
            </div>
            <Label className="text-4xl mt-7 mb-3 text-[#3418D8] font-bold">Created A Stake Profile!</Label>
                </>
            )}
            <p>{msg}</p>
            <Button className="w-full bg-blu text-white mt-7 font-bold" onClick={closeModal}>OK</Button>
        </div>
    </div>
      )}
        </div>
    );
};

const ModalComponent: React.FC<ModalProps> = ({ sharedState, setSharedState, token }) => {
    return (
        <div>
            <Modal sharedState={sharedState} setSharedState={setSharedState} token={token}/>
        </div>
    );
};

export default ModalComponent;
