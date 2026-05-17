const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const giveawayModel = require('../Schemas/giveawaysSchema');

class GiveawayManager {
    constructor(client) {
        this.client = client;
        this.checkInterval = null;
        this.init();
    }

    init() {
        this.checkInterval = setInterval(() => {
            this.checkEndedGiveaways();
        }, 30000);

        console.log('[GIVEAWAY ENGINE]'.green + ' Giveaway engine initialized!');
    }

    async checkEndedGiveaways() {
        try {
            const now = new Date();
            
            // Check for giveaways that have ended
            const endedGiveaways = await giveawayModel.find({
                ended: false,
                endAt: { $lte: now },
                'pauseOptions.isPaused': false
            });

            for (const giveaway of endedGiveaways) {
                await this.endGiveaway(giveaway);
            }

            // Check for last chance notifications
            const lastChanceEnabled = this.client.config?.features?.lastChanceNotification;
            console.log(`[LAST CHANCE DEBUG]`.cyan + ` Last chance enabled: ${lastChanceEnabled}`);
            
            if (lastChanceEnabled) {
                await this.checkLastChanceNotifications();
            } else {
                console.log(`[LAST CHANCE DEBUG]`.cyan + ` Last chance notifications are disabled`);
            }

        } catch (error) {
            console.error('[GIVEAWAY MANAGER ERROR]'.red, error);
        }
    }

