"use client";
import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import {
  Home,
  Package2,
  PanelLeft,
  Settings,
  Users2,
  ArrowRightLeft,
  PiggyBank,
  BarChartBigIcon,
  Wallet2Icon,
  WalletIcon
} from 'lucide-react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import User from './user';
import Providers from './providers';
import { NavItem } from './nav-item';
import { SearchInput } from './search';
import { ChartConfig } from '../../components/ui/chart';

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const [currentSection, setCurrentSection] = useState<string>("dashboard");

  // Ensures state consistency even with rapid clicks
  const handleStateChange = useCallback((value: string) => {
    setCurrentSection(prev => (prev !== value ? value : prev));
  }, []);

  return (
    <Providers>
      <main className="flex min-h-screen w-full flex-col bg-muted/40">
        <DesktopNav currentSection={currentSection} handleStateChange={handleStateChange} />
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <MobileNav handleStateChange={handleStateChange} />
            <DashboardBreadcrumb currentSection={currentSection} />
            <SearchInput />
            <User />
          </header>
          <main className="grid flex-1 items-start gap-2 p-4 sm:px-6 sm:py-0 md:gap-4 bg-muted/40">
            {children}
          </main>
        </div>
      </main>
    </Providers>
  );
}

type DesktopNavProps = {
  currentSection: string;
  handleStateChange: (value: string) => void;
};

function DesktopNav({ currentSection, handleStateChange }: DesktopNavProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
      <nav className="flex flex-col items-center gap-4 px-2 sm:py-5">
        <NavItem href="/dashPanel/home" label="Users">
          <Users2 className="h-5 w-5" onClick={() => handleStateChange("users")} />
        </NavItem>

        <NavItem href="/dashPanel" label="Profiles">
          <PiggyBank className="h-5 w-5" onClick={() => handleStateChange("profiles")} />
        </NavItem>

        <NavItem href="/dashPanel/transactions" label="Transactions">
          <ArrowRightLeft className="h-5 w-5" onClick={() => handleStateChange("transactions")} />
        </NavItem>

        <NavItem href="/dashPanel/stats" label="Statistics">
          <BarChartBigIcon className="h-5 w-5" onClick={() => handleStateChange("statistics")} />
        </NavItem>

        <NavItem href="/dashPanel/wallet" label="Wallet">
          <WalletIcon className="h-5 w-5" onClick={() => handleStateChange("wallet")} />
        </NavItem>

      </nav>
      <nav className="mt-auto flex flex-col items-center gap-4 px-2 sm:py-5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href="#"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
            >
              <Settings className="h-5 w-5" />
              <span className="sr-only">Settings</span>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">Settings</TooltipContent>
        </Tooltip>
      </nav>
    </aside>
  );
}

function MobileNav({ handleStateChange }: { handleStateChange: (value: string) => void; }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="icon" variant="outline" className="sm:hidden">
          <PanelLeft className="h-5 w-5" />
          <span className="sr-only">Toggle Menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="sm:max-w-xs">
        <nav className="grid gap-6 text-lg font-medium">
          <Link
            href="#"
            className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:text-base"
          >
            <Package2 className="h-5 w-5 transition-all group-hover:scale-110" />
            <span className="sr-only">changeX</span>
          </Link>
          <Link
            href="/dashPanel"
            className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => handleStateChange("profiles")}
          >
            <PiggyBank className="h-5 w-5" />
            Dashboard
          </Link>
          <Link
            href="/dashPanel/transactions"
            className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => handleStateChange("transactions")}
          >
            <ArrowRightLeft className="h-5 w-5" />
            Transactions
          </Link>
          <Link
            href="/dashPanel/home"
            className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => handleStateChange("users")}
          >
            <Users2 className="h-5 w-5" />
            Users
          </Link>
          <Link
            href="/dashPanel/stats"
            className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => handleStateChange("statistics")}
          >
            <BarChartBigIcon className="h-5 w-5" />
            Statistics
          </Link>
          <Link
            href="/dashPanel/wallet"
            className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => handleStateChange("wallet")}
          >
            <WalletIcon className="h-5 w-5" />
            Wallet
          </Link>

        </nav>
      </SheetContent>
    </Sheet>
  );
}

type DashboardBreadcrumbProps = {
  currentSection: string;
};

function DashboardBreadcrumb({ currentSection }: DashboardBreadcrumbProps) {
  const [page, setPage] = useState("not hoome");
  const getPageTitle = (e?: any) => {
    if (e === "home") {
      // console.log("DashboardBreadcrumb home"); // trash
      return "Users";
    }
    
    // console.log("Profiles DashboardBreadcrumb"); // trash
    switch (currentSection) {
      case "profiles":
        return "Profiles";
      case "statistics":
        return "Statistics";
      case "Statistics":
        return "Statistics";
      case "wallet":
        return "Wallet";
      case "Wallet":
        return "Wallet";
      case "Profiles":
        return "Profiles";
      case "transactions":
        return "Transactions";
      case "Transactions":
        return "Transactions";
      case "users":
        return "Users";
      case "Users":
        return "Users";
      default:
        return "Wallet";
    }
  };

  return (
    <Breadcrumb className="hidden md:flex">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/dashPanel/home" onClick={() => {
              setPage("home");
              getPageTitle(page);
            }}>Dashboard</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{getPageTitle(page)}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
