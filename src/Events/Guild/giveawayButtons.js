const { Client, ButtonInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const giveawayModel = require('../../Schemas/giveawaysSchema');

module.exports = {
    name: 'giveawayButtons',
    /**
     * @param {ButtonInteraction} interaction 
     * @param {Client} client 
     */
    async execute(interaction, client) {
        if (!interaction.isButton()) return;
        
        const { customId, message, user, member, guildId } = interaction;
        
        if (!customId.startsWith('giveaway_')) return;

        try {
            const giveaway = await giveawayModel.findOne({ 
                messageId: message.id, 
                guildId: guildId 
            });

            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription('This giveaway no longer exists in the database.')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            switch (customId) {
                case 'giveaway_join':
                    await this.handleJoin(interaction, giveaway, client);
                    break;
                case 'giveaway_leave':
                    await this.handleLeave(interaction, giveaway, client);
                    break;
                case 'giveaway_participants':
                    await this.handleViewParticipants(interaction, giveaway, client);
                    break;
                default:
                    await interaction.reply({ content: '❌ Unknown button action!', ephemeral: true });
            }

        } catch (error) {
            console.error('Button interaction error:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('An error occurred while processing your request.')
                .setTimestamp();
            
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    },

    async handleJoin(interaction, giveaway, client) {
        const { user, member, guild } = interaction;

        if (giveaway.ended) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Giveaway Ended')
                .setDescription('This giveaway has already ended!')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        if (giveaway.pauseOptions.isPaused) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('⏸️ Giveaway Paused')
                .setDescription('This giveaway is currently paused!')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        if (giveaway.isParticipant(user.id)) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('⚠️ Already Participating')
                .setDescription('You are already participating in this giveaway!')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        if (user.bot && !giveaway.botsCanWin) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Bots Not Allowed')
                .setDescription('Bots are not allowed to participate in this giveaway!')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        if (giveaway.requiredRoles.length > 0) {
            const hasRequiredRole = giveaway.requiredRoles.some(roleId => 
                member.roles.cache.has(roleId)
            );
            
            if (!hasRequiredRole) {
                const requiredRoleNames = giveaway.requiredRoles
                    .map(roleId => guild.roles.cache.get(roleId)?.name || 'Unknown Role')
                    .join(', ');
                
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Missing Required Role')
                    .setDescription(`You need one of these roles to participate: **${requiredRoleNames}**`)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }

        if (giveaway.exemptMembers.includes(user.id)) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Exempt from Giveaway')
                .setDescription('You are not allowed to participate in this giveaway.')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        const added = giveaway.addParticipant(user.id);
        if (added) {
            await giveaway.save();
            
            await this.updateGiveawayMessage(interaction, giveaway, client);

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('🎉 Successfully Joined!')
                .setDescription(`You have joined the giveaway for **${giveaway.prize}**!\n\nGood luck! 🍀`)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });

            if (client.config.giveawayManager.privateMessageInformation) {
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#5865F2')
                        .setTitle('🎉 Giveaway Joined!')
                        .setDescription(`You have successfully joined the giveaway for **${giveaway.prize}** in **${guild.name}**!`)
                        .addFields(
                            { name: '🏆 Prize', value: giveaway.prize, inline: true },
                            { name: '⏰ Ends', value: `<t:${Math.floor(giveaway.endAt.getTime() / 1000)}:R>`, inline: true }
                        )
                        .setThumbnail(guild.iconURL())
                        .setTimestamp();
                    
                    await user.send({ embeds: [dmEmbed] });
                } catch (error) {
                }
            }
        }
    },

    async handleLeave(interaction, giveaway, client) {
        const { user } = interaction;

        if (giveaway.ended) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Giveaway Ended')
                .setDescription('This giveaway has already ended!')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        if (!giveaway.isParticipant(user.id)) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('⚠️ Not Participating')
                .setDescription('You are not participating in this giveaway!')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        const removed = giveaway.removeParticipant(user.id);
        if (removed) {
            await giveaway.save();
            
            await this.updateGiveawayMessage(interaction, giveaway, client);

            const successEmbed = new EmbedBuilder()
                .setColor('#FF9800')
                .setTitle('👋 Left Giveaway')
                .setDescription(`You have left the giveaway for **${giveaway.prize}**.`)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });
        }
    },

    async handleViewParticipants(interaction, giveaway, client) {
        if (giveaway.participants.length === 0) {
            const emptyEmbed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('👥 No Participants')
                .setDescription('No one has joined this giveaway yet!')
                .setTimestamp();
            return interaction.reply({ embeds: [emptyEmbed], ephemeral: true });
        }

        const participantsPerPage = 10;
        const totalPages = Math.ceil(giveaway.participants.length / participantsPerPage);
        const currentPage = 1;

        const startIndex = (currentPage - 1) * participantsPerPage;
        const endIndex = startIndex + participantsPerPage;
        const pageParticipants = giveaway.participants.slice(startIndex, endIndex);

        const participantsList = pageParticipants
            .map((p, index) => `${startIndex + index + 1}. <@${p.userId}> (Joined <t:${Math.floor(p.joinedAt.getTime() / 1000)}:R>)`)
            .join('\n');

        const participantsEmbed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('👥 Giveaway Participants')
            .setDescription(`**Prize:** ${giveaway.prize}\n\n${participantsList}`)
            .setFooter({ 
                text: `Page ${currentPage}/${totalPages} • Total: ${giveaway.participants.length} participants` 
            })
            .setTimestamp();

        if (totalPages > 1) {
            const navRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`participants_prev_${giveaway.messageId}_${currentPage}`)
                        .setLabel('◀️ Previous')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage === 1),
                    new ButtonBuilder()
                        .setCustomId(`participants_next_${giveaway.messageId}_${currentPage}`)
                        .setLabel('Next ▶️')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage === totalPages)
                );

            await interaction.reply({ embeds: [participantsEmbed], components: [navRow], ephemeral: true });
        } else {
            await interaction.reply({ embeds: [participantsEmbed], ephemeral: true });
        }
    },

    async updateGiveawayMessage(interaction, giveaway, client) {
        try {
            const embed = EmbedBuilder.from(interaction.message.embeds[0])
                .setFields(
                    { name: '🏆 Prize', value: `**${giveaway.prize}**`, inline: true },
                    { name: '👥 Winners', value: `**${giveaway.winnerCount}**`, inline: true },
                    { name: '⏰ Ends', value: `<t:${Math.floor(giveaway.endAt.getTime() / 1000)}:R>`, inline: true },
                    { name: '🎯 Hosted by', value: `<@${giveaway.hostId}>`, inline: true },
                    { name: '👤 Participants', value: `**${giveaway.participantCount}**`, inline: true },
                    { name: '🎫 Status', value: giveaway.pauseOptions.isPaused ? '**⏸️ Paused**' : '**🟢 Active**', inline: true }
                );

            await interaction.message.edit({ embeds: [embed] });
        } catch (error) {
            console.error('Error updating giveaway message:', error);
        }
    }
};