import { currentUser } from "@/lib/auth";
import { DeleteAccount } from "@/components/DeleteAccount";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = (await currentUser())!;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
      <p className="mt-1 break-all text-sm text-muted">{user.email}</p>
      <p className="mt-1 break-all text-xs text-muted">Account ID: <code>{user.id}</code></p>
      <div className="card mt-6 p-6">
        <h2 className="font-semibold">Delete your account</h2>
        <p className="mt-1 text-sm text-muted">Removes your account, your polls, every response to them and your AI connections. There is no way to get them back.</p>
        <DeleteAccount />
      </div>
    </>
  );
}
