# Discord Ticket Bot

A Discord gateway bot for ticket support, moderation tools, and giveaway management.

## Features

- `!ticket` or `/ticket` sends a ticket creation panel with buttons.
- Creates a private ticket channel for the requesting user.
- Ticket channels include a `Close Ticket` button.
- Moderator tools: `+rename`, `!lock`, `!unlock`, `!clear`, `!role`, `!ban`, `!warn`.
- Giveaway support with `!giveaway start [duration] [prize]`.

## Setup

1. Create a Discord application at https://discord.com/developers/applications.
2. Copy the Bot Token and Client ID.
3. Create a `.env` file from `.env.example`.
4. Fill in `DISCORD_TOKEN`, `CLIENT_ID`, and `MODERATOR_ID`.
5. Run `npm install`.
6. Run `node deploy.js` to register the `/ticket` slash command.
7. Run `npm start` to launch the bot.

## Notes

- The current bot uses a hardcoded moderator ID by default, but you can override it using `MODERATOR_ID` in `.env`.
- The ticket close flow is button-based; `!close` is not required.
- The old version expected a Support role and `!close`; this README now matches the live implementation.

## Vercel Deployment

This repository is now Vercel-ready with a health endpoint at `/api/health`.

- Deploy the repository to Vercel.
- Vercel will serve `api/health.js` as a serverless function.
- Use the generated URL to verify the deployment.

> Important: Discord gateway bots require a persistent process for live socket connections. Vercel serverless functions can host the status endpoint, but the Discord bot itself should run on a persistent Node host such as Railway, Render, or a VPS.

## Environment variables

- `DISCORD_TOKEN` — the bot token.
- `CLIENT_ID` — your Discord application client ID.
- `MODERATOR_ID` — the ID of the moderator account allowed in tickets.
