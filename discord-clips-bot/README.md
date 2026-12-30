# NWA Clips Discord Bot

This worker reads the private Discord channel configured as `DISCORD_CHANNEL_ID` and publishes clip links to the website's root `clips.json` file.

## Required environment variables

Set these in the hosting provider's **private environment settings**. Never commit their values to GitHub and never send the Discord bot token in chat.

- `DISCORD_BOT_TOKEN`: token for the NWA Clips application.
- `DISCORD_CHANNEL_ID`: ID of the private `clips` text channel.
- `GITHUB_TOKEN`: fine-grained GitHub token limited to this repository with **Contents: Read and write**.
- `GITHUB_REPO`: `i7amzah/NWA-Respect`.
- `GITHUB_BRANCH`: `main` (optional; defaults to `main`).
- `CLIPS_FEED_PATH`: `clips.json` (optional; defaults to `clips.json`).

## Discord setup

The bot needs:
- View Channel
- Read Message History
- In the Discord Developer Portal, enable **Message Content Intent**.

Members' existing channel permissions stay unchanged. The bot only reads the configured channel; it does not send messages.

## Run locally

```sh
npm install
npm start
```

## Deploy as a background worker

Use a Node.js background worker (not a static website host). Set the service root directory to `discord-clips-bot`, build command to `npm install`, start command to `npm start`, and add the environment variables above in the host's secret/environment settings.

Every clip post must include the poster's chosen name on its own line, followed by or alongside the video attachment/link. Example:\n\n```text\nالاسم: كاسبر\n```\n\nThe bot publishes the clip using only the name typed in the message; it does not publish the Discord username or avatar. Messages without the `الاسم:` line are ignored. On startup the bot checks the latest 100 messages. New clip links and video attachments are then published automatically. Deleted Discord messages are removed from the feed.
