/** Who may see product-wide metrics: account ids listed in ADMIN_USER_IDS. Ids, not emails, because emails aren't verified. */
export const isAdmin = (userId: string) => (process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean).includes(userId);
