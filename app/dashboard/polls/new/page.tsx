import { PollForm } from "@/components/PollForm";

export default function NewPoll() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Create a poll</h1>
      <PollForm />
    </>
  );
}
