require('colors');

module.exports = (client) => {
    
    console.log(`[GIVEAWAY EVENTS]`.cyan + ` Giveaway engine loaded - using button interactions!`);
    
    client.on('destroy', () => {
        if (client.giveawayManager) {
            client.giveawayManager.destroy();
        }
    });
};