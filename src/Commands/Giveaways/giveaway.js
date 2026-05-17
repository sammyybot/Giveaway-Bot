const { 
    Client, 
    ChatInputCommandInteraction, 
    ApplicationCommandOptionType, 
    ChannelType, 
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits
} = require('discord.js');
const ms = require('ms');
const giveawayModel = require('../../Schemas/giveawaysSchema');

module.exports = {
    name: 'giveaway',
    description: '🎉 Advanced giveaway management system',
    default_member_permissions: PermissionFlagsBits.ManageGuild,
    options: [
        {
            name: 'start',
            description: 'Start a new giveaway',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { 
                    name: 'duration', 
                    description: 'Giveaway duration (e.g., 1d, 12h, 30m)', 
                    type: ApplicationCommandOptionType.String, 
                    required: true 
                },
                { 
                    name: 'prize', 
                    description: 'What to give away', 
                    type: ApplicationCommandOptionType.String, 
                    required: true 
                },
                { 
                    name: 'winners', 
                    description: 'Number of winners (1-20)', 
                    type: ApplicationCommandOptionType.Integer, 
                    required: true,
                    min_value: 1,
                    max_value: 20
                },
                { 
                    name: 'channel', 
                    description: 'Channel to host the giveaway', 
                    type: ApplicationCommandOptionType.Channel, 
                    channel_types: [ChannelType.GuildText], 
                    required: false 
                },
                { 
                    name: 'description', 
                    description: 'Additional giveaway description', 
                    type: ApplicationCommandOptionType.String, 
                    required: false 
                },
                { 
                    name: 'thumbnail', 
                    description: 'Image URL for giveaway thumbnail', 
                    type: ApplicationCommandOptionType.String, 
                    required: false 
                },
                { 
                    name: 'color', 
                    description: 'Embed color (hex code)', 
                    type: ApplicationCommandOptionType.String, 
                    required: false 
                },
                { 
                    name: 'required_role', 
                    description: 'Role required to participate', 
                    type: ApplicationCommandOptionType.Role, 
                    required: false 
                }
            ]
        },
        {
            name: 'pause',
            description: 'Pause an active giveaway',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'message_id', description: 'Giveaway message ID', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'resume',
            description: 'Resume a paused giveaway',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'message_id', description: 'Giveaway message ID', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'end',
            description: 'End a giveaway early',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'message_id', description: 'Giveaway message ID', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'reroll',
            description: 'Reroll giveaway winners',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'message_id', description: 'Giveaway message ID', type: ApplicationCommandOptionType.String, required: true },
                { name: 'winner_count', description: 'Number of new winners', type: ApplicationCommandOptionType.Integer, required: false, min_value: 1, max_value: 20 }
            ]
        },
        {
            name: 'delete',
            description: 'Delete a giveaway permanently',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'message_id', description: 'Giveaway message ID', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'list',
            description: 'List active giveaways in this server',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'info',
            description: 'Get detailed information about a giveaway',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'message_id', description: 'Giveaway message ID', type: ApplicationCommandOptionType.String, required: true }
            ]
        }
    ],
    /**
     * @param {ChatInputCommandInteraction} interaction 
     * @param {Client} client 
     */
    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();
        
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Permission Denied')
                .setDescription('You need the **Manage Server** permission to use giveaway commands.')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        try {
            switch (subcommand) {
                case 'start':
                    await this.handleStart(interaction, client);
                    break;
                case 'pause':
                    await this.handlePause(interaction, client);
                    break;
                case 'resume':
                    await this.handleResume(interaction, client);
                    break;
                case 'end':
                    await this.handleEnd(interaction, client);
                    break;
                case 'reroll':
                    await this.handleReroll(interaction, client);
                    break;
                case 'delete':
                    await this.handleDelete(interaction, client);
                    break;
                case 'list':
                    await this.handleList(interaction, client);
                    break;
                case 'info':
                    await this.handleInfo(interaction, client);
                    break;
                default:
                    await interaction.reply({ content: '❌ Unknown subcommand!', ephemeral: true });
            }
        } catch (error) {
            console.error('Giveaway command error:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('An unexpected error occurred while processing your request.')
                .setTimestamp();
            
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    },

    async handleStart(interaction, client) {
        const channel = interaction.options.getChannel('channel') || interaction.channel;
        const duration = interaction.options.getString('duration');
        const prize = interaction.options.getString('prize');
        const winnerCount = interaction.options.getInteger('winners');
        const description = interaction.options.getString('description');
        const thumbnail = interaction.options.getString('thumbnail');
        const color = interaction.options.getString('color') || '#5865F2';
        const requiredRole = interaction.options.getRole('required_role');

        const durationMs = ms(duration);
        if (!durationMs || durationMs < 60000 || durationMs > 31536000000) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Invalid Duration')
                .setDescription('Please provide a valid duration between 1 minute and 1 year.\n\n**Examples:** `30m`, `2h`, `1d`, `1w`')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
        if (color && !hexColorRegex.test(color)) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Invalid Color')
                .setDescription('Please provide a valid hex color code (e.g., #FF5733)')
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        if (!channel.permissionsFor(client.user).has([PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Missing Permissions')
                .setDescription(`I don't have permission to send messages or embed links in ${channel}`)
                .setTimestamp();
            return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const endTime = new Date(Date.now() + durationMs);
            
            const giveawayEmbed = new EmbedBuilder()
                .setColor(color)
                .setTitle('🎉 GIVEAWAY 🎉')
                .addFields(
                    { name: '🏆 Prize', value: `**${prize}**`, inline: true },
                    { name: '👥 Winners', value: `**${winnerCount}**`, inline: true },
                    { name: '⏰ Ends', value: `<t:${Math.floor(endTime.getTime() / 1000)}:R>`, inline: true },
                    { name: '🎯 Hosted by', value: `${interaction.user}`, inline: true },
                    { name: '👤 Participants', value: '**0**', inline: true },
                    { name: '🎫 Status', value: '**🟢 Active**', inline: true }
                )
                .setFooter({ text: `Giveaway ID: Will be updated after creation` })
                .setTimestamp(endTime);

            if (description) {
                giveawayEmbed.setDescription(description);
            }

            if (thumbnail) {
                giveawayEmbed.setThumbnail(thumbnail);
            }

            if (requiredRole) {
                giveawayEmbed.addFields({ name: '📋 Requirements', value: `Must have ${requiredRole} role`, inline: false });
            }

            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_join')
                        .setLabel('🎉 Join Giveaway')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('giveaway_leave')
                        .setLabel('❌ Leave')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('giveaway_participants')
                        .setLabel('👥 View Participants')
                        .setStyle(ButtonStyle.Success)
                );

            const giveawayMessage = await channel.send({
                content: client.config.giveawayManager.everyoneMention ? '@everyone' : null,
                embeds: [giveawayEmbed],
                components: [actionRow]
            });

            const giveawayData = new giveawayModel({
                messageId: giveawayMessage.id,
                channelId: channel.id,
                guildId: interaction.guildId,
                startAt: new Date(),
                endAt: endTime,
                ended: false,
                winnerCount,
                prize,
                hostedBy: interaction.user.tag,
                hostId: interaction.user.id,
                participants: [],
                participantCount: 0,
                winnerIds: [],
                embedColor: color,
                embedColorEnd: '#ED4245',
                thumbnail,
                botsCanWin: false,
                exemptPermissions: [],
                exemptMembers: [],
                requiredRoles: requiredRole ? [requiredRole.id] : [],
                bonusEntries: [],
                pauseOptions: { isPaused: false },
                extraData: { description }
            });

            await giveawayData.save();

            giveawayEmbed.setFooter({ text: `Giveaway ID: ${giveawayMessage.id}` });
            await giveawayMessage.edit({ embeds: [giveawayEmbed], components: [actionRow] });

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('✅ Giveaway Created!')
                .setDescription(`Successfully created giveaway in ${channel}!\n\n**Message ID:** \`${giveawayMessage.id}\``)
                .addFields(
                    { name: '🏆 Prize', value: prize, inline: true },
                    { name: '👥 Winners', value: winnerCount.toString(), inline: true },
                    { name: '⏰ Duration', value: duration, inline: true }
                )
                .setTimestamp();

            await interaction.editReply({ embeds: [successEmbed] });
        } catch (error) {
            console.error('Error starting giveaway:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to start giveaway. Please try again.')
                .setTimestamp();
            await interaction.editReply({ embeds: [errorEmbed] });
        }
    },

    async handlePause(interaction, client) {
        const messageId = interaction.options.getString('message_id');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId, guildId: interaction.guildId });
            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription(`No giveaway found with ID: \`${messageId}\``)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (giveaway.ended) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Ended')
                    .setDescription('Cannot pause a giveaway that has already ended.')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (giveaway.pauseOptions.isPaused) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('⚠️ Already Paused')
                    .setDescription('This giveaway is already paused!')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            giveaway.pauseOptions.isPaused = true;
            await giveaway.save();

            const channel = await client.channels.fetch(giveaway.channelId);
            const message = await channel.messages.fetch(giveaway.messageId);
            
            const pausedEmbed = EmbedBuilder.from(message.embeds[0])
                .setColor('#FFA500')
                .setFields(
                    { name: '🏆 Prize', value: `**${giveaway.prize}**`, inline: true },
                    { name: '👥 Winners', value: `**${giveaway.winnerCount}**`, inline: true },
                    { name: '⏰ Ends', value: `<t:${Math.floor(giveaway.endAt.getTime() / 1000)}:R>`, inline: true },
                    { name: '🎯 Hosted by', value: `<@${giveaway.hostId}>`, inline: true },
                    { name: '👤 Participants', value: `**${giveaway.participantCount}**`, inline: true },
                    { name: '🎫 Status', value: '**⏸️ Paused**', inline: true }
                );

            const disabledRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_join')
                        .setLabel('🎉 Join Giveaway')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(true),
                    new ButtonBuilder()
                        .setCustomId('giveaway_leave')
                        .setLabel('❌ Leave')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(true),
                    new ButtonBuilder()
                        .setCustomId('giveaway_participants')
                        .setLabel('👥 View Participants')
                        .setStyle(ButtonStyle.Success)
                        .setDisabled(true)
                );

            await message.edit({ embeds: [pausedEmbed], components: [disabledRow] });

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('⏸️ Giveaway Paused')
                .setDescription(`Successfully paused giveaway \`${messageId}\``)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error pausing giveaway:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to pause giveaway. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    async handleResume(interaction, client) {
        const messageId = interaction.options.getString('message_id');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId, guildId: interaction.guildId });
            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription(`No giveaway found with ID: \`${messageId}\``)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (giveaway.ended) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Ended')
                    .setDescription('Cannot resume a giveaway that has already ended.')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (!giveaway.pauseOptions.isPaused) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('⚠️ Not Paused')
                    .setDescription('This giveaway is not currently paused!')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            giveaway.pauseOptions.isPaused = false;
            await giveaway.save();

            const channel = await client.channels.fetch(giveaway.channelId);
            const message = await channel.messages.fetch(giveaway.messageId);
            
            const resumedEmbed = EmbedBuilder.from(message.embeds[0])
                .setColor(giveaway.embedColor)
                .setFields(
                    { name: '🏆 Prize', value: `**${giveaway.prize}**`, inline: true },
                    { name: '👥 Winners', value: `**${giveaway.winnerCount}**`, inline: true },
                    { name: '⏰ Ends', value: `<t:${Math.floor(giveaway.endAt.getTime() / 1000)}:R>`, inline: true },
                    { name: '🎯 Hosted by', value: `<@${giveaway.hostId}>`, inline: true },
                    { name: '👤 Participants', value: `**${giveaway.participantCount}**`, inline: true },
                    { name: '🎫 Status', value: '**🟢 Active**', inline: true }
                );

            const activeRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_join')
                        .setLabel('🎉 Join Giveaway')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('giveaway_leave')
                        .setLabel('❌ Leave')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('giveaway_participants')
                        .setLabel('👥 View Participants')
                        .setStyle(ButtonStyle.Success)
                );

            await message.edit({ embeds: [resumedEmbed], components: [activeRow] });

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('▶️ Giveaway Resumed')
                .setDescription(`Successfully resumed giveaway \`${messageId}\``)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error resuming giveaway:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to resume giveaway. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    async handleEnd(interaction, client) {
        const messageId = interaction.options.getString('message_id');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId, guildId: interaction.guildId });
            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription(`No giveaway found with ID: \`${messageId}\``)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (giveaway.ended) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('⚠️ Already Ended')
                    .setDescription('This giveaway has already ended!')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            await this.endGiveaway(giveaway, client);

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('🏁 Giveaway Ended')
                .setDescription(`Successfully ended giveaway \`${messageId}\``)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error ending giveaway:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to end giveaway. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    async handleReroll(interaction, client) {
        const messageId = interaction.options.getString('message_id');
        const newWinnerCount = interaction.options.getInteger('winner_count');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId, guildId: interaction.guildId });
            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription(`No giveaway found with ID: \`${messageId}\``)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (!giveaway.ended) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('⚠️ Giveaway Active')
                    .setDescription('Can only reroll ended giveaways!')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            if (giveaway.participants.length === 0) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ No Participants')
                    .setDescription('Cannot reroll a giveaway with no participants!')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            const winnersToSelect = newWinnerCount || giveaway.winnerCount;
            const newWinners = this.selectWinners(giveaway.participants, winnersToSelect, giveaway.winnerIds);

            if (newWinners.length === 0) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ No Valid Winners')
                    .setDescription('No new valid winners could be selected!')
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            giveaway.winnerIds = newWinners.map(w => w.userId);
            await giveaway.save();

            const channel = await client.channels.fetch(giveaway.channelId);
            const rerollEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('🔄 Giveaway Rerolled!')
                .setDescription(`**${giveaway.prize}**\n\n🎉 **New Winner${newWinners.length > 1 ? 's' : ''}:** ${newWinners.map(w => `<@${w.userId}>`).join(', ')}`)
                .setFooter({ text: `Giveaway ID: ${messageId}` })
                .setTimestamp();

            await channel.send({ embeds: [rerollEmbed] });

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('🔄 Reroll Complete')
                .setDescription(`Successfully rerolled giveaway \`${messageId}\` with ${newWinners.length} new winner(s)`)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error rerolling giveaway:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to reroll giveaway. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    async handleDelete(interaction, client) {
        const messageId = interaction.options.getString('message_id');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId, guildId: interaction.guildId });
            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription(`No giveaway found with ID: \`${messageId}\``)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            await giveawayModel.deleteOne({ messageId, guildId: interaction.guildId });

            try {
                const channel = await client.channels.fetch(giveaway.channelId);
                const message = await channel.messages.fetch(giveaway.messageId);
                await message.delete();
            } catch (error) {
                console.log('Could not delete giveaway message:', error.message);
            }

            const successEmbed = new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('🗑️ Giveaway Deleted')
                .setDescription(`Successfully deleted giveaway \`${messageId}\``)
                .setTimestamp();
            
            await interaction.reply({ embeds: [successEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error deleting giveaway:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to delete giveaway. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    async handleList(interaction, client) {
        try {
            const giveaways = await giveawayModel.find({ guildId: interaction.guildId, ended: false }).sort({ endAt: 1 });

            if (giveaways.length === 0) {
                const noGiveawaysEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('📋 No Active Giveaways')
                    .setDescription('There are no active giveaways in this server.')
                    .setTimestamp();
                return interaction.reply({ embeds: [noGiveawaysEmbed], ephemeral: true });
            }

            const listEmbed = new EmbedBuilder()
                .setColor('#5865F2')
                .setTitle('📋 Active Giveaways')
                .setDescription(`Found **${giveaways.length}** active giveaway(s) in this server`)
                .setTimestamp();

            for (let i = 0; i < Math.min(giveaways.length, 10); i++) {
                const giveaway = giveaways[i];
                const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
                const status = giveaway.pauseOptions.isPaused ? '⏸️ Paused' : '🟢 Active';
                
                listEmbed.addFields({
                    name: `🎁 ${giveaway.prize}`,
                    value: `**Channel:** ${channel ? channel.toString() : 'Unknown'}\n**Ends:** <t:${Math.floor(giveaway.endAt.getTime() / 1000)}:R>\n**Participants:** ${giveaway.participantCount}\n**Status:** ${status}\n**ID:** \`${giveaway.messageId}\``,
                    inline: false
                });
            }

            if (giveaways.length > 10) {
                listEmbed.setFooter({ text: `Showing first 10 of ${giveaways.length} giveaways` });
            }

            await interaction.reply({ embeds: [listEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error listing giveaways:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to list giveaways. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    async handleInfo(interaction, client) {
        const messageId = interaction.options.getString('message_id');
        
        try {
            const giveaway = await giveawayModel.findOne({ messageId, guildId: interaction.guildId });
            if (!giveaway) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('❌ Giveaway Not Found')
                    .setDescription(`No giveaway found with ID: \`${messageId}\``)
                    .setTimestamp();
                return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }

            const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
            const status = giveaway.ended ? '🔴 Ended' : giveaway.pauseOptions.isPaused ? '⏸️ Paused' : '🟢 Active';

            const infoEmbed = new EmbedBuilder()
                .setColor(giveaway.ended ? giveaway.embedColorEnd : giveaway.embedColor)
                .setTitle('ℹ️ Giveaway Information')
                .addFields(
                    { name: '🎁 Prize', value: giveaway.prize, inline: true },
                    { name: '👥 Winners', value: giveaway.winnerCount.toString(), inline: true },
                    { name: '🎫 Status', value: status, inline: true },
                    { name: '📍 Channel', value: channel ? channel.toString() : 'Unknown', inline: true },
                    { name: '👤 Participants', value: giveaway.participantCount.toString(), inline: true },
                    { name: '🎯 Host', value: `<@${giveaway.hostId}>`, inline: true },
                    { name: '📅 Started', value: `<t:${Math.floor(giveaway.startAt.getTime() / 1000)}:F>`, inline: false },
                    { name: '⏰ Ends/Ended', value: `<t:${Math.floor(giveaway.endAt.getTime() / 1000)}:F>`, inline: false }
                )
                .setFooter({ text: `Giveaway ID: ${messageId}` })
                .setTimestamp();

            if (giveaway.winnerIds.length > 0) {
                infoEmbed.addFields({
                    name: '🏆 Winners',
                    value: giveaway.winnerIds.map(id => `<@${id}>`).join(', '),
                    inline: false
                });
            }

            if (giveaway.extraData?.description) {
                infoEmbed.setDescription(giveaway.extraData.description);
            }

            await interaction.reply({ embeds: [infoEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error getting giveaway info:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('❌ Error')
                .setDescription('Failed to get giveaway information. Please try again.')
                .setTimestamp();
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },

    selectWinners(participants, winnerCount, excludeIds = []) {
        const eligibleParticipants = [...participants.filter(p => !excludeIds.includes(p.userId))];
        const winners = [];
        
        for (let i = 0; i < Math.min(winnerCount, eligibleParticipants.length); i++) {
            const randomIndex = Math.floor(Math.random() * eligibleParticipants.length);
            const winner = eligibleParticipants.splice(randomIndex, 1)[0];
            winners.push(winner);
        }
        
        return winners;
    },

    async endGiveaway(giveaway, client) {
        try {
            giveaway.ended = true;
            giveaway.endAt = new Date();

            const winners = this.selectWinners(giveaway.participants, giveaway.winnerCount);
            giveaway.winnerIds = winners.map(w => w.userId);

            await giveaway.save();

            const channel = await client.channels.fetch(giveaway.channelId);
            const message = await channel.messages.fetch(giveaway.messageId);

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
                        .setDisabled(true)
                );

            await message.edit({ embeds: [endedEmbed], components: [disabledRow] });

            if (winners.length > 0) {
                const winnerEmbed = new EmbedBuilder()
                    .setColor('#FFD700')
                    .setTitle('🎊 Congratulations!')
                    .setDescription(`🎉 **${winners.map(w => `<@${w.userId}>`).join(', ')}** won **${giveaway.prize}**!`)
                    .setFooter({ text: `Giveaway ID: ${giveaway.messageId}` })
                    .setTimestamp();

                await channel.send({ embeds: [winnerEmbed] });
            }

        } catch (error) {
            console.error('Error ending giveaway:', error);
            throw error;
        }
    }
};