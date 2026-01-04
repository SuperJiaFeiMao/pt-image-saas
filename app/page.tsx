import Link from "next/link";
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input" 

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 font-sans dark:bg-black gap-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Welcome to PT Image Sass</h1>
        <p className="text-muted-foreground mb-6">消息系统演示项目</p>
        <Link href="/messages">
          <Button variant="default" size="lg">
            进入消息页面
          </Button>
        </Link>
      </div>
      <form className="flex flex-col gap-4 w-full max-w-md">
        <Input name="name" type="text" placeholder="Enter your name" />
        <Input name="email" type="email" placeholder="Enter your email" />
        <Input name="password" type="password" placeholder="Enter your password" />
        <Input name="confirmPassword" type="password" placeholder="Confirm your password" />
        <Button variant={"default"} type="submit">Submit</Button>
      </form>
    </div>
  );
}
