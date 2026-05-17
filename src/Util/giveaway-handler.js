const GiveawayManager = require('./giveaway-manager');

module.exports = (client) => {
    const giveawayManager = new GiveawayManager(client);
    
    client.giveawayManager = giveawayManager;
    
    client.giveawayManager = {
        async checkAndEnd() {
            await giveawayManager.checkEndedGiveaways();
        },
        
        async getGuildGiveaways(guildId) {
            const giveawayModel = require('../Schemas/giveawaysSchema');
            return await giveawayModel.find({ guildId }).lean();
        },
        
        async getStats(guildId) {
            return await giveawayManager.getGiveawayStats(guildId);
        },
        
        async getGiveawayStats(guildId) {
            return await giveawayManager.getGiveawayStats(guildId);
        },
        
        giveaways: {
            async find(filter) {
                const giveawayModel = require('../Schemas/giveawaysSchema');
                return await giveawayModel.find(filter).lean();
            }
        }
    };
    
    console.log('[GIVEAWAY SYSTEM]'.green + ' Giveaway engine loaded successfully!');
};