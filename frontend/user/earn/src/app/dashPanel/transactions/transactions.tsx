"use client";
import { format, setDate } from "date-fns";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { CalendarIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import PaginationDemo from "@/component/pagination";
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useState, useEffect } from "react";
import {
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  Table,
  TableCell,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Product } from "./transaction";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getTransactionFilter } from "../funcs";
import { formatFloat } from '@/utils/format.js';

export function ProductsTableAll() {

  const INITIAL_TRANSACTIONS_DAYS_AGO = 7
  const INITIAL_TRANSACTIONS_RESULTS_PER_PAGE = 20

  const [products, setProducts] = useState<any>([]);// useState(initialProducts); // Initialize products state
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [resultsCount, setResultsCount] = useState(0);
  const [resultsPerPage, setResultsPerPage] = useState(INITIAL_TRANSACTIONS_RESULTS_PER_PAGE);
  const { authToken, setAuthToken, clearAuthToken } = useAuthStore();
  const [loadingTrans, setLoadingTrans] = useState<boolean>(false);
  const [selectedDateFrom, setSelectedDate] = useState<Date | undefined>(new Date(Date.now() - INITIAL_TRANSACTIONS_DAYS_AGO * 24 * 60 * 60 * 1000));
  const [selectedDateTo, setSelectedDateTo] = useState<Date | undefined>();
  const [isClicked, setIsClicked] = useState(false);
  const [oldestFirst, setOldestFirst] = useState(true)

  const router = useRouter();

  const [position, setPosition] = useState(5);
  const [position1, setPosition1] = useState(0);

  const pos_name1 = ["Start Date", "End Date", "Both"];
  const pos_name = ["STAKE", "UNSTAKE", "REWARD", "PENALTY", "PAYMENT", "ALL"];

  const [filters, setFilters] = useState({
    user_id: "",
    user: "",
    kind: position,
    amount: "",
    time_start: "",
    time_end: "",
    variant: position1
  });
  const [enabledFilters, setEnabledFilters] = useState({
    user_id: false,
    user: false,
    // @ts-ignore
    kind: position !== "ALL",
    amount: false,
    time_start: true,
    time_end: false,
    variant: false
  });

  const handleResultPerPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = parseInt(e.target.value)
    if( isNaN(value ) || !isFinite(value) ) {
      value = 1
    }

    setResultsPerPage(value); 
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    console.log("Filters:", name, "-", value); // trash
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.id;
    let checked: string | boolean | undefined = e.target.dataset.state;

    if (checked == "checked") {
      checked = false;
      // console.log("setting to false"); // trash
    } else {
      // console.log("setting to true"); // trash
      checked = true;
    }

    setEnabledFilters((prev) => ({ ...prev, [name]: checked }));
  };

  // When current page changes
  useEffect(() => {
    if( !loadingTrans )  {
      applyFilters(); 
    }
  }, [currentPage]);

  // When new transactions comes
  useEffect( () => {
    let pagesCount = 0;
    let itemsCount = 0;

    if (Object.keys(products).length) {
      // @ts-ignore
      itemsCount = products[0]["all"];

      // calculate pages count
      const pagesFloat = itemsCount / resultsPerPage;
      pagesCount = Math.floor(pagesFloat);
      if (pagesFloat - pagesCount > 0.0) pagesCount++;
    }

    setTotalPages(pagesCount);
    setResultsCount(itemsCount);

    console.log("Results count:", itemsCount, "TotalPages:", pagesCount); // trash
  }, [products]);


  // This is called when button Apply Filters on Admin transactions is pressed
  const applyFilters = async () => {
    // Extract only enabled filters

    console.log("applyFilters: Transaction positions: ", position);
    // Handle the kind filter separately
    if (position !== 5) {
      enabledFilters.kind = true;
    } else {
      enabledFilters.kind = false;
    }

    const activeFilters = Object.keys(enabledFilters).reduce((acc, key) => {
      if (enabledFilters[key as keyof typeof enabledFilters]) {
        acc[key] = filters[key as keyof typeof filters];
      }
      console.log("ACC:", acc);
      return acc;
    }, {} as any);

    // Handle the date range filters
    if (enabledFilters.time_start && selectedDateFrom) {
      activeFilters.time_start = format(selectedDateFrom, "dd.MM.yy"); // Convert date to "dd.MM.yy" format
    } else {
      const currentDate = format(new Date(), "dd.MM.yy"); // Format current date
      activeFilters.time_start = currentDate;
    }

    if (enabledFilters.time_end && selectedDateTo) {
      activeFilters.time_end = format(selectedDateTo, "dd.MM.yy");
    }

    if (position !== 5) {
      activeFilters.kind = position;
    }

    // calculate offset
    //console.log("Current Page:", currentPage); // trash
    //console.log("activeFilters: ", activeFilters); // trash

    try {
      // const token = localStorage.getItem("authToken");// trash old way
      if( !authToken) {
        setLoadingTrans(false);
        console.error("Error fetching admin transactions, token not available!");
        router.push("/dashLogin");
      }
      const token = authToken as string

      setLoadingTrans(true);

      // for sure
      let rpp = resultsPerPage
      if (rpp  < 10 ) {
        rpp = 10
      }else 
      if ( rpp > 1000 ) {
        rpp = 1000
      }

      // Assuming getTransactionFilter returns a promise
      console.log("* getTransactionFilter"); // trash
      let filteredProducts = await getTransactionFilter(token, activeFilters, oldestFirst, (currentPage-1) * rpp, rpp );
      // Assuming the function sets the filtered products to a state (not shown in the code)
      console.log("Filtered Products Active filters: ", activeFilters); // trash
      console.log("Filtered Products: ", filteredProducts); // trash
      setProducts(filteredProducts);
    } catch (error) {
      setLoadingTrans(false);
      console.error("Error fetching admin transactions:", error);
      router.push("/dashLogin");
    }

    setLoadingTrans(false);
  };

  const kinds = [
    "/icon_stake.svg",
    "/icon_stake.svg",
    "/icon_unstake.svg",
    "/icon_reward.svg",
    "/icon_penalty.svg",
    "/icon_all.svg",
    "/icon_payment.svg",
  ];

  const kinds1 = {
    ALL: "/icon_all.svg",
    STAKE: "/icon_stake.svg",
    UNSTAKE: "/icon_unstake.svg",
    REWARD: "/icon_reward.svg",
    PENALTY: "/icon_penalty.svg",
    PAYMENT: "/icon_payment.svg",
  };

  const [maxId, setMaxId] = useState<number | null>(0);

  useEffect(() => {
    if (products && products.length > 0) {
      const maxIdValue = Math.max(
        ...products.map((product: any) => product.id)
      );
      setMaxId(maxIdValue);
    } else {
      setMaxId(0); // or a fallback value if needed
    }
  }, [products]);

  console.log("Max id is: ", maxId);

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
    if( currentPage != 1) {
      setCurrentPage(1);
    }else{
      applyFilters()
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Latest Transactions: </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-col md:flex-row flex-wrap justify-center gap-4 mb-4">
          <div className="flex items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <img
                    alt="Kind image"
                    className="aspect-square rounded-md object-cover size-6"
                    // @ts-ignore
                    src={kinds1[pos_name[position]]}
                  />{" "}
                  {pos_name[position]}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Choose Kind</DropdownMenuLabel>

                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  // @ts-ignore
                  value={position}
                  onValueChange={(value) => {
                    console.log("paymasd: ", value);
                    // @ts-ignore
                    setPosition(value);
                  }}
                >
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={0}
                    className="gap-2"
                  >
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[1]}
                    />{" "}
                    STAKE
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={1}
                    className="gap-2"
                  >
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[2]}
                    />{" "}
                    UNSTAKE
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={2}
                    className="gap-2"
                  >
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[3]}
                    />{" "}
                    REWARD
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={3}
                    className="gap-2"
                  >
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[4]}
                    />{" "}
                    PENALTY
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={4}
                    className="gap-2"
                  >
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[6]}
                    />{" "}
                    PAYMENT
                  </DropdownMenuRadioItem>

                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={5}
                    className="gap-2"
                  >
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[5]}
                    />{" "}
                    ALL
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex items-center">
            <Checkbox
              id="user_id"
              name="user_id"
              checked={enabledFilters.user_id}
              // @ts-ignore
              onClick={handleCheckboxChange}
              className="mr-2"
            />
            <Input
              placeholder="User ID"
              name="user_id"
              value={filters.user_id}
              onChange={handleFilterChange}
              disabled={!enabledFilters.user_id}
              className="max-w-[200px]"
            />
          </div>

          <div className="flex items-center">
            <Checkbox
              id="time_start"
              name="time_start"
              checked={enabledFilters.time_start}
              // @ts-ignore
              onClick={handleCheckboxChange}
              className="mr-2"
            />

            <div className="flex flex-col sm:flex-row items-baseline">
              <label className="text-md font-medium mr-2">From: </label>
              <div>
                <Popover>
                  <PopoverTrigger
                    asChild
                    className="aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                    disabled={!enabledFilters.time_start}
                    aria-disabled={!enabledFilters.time_start}
                  >
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-[240px] pl-3 text-left font-normal",
                        !selectedDateFrom && "text-muted-foreground"
                      )}
                    >
                      {selectedDateFrom ? (
                        format(selectedDateFrom, "PPP")
                      ) : (
                        // format(initialDate, "PPP")
                        <span>Pick a date</span>
                      )}
                      <CalendarIcon className="h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDateFrom}
                      onSelect={setSelectedDate}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>

          <div className="flex items-center">
            <Checkbox
              id="time_end"
              name="time_end"
              checked={enabledFilters.time_end}
              // @ts-ignore
              onClick={handleCheckboxChange}
              className="ml-2 mr-2"
            />
            <div className="flex flex-col sm:flex-row items-baseline">
              <label className="text-md font-medium mr-2">To: </label>
              <Popover>
                <PopoverTrigger
                  asChild
                  className="aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                  disabled={!enabledFilters.time_end}
                  aria-disabled={!enabledFilters.time_end}
                >
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-[240px] pl-3 text-left font-normal",
                      !selectedDateTo && "text-muted-foreground"
                    )}
                  >
                    {selectedDateTo ? (
                      format(selectedDateTo, "PPP")
                    ) : (
                      <span>Pick a date</span>
                    )}
                    <CalendarIcon className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDateTo}
                    onSelect={setSelectedDateTo}
                    disabled={(date) =>
                      date > new Date() || date < new Date("1900-01-01")
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="flex items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  {pos_name1[position1]}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Choose Date Variant</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  // @ts-ignore
                  value={position1}
                  onValueChange={(value) => {
                    // @ts-ignore
                    setPosition1(value);
                    // @ts-ignore
                    setFilters((prevFilters) => ({
                      ...prevFilters,
                      variant: value,
                    }));
                  }}
                >
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={0}
                    className="gap-2"
                  >
                    Start Date
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={1}
                    className="gap-2"
                  >
                    End Date
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    // @ts-ignore
                    value={2}
                    className="gap-2"
                  >
                    Both
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Input
            placeholder="Results count per page"
            type="number"
            value={resultsPerPage}
            onChange={handleResultPerPage}
            className="max-w-[200px]"
          ></Input>
          <div className="flex items-center">
            <Checkbox
                id="oldest_first"
                name="oldest_first"
                checked={oldestFirst}
                className="ml-2 mr-2"
            />
            <label className="text-md font-medium mr-2">Oldest first</label>
          </div>

          <div className="flex items-center">
            <Button
              onClick={() => {
                handleClick();
              }}
              className={cn(
                "transition-colors duration-200 gap-1",
                isClicked ? "bg-green-500 hover:bg-green-600" : ""
              )}
            >
              Apply Filters
            </Button>
          </div>
        </div>

        <div className="flex"> 
          <PaginationDemo
            of={"of"}
            pages={"pages"}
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

  {/* Table */}
  <div className="flex justify-center overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="hidden md:table-row">
                <TableHead className="w-[100px]">
                  <span className="sr-only">user_id</span>
                </TableHead>
                <TableHead>Stake ID</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead className="hidden md:table-cell">Amount</TableHead>
                <TableHead className="hidden md:table-cell">Start Date</TableHead>
                <TableHead className="hidden md:table-cell">End Date</TableHead>
                <TableHead className="hidden md:table-cell">User</TableHead>
                <TableHead className="hidden md:table-cell">Ext ID</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product: any) => (
                <TableRow
                  key={product.id}
                  className="sm:hidden flex flex-col items-center justify-center mb-6 p-4 mt-5 rounded-lg border bg-background"
                >
                  <TableCell>
                    <span className="font-bold">User:</span> ({product.user_id}){product.user}
                  </TableCell>
                  <TableCell>
                    <span className="font-bold">Stake ID:</span>{" "}
                    {product.stake_id}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Kind:</span>{" "}
                    <img
                      alt="Kind image"
                      className="aspect-square rounded-md object-cover size-8"
                      src={kinds[product.kind]}
                    />
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Amount:</span> {formatFloat(product.amount)}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Start Date:</span> {product.dt}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">End Date:</span>{" "}
                    {product.dt_end}
                  </TableCell>
                  <TableCell className="md:hidden">
                    <span className="font-bold">Ext ID:</span>{" "}
                    {product.ext_id}
                  </TableCell>
                </TableRow>
              ))}
              {maxId !== null &&
                products?.map((product: any) => (
                  <Product
                    key={product.id}
                    product={product}
                    newest={product.id === maxId}
                  />
                ))}
            </TableBody>
            <PaginationDemo
              of={"of"}
              pages={"pages"}
              totalPages={totalPages}
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              refreshFunction={null}
            />
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
