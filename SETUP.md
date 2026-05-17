# 🚀 Environment Setup Guide

This guide will help you set up your Discord Giveaway Bot with environment variables for better security and configuration management.

## 📋 Prerequisites

1. **Node.js v18+** installed
2. **MongoDB** database (local or cloud)
3. **Discord Bot** create at [Discord Developer Portal](https://discord.com/developers/applications)

## 🔧 Environment Configuration

### Step 1: Copy Environment File
```bash
cp .env.example .env
```

### Step 2: Configure Required Variables

Edit the `.env` file and replace the placeholder values:

#### 🤖 Discord Configuration (REQUIRED)
```env
# Get these from https://discord.com/developers/applications
DISCORD_TOKEN=your_actual_bot_token_here
DISCORD_CLIENT_ID=your_actual_client_id_here
```

#### 🗄️ Database Configuration (REQUIRED)
```env
# Local MongoDB
MONGODB_URI=mongodb://localhost:27017/

# OR MongoDB Atlas (cloud)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
```

#### 🛠️ Development Configuration
```env
# Your Discord server ID (for testing)
GUILD_ID=your_server_id_here

# Set to 'production' when deploying
NODE_ENV=development

# Set to 'true' for global commands (not recommended for testing)
GLOBAL_COMMANDS=false
```

### Step 3: Optional Customization

You can customize these settings in your `.env` file:

```env
# Giveaway Management
GIVEAWAY_MANAGER_ROLE_ID=role_id_for_giveaway_managers
EVERYONE_MENTION=false
PRIVATE_MESSAGES=true
```

## 🔍 How to Get Discord Information

### Bot Token & Client ID
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application
3. Go to **Bot** section for the token
4. Go to **General Information** for the Client ID

### Guild ID (Server ID)
1. Enable Developer Mode in Discord (User Settings > Advanced > Developer Mode)
2. Right-click your server name
3. Click "Copy Server ID"

### Role ID
1. Right-click the role in your server
2. Click "Copy Role ID"

## 🛡️ Security Notes

- **Keep your bot token secret** - treat it like a password
- **Use different tokens** for development and production

## 🚀 Running the Bot

After configuring your `.env` file:

```bash
# Install dependencies
npm install

# Start the bot
npm start
```

## ❗ Troubleshooting

### "Invalid Token" Error
- Double-check your `DISCORD_TOKEN` in `.env`
- Make sure there are no extra spaces or quotes

### Database Connection Issues
- Verify your `MONGODB_URI` is correct
- For local MongoDB, ensure it's running
- For MongoDB Atlas, check network access and credentials

### Commands Not Appearing
- Check `GUILD_ID` is correct (if using guild commands)
- Verify bot has proper permissions in your server
- Try setting `GLOBAL_COMMANDS=true` (takes up to 1 hour)

### Permission Errors
- Ensure bot has "Send Messages", "Embed Links", "Use Slash Commands"
- Check if `GIVEAWAY_MANAGER_ROLE_ID` exists in your server

## 📞 Support

If you encounter issues:
1. Check this guide first
2. Verify all environment variables are set correctly
3. Check the console for error messages
4. Open an issue on GitHub with error details