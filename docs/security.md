# Security and limitations

## Protections

- Passwords are hashed with scrypt and a per-user salt.
- Session tokens are stored only as SHA-256 hashes, in HTTP-only cookies.
- API keys are stored as a SHA-256 hash for lookup, plus an AES-256-GCM encrypted copy so the owner can reveal the key in the dashboard. Anyone holding both the database and `POLLBOX_OAUTH_SECRET` can decrypt them.
- Users can only see and change their own polls.
- OAuth requires PKCE, exact redirect URI matching and single-use codes that expire after 10 minutes. The consent page can't be framed.
- CSV export neutralises cells that a spreadsheet would run as a formula.

## Personal data

Each vote stores a name, user agent, browser, operating system and device type, visible to the poll owner. IP addresses are used in memory for rate limiting and are not stored. Votes cast before this change may still have one in the database. The voting form says so before submitting. There is no automatic expiry.

Deleting: respondents can remove their response from the poll page (same browser). Owners can delete a response or a whole poll from the results page, and their account under **Dashboard → Account**.

Usage tracking holds no personal data: where each poll was created, and a count of poll link opens. On Vercel, [Web Analytics](https://vercel.com/docs/analytics/privacy-policy) (cookieless) counts page visits if you switch it on; poll links and ids are removed from the addresses before they are sent.

Product-wide metrics at `/dashboard/metrics` are visible only to accounts listed in `ADMIN_USER_IDS`.

## Limitations

- One vote per browser, not per person: clearing cookies or switching browser allows another vote.
- Rate limiting is in memory, so it applies per server instance.
- Sign-up is open, with no email verification or password reset.
- Access tokens last 1 hour and refresh tokens 30 days. Refresh tokens are not rotated.
- Generating your first ever API key does not disconnect OAuth apps already connected. Regenerate it to do that.
- Polls can be deleted from the dashboard but not through MCP.

## Reporting a vulnerability

Please report it privately through the repository's **Security** tab ("Report a vulnerability") rather than in a public issue.
