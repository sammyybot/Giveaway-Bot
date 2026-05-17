const { Client, ChatInputCommandInteraction, EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'help',
    description: 'Help menu for the giveaway bot',
    /**
     * @param {ChatInputCommandInteraction} interaction 
     * @param {Client} client 
     */
    execute(interaction, client) {
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setThumbnail('https://images.emojiterra.com/twitter/v13.1/512px/1f4cb.png')
            .setTitle('🎉 Modern Giveaway Bot Help')
            .setDescription('> **Welcome to the advanced Discord giveaway bot!**\n> Features button-based interactions, and enhanced functionality.\n> All commands require **Manage Server** permission.')
            .addFields([
                { 
                    name: 'ℹ️ Information Commands', 
                    value: '• `/help` - Show this help menu\n• `/ping` - Check bot latency\n• `/giveaway-stats` - View server giveaway statistics', 
                    inline: false 
                },
                { 
                    name: '🎉 Giveaway Management', 
                    value: '• `/giveaway start` - Create a new giveaway with modern UI\n• `/giveaway pause` - Pause an active giveaway\n• `/giveaway resume` - Resume a paused giveaway\n• `/giveaway end` - End a giveaway early\n• `/giveaway reroll` - Select new winners\n• `/giveaway delete` - Delete a giveaway permanently', 
                    inline: false 
                },
                { 
                    name: '📋 Giveaway Utilities', 
                    value: '• `/giveaway list` - View all active giveaways\n• `/giveaway info` - Get detailed giveaway information', 
                    inline: false 
                }
            ])
            .setFooter({ text: 'Use buttons to interact with giveaways • Discord.js v14' })
            .setTimestamp();
        
        return interaction.reply({ embeds: [embed], ephemeral: true });
    }
};
