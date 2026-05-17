// Load environment variables
require('dotenv').config();

module.exports = {
    app: {
        // Discord Bot Token from https://discord.com/developers/
        token: process.env.DISCORD_TOKEN || 'XXX',
        clientId: process.env.DISCORD_CLIENT_ID || 'XXX',
        playing: process.env.BOT_STATUS || 'Giveaways 🎉',
        // Database URL from https://mongodb.com/
        mongodb: process.env.MONGODB_URI || 'XXX',
        // If you only want to have slash commands for one guild, leave false.
        globalCommands: process.env.GLOBAL_COMMANDS === 'true' || false,
        // If you chose false above, put the guild id where you want to have slash commands.
        slashGuild: process.env.GUILD_ID || 'XXX',
        // Environment (development, production)
        environment: process.env.NODE_ENV || 'development'
    },

    giveawayManager: {
        // If you set false, the bot will not send dms to members who join the giveaway
        privateMessageInformation: process.env.PRIVATE_MESSAGES === 'true' || true,
        // Role ID which will be able to create giveaways (optional - uses Manage Server permission by default)
        giveawaysManagerRole: process.env.GIVEAWAY_MANAGER_ROLE_ID || 'XXX',
        // When a giveaway is created the bot pings everyone (true or false)
        everyoneMention: process.env.EVERYONE_MENTION === 'true' || true,
        defaultColor: process.env.DEFAULT_COLOR || '#5865F2',
        endColor: process.env.END_COLOR || '#ED4245',
        pauseColor: process.env.PAUSE_COLOR || '#FFA500'
    },

    ui: {
        // Enable/disable specific features
        showParticipantCount: true,
        showTimeRemaining: true,
        showHost: true,
        enableThumbnails: true,
        
        buttons: {
            join: {
                label: '🎉 Join Giveaway',
                style: 'Primary'
            },
            leave: {
                label: '❌ Leave',
                style: 'Secondary'
            },
            participants: {
                label: '👥 View Participants',
                style: 'Success'
            }
        },
        
        embeds: {
            showFooter: true,
            showTimestamp: true,
            footerText: 'Giveaway System'
        }
    },

    features: {
        // Auto-delete giveaways after they end (in hours, 0 = disabled)
        autoDeleteAfterEnd: parseInt(process.env.AUTO_DELETE_AFTER_END) || 1,
        // Maximum giveaway duration (in days)
        maxDuration: parseInt(process.env.MAX_DURATION) || 365,
        // Minimum giveaway duration (in minutes)
        minDuration: parseInt(process.env.MIN_DURATION) || 1,
        // Maximum number of active giveaways per server
        maxActiveGiveaways: parseInt(process.env.MAX_ACTIVE_GIVEAWAYS) || 10,
        // Enable last chance notifications (when giveaway has X time left)
        lastChanceNotification: process.env.LAST_CHANCE_NOTIFICATION === 'true',
        lastChanceThreshold: parseInt(process.env.LAST_CHANCE_THRESHOLD) || 60000, // 1 minutes in milliseconds
    },

    messages: {
        errors: {
            noPermission: '❌ You don\'t have permission to use this command!',
            giveawayNotFound: '❌ Giveaway not found!',
            alreadyEnded: '❌ This giveaway has already ended!',
            alreadyPaused: '⚠️ This giveaway is already paused!',
            notPaused: '⚠️ This giveaway is not paused!',
            alreadyJoined: '⚠️ You are already participating in this giveaway!',
            notJoined: '⚠️ You are not participating in this giveaway!',
            invalidDuration: '❌ Please provide a valid duration (e.g., 30m, 2h, 1d)',
            missingRole: '❌ You need the required role to participate!',
            botsNotAllowed: '❌ Bots are not allowed to participate!',
            exemptMember: '❌ You are not allowed to participate in this giveaway.'
        },
        
        success: {
            created: '✅ Giveaway created successfully!',
            joined: '🎉 Successfully joined the giveaway!',
            left: '👋 You have left the giveaway.',
            paused: '⏸️ Giveaway paused successfully!',
            resumed: '▶️ Giveaway resumed successfully!',
            ended: '🏁 Giveaway ended successfully!',
            deleted: '🗑️ Giveaway deleted successfully!',
            rerolled: '🔄 New winners selected!'
        },
        
        status: {
            active: '🟢 Active',
            paused: '⏸️ Paused',
            ended: '🔴 Ended'
        }
    }
};