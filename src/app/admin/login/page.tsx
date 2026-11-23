import Image from "next/image";
import { loginAction } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center bg-surface p-6">
      <form action={loginAction} className="w-full max-w-sm space-y-4 border hairline bg-raised p-8">
        <Image src="/brand/logo-mark.png" alt="Ahmadiah" width={56} height={56} className="mx-auto" />
        <h1 className="text-center font-display text-2xl">Administration</h1>
        {error && <p role="alert" className="border border-brand bg-brand/10 p-3 text-sm text-brand">{error}</p>}
        <label className="block text-sm font-medium">Email<input name="email" type="email" autoComplete="username" required className="input mt-1" /></label>
        <label className="block text-sm font-medium">Password<input name="password" type="password" autoComplete="current-password" required className="input mt-1" /></label>
        <button className="btn w-full justify-center">Sign in</button>
      </form>
    </main>
  );
}