    async endGiveaway(giveaway) {
        try {
            giveaway.ended = true;
            giveaway.endAt = new Date();

            const winners = this.selectWinners(giveaway.participants, giveaway.winnerCount);
            giveaway.winnerIds = winners.map(w => w.userId);

            await giveaway.save();

            const channel = await this.client.channels.fetch(giveaway.channelId).catch(() => null);
            if (!channel) {
                console.warn(`[GIVEAWAY MANAGER]`.yellow + ` Channel ${giveaway.channelId} not found for giveaway ${giveaway.messageId}`);
                return;
            }

            const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
            if (!message) {
                console.warn(`[GIVEAWAY MANAGER]`.yellow + ` Message ${giveaway.messageId} not found`);
                return;
            }

            const endedEmbed = new EmbedBuilder()
                .setColor(giveaway.embedColorEnd)
                .setTitle('🎉 GIVEAWAY ENDED 🎉')
                .addFields(
                    { name: '🏆 Prize', value: `**${giveaway.prize}**`, inline: true },
                    { name: '👥 Total Winners', value: `**${giveaway.winnerCount}**`, inline: true },
                    { name: '⏰ Ended', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true },
                    { name: '🎯 Hosted by', value: `<@${giveaway.hostId}>`, inline: true },
                    { name: '👤 Total Participants', value: `**${giveaway.participantCount}**`, inline: true },
                    { name: '🎫 Status', value: '**🔴 Ended**', inline: true }
                )
                .setFooter({ text: `Giveaway ID: ${giveaway.messageId}` })
                .setTimestamp();

            if (giveaway.extraData?.description) {
                endedEmbed.setDescription(giveaway.extraData.description);
            }

            if (giveaway.thumbnail) {
                endedEmbed.setThumbnail(giveaway.thumbnail);
            }

            if (winners.length > 0) {
                endedEmbed.addFields({
                    name: '🏆 Winners',
                    value: winners.map(w => `<@${w.userId}>`).join(', '),
                    inline: false
                });
            } else {
                endedEmbed.addFields({
                    name: '😔 No Winners',
                    value: 'No valid participants found to select winners.',
                    inline: false
                });
            }

            const disabledRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_ended')
                        .setLabel('🔴 Giveaway Ended')
                        .setStyle(ButtonStyle.Danger)
                        .setDisabled(true),
                    new ButtonBuilder()
                        .setCustomId('giveaway_participants')
                        .setLabel('👥 View Participants')
                        .setStyle(ButtonStyle.Success)
                );

            await message.edit({ embeds: [endedEmbed], components: [disabledRow] });

            if (winners.length > 0) {
                const winnerEmbed = new EmbedBuilder()
                    .setColor('#FFD700')
                    .setTitle('🎊 Congratulations!')
                    .setDescription(`🎉 **${winners.map(w => `<@${w.userId}>`).join(', ')}** won **${giveaway.prize}**!`)
                    .addFields(
                        { name: '🎁 Prize', value: giveaway.prize, inline: true },
                        { name: '🎯 Host', value: `<@${giveaway.hostId}>`, inline: true },
                        { name: '👥 Total Participants', value: giveaway.participantCount.toString(), inline: true }
                    )
                    .setFooter({ text: `Giveaway ID: ${giveaway.messageId}` })
                    .setTimestamp();

                if (giveaway.thumbnail) {
                    winnerEmbed.setThumbnail(giveaway.thumbnail);
                }

                await channel.send({ embeds: [winnerEmbed] });

                if (this.client.config.giveawayManager.privateMessageInformation) {
                    for (const winner of winners) {
                        try {
                            const user = await this.client.users.fetch(winner.userId);
                            const dmEmbed = new EmbedBuilder()
                                .setColor('#FFD700')
                                .setTitle('🎉 You Won a Giveaway!')
                                .setDescription(`Congratulations! You won **${giveaway.prize}** in **${channel.guild.name}**!`)
                                .addFields(
                                    { name: '🏆 Prize', value: giveaway.prize, inline: true },
                                    { name: '🎯 Host', value: `<@${giveaway.hostId}>`, inline: true },
                                    { name: '📍 Server', value: channel.guild.name, inline: true }
                                )
                                .setThumbnail(channel.guild.iconURL())
                                .setTimestamp();

                            await user.send({ embeds: [dmEmbed] });
                        } catch (error) {
                            console.warn(`[GIVEAWAY MANAGER]`.yellow + ` Could not DM winner ${winner.userId}`);
                        }
                    }
                }
            }

            console.log(`[GIVEAWAY MANAGER]`.green + ` Ended giveaway ${giveaway.messageId} with ${winners.length} winner(s)`);

        } catch (error) {
            console.error(`[GIVEAWAY MANAGER ERROR]`.red + ` Error ending giveaway ${giveaway.messageId}:`, error);
        }
    }

    async checkLastChanceNotifications() {
        try {
            const now = new Date();
            const threshold = this.client.config?.features?.lastChanceThreshold || 60000; // 1 minute default
            const cutoffTime = new Date(now.getTime() + threshold);

            console.log(`[LAST CHANCE DEBUG]`.cyan + ` Checking at ${now.toISOString()}, threshold: ${threshold}ms, cutoff: ${cutoffTime.toISOString()}`);

            // Find giveaways that are approaching their end time and haven't sent last chance notification
            const approachingGiveaways = await giveawayModel.find({
                ended: false,
                'pauseOptions.isPaused': false,
                endAt: { 
                    $lte: cutoffTime,
                    $gt: now 
                },
                'lastChance.notificationSent': { $ne: true }
            });

            console.log(`[LAST CHANCE DEBUG]`.cyan + ` Found ${approachingGiveaways.length} giveaways approaching end time`);

            for (const giveaway of approachingGiveaways) {
                console.log(`[LAST CHANCE DEBUG]`.cyan + ` Processing giveaway ${giveaway.messageId}, ends at: ${giveaway.endAt.toISOString()}`);
                await this.sendLastChanceNotification(giveaway);
            }

        } catch (error) {
            console.error('[GIVEAWAY MANAGER ERROR]'.red + ' Error checking last chance notifications:', error);
        }
    }

    async sendLastChanceNotification(giveaway) {
        try {
            const channel = await this.client.channels.fetch(giveaway.channelId).catch(() => null);
            if (!channel) {
                console.warn(`[GIVEAWAY MANAGER]`.yellow + ` Channel ${giveaway.channelId} not found for last chance notification`);
                return;
            }

            const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
            if (!message) {
                console.warn(`[GIVEAWAY MANAGER]`.yellow + ` Message ${giveaway.messageId} not found for last chance notification`);
                return;
            }

            const timeLeft = giveaway.endAt - new Date();
            const timeLeftText = this.formatTime(timeLeft);

            const lastChanceEmbed = new EmbedBuilder()
                .setColor(giveaway.lastChance?.embedColor || '#FF6B35')
                .setTitle('⏰ LAST CHANCE!')
                .setDescription(`⚡ **${giveaway.prize}** giveaway is ending soon!`)
                .addFields(
                    { name: '🕰️ Time Remaining', value: `**${timeLeftText}**`, inline: true },
                    { name: '👥 Current Participants', value: `**${giveaway.participantCount || 0}**`, inline: true },
                    { name: '🏆 Winners', value: `**${giveaway.winnerCount}**`, inline: true }
                )
                .setFooter({ text: 'Don\'t miss out! Join now!' })
                .setTimestamp();

            if (giveaway.thumbnail) {
                lastChanceEmbed.setThumbnail(giveaway.thumbnail);
            }

            // Send the last chance notification as a reply to the giveaway message
            await message.reply({ 
                embeds: [lastChanceEmbed],
                content: `@everyone 🚨 **LAST CHANCE TO JOIN!** 🚨\n${giveaway.lastChance?.content || ''}`
            });

            // Mark that we've sent the notification
            giveaway.lastChance = giveaway.lastChance || {};
            giveaway.lastChance.notificationSent = true;
            await giveaway.save();

            console.log(`[GIVEAWAY MANAGER]`.green + ` Sent last chance notification for giveaway ${giveaway.messageId}`);

        } catch (error) {
            console.error(`[GIVEAWAY MANAGER ERROR]`.red + ` Error sending last chance notification for ${giveaway.messageId}:`, error);
        }
    }

    formatTime(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
        if (hours > 0) return `${hours}h ${minutes % 60}m`;
        if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
        return `${seconds}s`;
    }

    selectWinners(participants, winnerCount, excludeIds = []) {
        if (!participants || participants.length === 0) return [];
        
        const eligibleParticipants = participants.filter(p => !excludeIds.includes(p.userId));
        const winners = [];
        
        const availableParticipants = [...eligibleParticipants];
        
        for (let i = 0; i < Math.min(winnerCount, availableParticipants.length); i++) {
            const randomIndex = Math.floor(Math.random() * availableParticipants.length);
            const winner = availableParticipants.splice(randomIndex, 1)[0];
            winners.push(winner);
        }
        
        return winners;
    }

    async rerollGiveaway(messageId, newWinnerCount) {
        try {
            const giveaway = await giveawayModel.findOne({ messageId });
            if (!giveaway) {
                throw new Error('Giveaway not found');
            }

            if (!giveaway.ended) {
                throw new Error('Cannot reroll an active giveaway');
            }

            if (giveaway.participants.length === 0) {
                throw new Error('No participants to reroll');
            }

            const winnersToSelect = newWinnerCount || giveaway.winnerCount;
            const newWinners = this.selectWinners(giveaway.participants, winnersToSelect, giveaway.winnerIds);

            if (newWinners.length === 0) {
                throw new Error('No new valid winners could be selected');
            }

            giveaway.winnerIds = newWinners.map(w => w.userId);
            await giveaway.save();

            return {
                success: true,
                winners: newWinners,
                giveaway
            };

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async pauseGiveaway(messageId) {
        try {
            const giveaway = await giveawayModel.findOne({ messageId });
            if (!giveaway) {
                throw new Error('Giveaway not found');
            }

            if (giveaway.ended) {
                throw new Error('Cannot pause an ended giveaway');
            }

            if (giveaway.pauseOptions.isPaused) {
                throw new Error('Giveaway is already paused');
            }

            giveaway.pauseOptions.isPaused = true;
            await giveaway.save();

            return { success: true, giveaway };

        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async resumeGiveaway(messageId) {
        try {
            const giveaway = await giveawayModel.findOne({ messageId });
            if (!giveaway) {
                throw new Error('Giveaway not found');
            }

            if (giveaway.ended) {
                throw new Error('Cannot resume an ended giveaway');
            }

            if (!giveaway.pauseOptions.isPaused) {
                throw new Error('Giveaway is not paused');
            }

            giveaway.pauseOptions.isPaused = false;
            await giveaway.save();

            return { success: true, giveaway };

        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async deleteGiveaway(messageId) {
        try {
            const result = await giveawayModel.deleteOne({ messageId });
            if (result.deletedCount === 0) {
                throw new Error('Giveaway not found');
            }

            return { success: true };

        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async getGiveawayStats(guildId) {
        try {
            const stats = await giveawayModel.aggregate([
                { $match: { guildId } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        active: { 
                            $sum: { 
                                $cond: [{ $eq: ['$ended', false] }, 1, 0] 
                            } 
                        },
                        ended: { 
                            $sum: { 
                                $cond: [{ $eq: ['$ended', true] }, 1, 0] 
                            } 
                        },
                        paused: {
                            $sum: {
                                $cond: [{ $eq: ['$pauseOptions.isPaused', true] }, 1, 0]
                            }
                        },
                        totalParticipants: {
                            $sum: { 
                                $cond: [
                                    { $isArray: '$participants' },
                                    { $size: '$participants' },
                                    0
                                ]
                            }
                        }
                    }
                }
            ]);

            return stats[0] || {
                total: 0,
                active: 0,
                ended: 0,
                paused: 0,
                totalParticipants: 0
            };

        } catch (error) {
            console.error('Error getting giveaway stats:', error);
            return null;
        }
    }

    destroy() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        console.log('[GIVEAWAY ENGINE]'.yellow + ' Giveaway engine destroyed');
    }
}

module.exports = GiveawayManager;