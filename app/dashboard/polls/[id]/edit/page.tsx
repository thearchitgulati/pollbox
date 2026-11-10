import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getPoll, getResults } from "@/lib/polls";
import { PollError } from "@/lib/supabase";
import { PollForm } from "@/components/PollForm";

export const dynamic = "force-dynamic";

export default async function EditPoll({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await currentUser())!;
  let poll, votes;
  try {
    poll = await getPoll(id, user.id);
    votes = (await getResults(id, user.id)).total_votes;
  } catch (e) {
    if (e instanceof PollError && (e.code === "not_found" || e.code === "invalid")) notFound();
    throw e;
  }
  if (poll.status === "closed") redirect(`/dashboard/polls/${id}/results`);
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit poll</h1>
      <PollForm initial={{ id: poll.id, title: poll.title, description: poll.description ?? "", options: poll.options.map((o) => o.option_text), status: poll.status, locked: votes > 0, maxChoices: poll.max_choices }} />
    </>
  );
}
