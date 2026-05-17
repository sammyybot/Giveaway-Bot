const { Client, ChatInputCommandInteraction, ButtonInteraction } = require("discord.js");
const giveawayButtons = require('./giveawayButtons');
require('colors');

module.exports = {
    name: "interactionCreate",
    /**
     * @param {ChatInputCommandInteraction | ButtonInteraction} interaction 
     * @param {Client} client 
     */
    async execute(interaction, client) {
        if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) {
                return interaction.reply({ content: '❌ | Error! Please contact Developers!', ephemeral: true }) && client.commands.delete(interaction.commandName);
            }

            if (command.permissions) {
                if (!interaction.member.permissions.has(command.permissions)) {
                    return interaction.reply({ content: `❌ | You need \`${command.permissions}\` permissions to execute this command!`, ephemeral: true });
                }
            }
            
            if (command.giveawayManagerOnly) {
                const role = interaction.member.roles.cache.get(client.config.giveawayManager.giveawaysManagerRole);
                if (!role) {
                    return interaction.reply({ content: '❌ | You must have a giveaway manager role to run this command!', ephemeral: true });
                }
            }

            try {
                await command.execute(interaction, client);
            } catch (error) {
                console.error(`Command execution error:`.red, error);
                const errorMessage = { content: '❌ | There was an error while executing this command!', ephemeral: true };
                
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(errorMessage);
                } else {
                    await interaction.reply(errorMessage);
                }
            } finally {
                console.log(`[LOG]`.yellow + ` Command ${interaction.commandName} has been executed by ${interaction.user.tag}`);
            }
        }

        if (interaction.isButton()) {
            try {
                if (interaction.customId.startsWith('giveaway_')) {
                    await giveawayButtons.execute(interaction, client);
                }
                else if (interaction.customId.startsWith('participants_')) {
                    await this.handleParticipantNavigation(interaction, client);
                }
            } catch (error) {
                console.error(`Button interaction error:`.red, error);
                const errorMessage = { content: '❌ | There was an error while processing this button!', ephemeral: true };
                
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(errorMessage);
                } else {
                    await interaction.reply(errorMessage);
                }
            }
        }
    },

    async handleParticipantNavigation(interaction, client) {
        const [action, direction, messageId, currentPageStr] = interaction.customId.split('_');
        const currentPage = parseInt(currentPageStr);
        const newPage = direction === 'next' ? currentPage + 1 : currentPage - 1;
        
        const giveawayModel = require('../../Schemas/giveawaysSchema');
        const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId });
            if (!giveaway) {
                return interaction.reply({ content: '❌ | Giveaway not found!', ephemeral: true });
            }

            const participantsPerPage = 10;
            const totalPages = Math.ceil(giveaway.participants.length / participantsPerPage);

            if (newPage < 1 || newPage > totalPages) {
                return interaction.reply({ content: '❌ | Invalid page!', ephemeral: true });
            }

            const startIndex = (newPage - 1) * participantsPerPage;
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
                    text: `Page ${newPage}/${totalPages} • Total: ${giveaway.participants.length} participants` 
                })
                .setTimestamp();

            const navRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`participants_prev_${messageId}_${newPage}`)
                        .setLabel('◀️ Previous')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(newPage === 1),
                    new ButtonBuilder()
                        .setCustomId(`participants_next_${messageId}_${newPage}`)
                        .setLabel('Next ▶️')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(newPage === totalPages)
                );

            await interaction.update({ embeds: [participantsEmbed], components: [navRow] });

        } catch (error) {
            console.error('Error handling participant navigation:', error);
            await interaction.reply({ content: '❌ | Error loading participants!', ephemeral: true });
        }
    }
};