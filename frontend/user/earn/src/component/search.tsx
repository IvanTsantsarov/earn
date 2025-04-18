/**
 * v0 by Vercel.
 * @see https://v0.dev/t/qDaoVGfHQHU
 * Documentation: https://v0.dev/docs#integrating-generated-code-into-your-nextjs-app
 */
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default function Component() {
  return (
    <div className="flex items-center w-full md:w-[300px] max-w-md bg-background border rounded-md shadow-sm p-1">
      <Button variant="ghost" size="icon" className="p-2 text-muted-foreground hover:bg-muted/20 rounded-md">
        <SearchIcon className="w-5 h-5" />
        <span className="sr-only">Search</span>
      </Button>
      <Input
        type="search"
        placeholder="Search for transaction"
        className="flex-1 px-4 py-2 text-foreground bg-transparent border-none"
      />
    </div>
  )
}

function SearchIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}