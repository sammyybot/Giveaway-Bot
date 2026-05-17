const { 
    Client, 
    ChatInputCommandInteraction, 
    EmbedBuilder,
    PermissionFlagsBits
} = require('discord.js');
const giveawayModel = require('../../Schemas/giveawaysSchema');

module.exports = {
    name: 'giveaway-stats',
    description: 'View giveaway statistics for this server',
    default_member_permissions: PermissionFlagsBits.ManageGuild,
    /**
     * @param {ChatInputCommandInteraction} interaction 
     * @param {Client} client 
     */
    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });

        try {
            const stats = await client.giveawayManager.getGiveawayStats(interaction.guildId);
            
            if (!stats) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Error')
                    .setDescription('Failed to retrieve giveaway statistics.')
                    .setTimestamp();
                return interaction.editReply({ embeds: [errorEmbed] });
            }

            const recentGiveaways = await giveawayModel.find({ guildId: interaction.guildId })
                .sort({ startAt: -1 })
                .limit(5)
                .select('prize startAt ended winnerCount participants');

            const statsEmbed = new EmbedBuilder()
                .setColor('#5865F2')
                .setTitle('📊 Giveaway Statistics')
                .setDescription(`Statistics for **${interaction.guild.name}**`)
                .addFields(
                    { name: '📈 Total Giveaways', value: stats.total.toString(), inline: true },
                    { name: '🟢 Active', value: stats.active.toString(), inline: true },
                    { name: '🔴 Ended', value: stats.ended.toString(), inline: true },
                    { name: '⏸️ Paused', value: stats.paused.toString(), inline: true },
                    { name: '👥 Total Participants', value: stats.totalParticipants.toString(), inline: true },
                    { name: '📊 Avg. Participants', value: stats.total > 0 ? Math.round(stats.totalParticipants / stats.total).toString() : '0', inline: true }
                )
                .setThumbnail(interaction.guild.iconURL())
                .setTimestamp();

            if (recentGiveaways.length > 0) {
                const recentList = recentGiveaways.map((g, index) => {
                    const status = g.ended ? '🔴' : '🟢';
                    const participants = g.participants ? g.participants.length : 0;
                    return `${index + 1}. ${status} **${g.prize}** (${participants} participants)`;
                }).join('\n');

                statsEmbed.addFields({
                    name: '🕒 Recent Giveaways',
                    value: recentList,
                    inline: false
                });
            }

            await interaction.editReply({ embeds: [statsEmbed] });

        } catch (error) {
            console.error('Error getting giveaway stats:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to retrieve giveaway statistics.')
                .setTimestamp();
            await interaction.editReply({ embeds: [errorEmbed] });
        }
    }
};