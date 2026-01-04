import Image from "next/image";
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input" 

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      root page
      <form>
        <Input name="name" type="text" placeholder="Enter your name" />
        <Input name="email" type="email" placeholder="Enter your email" />
        <Input name="password" type="password" placeholder="Enter your password" />
        <Input name="confirmPassword" type="password" placeholder="Confirm your password" />
        <Button variant={"default"} type="submit">Submit</Button>
      </form>
    </div>
  );
}
