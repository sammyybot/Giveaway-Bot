const GiveawayEngine = require('./giveawayEngine');

module.exports = (client) => {
    // Initialize the giveaway engine
    const giveawayEngine = new GiveawayEngine(client);
    
    // Attach to client for access from commands
    client.giveawayEngine = giveawayEngine;
    
    // For backward compatibility, create a simplified interface
    // that mimics the old discord-giveaways structure
    client.giveawaysManager = {
        // Method to check and end giveaways manually
        async checkAndEnd() {
            await giveawayEngine.checkEndedGiveaways();
        },
        
        // Get all giveaways for a guild
        async getGuildGiveaways(guildId) {
            const giveawayModel = require('../Schemas/giveawaysSchema');
            return await giveawayModel.find({ guildId }).lean();
        },
        
        // Get giveaway stats
        async getStats(guildId) {
            return await giveawayEngine.getGiveawayStats(guildId);
        },
        
        // Legacy property for compatibility
        giveaways: {
            async find(filter) {
                const giveawayModel = require('../Schemas/giveawaysSchema');
                return await giveawayModel.find(filter).lean();
            }
        }
    };
    
    console.log('[GIVEAWAY SYSTEM]'.green + ' Giveaway engine loaded successfully!');
};