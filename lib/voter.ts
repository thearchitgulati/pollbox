import { createHash, randomBytes } from "node:crypto";

export const VOTER_COOKIE = "pollbox_voter";

export const newVoterToken = () => randomBytes(32).toString("hex");

/** Only this hash is stored in the database. Salted with the poll so tokens can't be correlated across polls. */
export const hashVoterToken = (token: string, pollSlug: string) =>
  createHash("sha256").update(`${pollSlug}:${token}`).digest("hex");
