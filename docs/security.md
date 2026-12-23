# Security and limitations

## Protections

- Passwords are hashed with scrypt and a per-user salt.
- Session tokens are stored only as SHA-256 hashes, in HTTP-only cookies.
- API keys are stored as a SHA-256 hash for lookup, plus an AES-256-GCM encrypted copy so the owner can reveal the key in the dashboard. Anyone holding both the database and `POLLBOX_OAUTH_SECRET` can decrypt them.
- Users can only see and change their own polls.
- OAuth requires PKCE, exact redirect URI matching and single-use codes. The consent page can't be framed.
- CSV export neutralises cells that a spreadsheet would run as a formula.

## Personal data

Each vote stores a name, IP address, user agent, browser, operating system and device type, visible to the poll owner. Respondents are not shown a notice. There is no automatic expiry and no delete button: remove data with SQL in Supabase.

## Limitations

- Clearing cookies or switching browser allows another vote.
- Rate limiting is in memory, so it applies per server instance.
- Sign-up is open, with no email verification or password reset.
- OAuth authorization codes stay valid for up to 4 days if unused.
- Access tokens last 1 hour and refresh tokens 30 days. Refresh tokens are not rotated.
- Generating your first ever API key does not disconnect OAuth apps already connected. Regenerate it to do that.
- Polls can't be deleted from the dashboard or through MCP.

## Reporting a vulnerability

Please report it privately through the repository's **Security** tab ("Report a vulnerability") rather than in a public issue.
