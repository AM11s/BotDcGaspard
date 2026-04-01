require('dotenv').config();
const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionsBitField, MessageFlags, ChannelType } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
  ],
});

const giveaways = new Map();
const MODERATOR_ID = process.env.MODERATOR_ID || '1479594048854687916';

function parseDuration(duration) {
  const regex = /^(\d+)([smhd])$/;
  const match = duration.match(regex);
  if (!match) return null;
  const value = parseInt(match[1]);
  const unit = match[2];
  switch (unit) {
    case 's': return value * 1000;
    case 'm': return value * 60000;
    case 'h': return value * 3600000;
    case 'd': return value * 86400000;
    default: return null;
  }
}

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

function buildTicketMenu() {
  const embed = new EmbedBuilder()
    .setTitle('Create a Ticket')
    .setDescription('Choose the type of ticket you want to create:')
    .setColor(0x0099ff);

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId('create_ticket_support')
        .setLabel('Support')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId('create_ticket_contact_founder')
        .setLabel('Contact Founder')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('create_ticket_partenariat')
        .setLabel('Partenariat')
        .setStyle(ButtonStyle.Success)
    );

  return { embeds: [embed], components: [row] };
}

function normalizeChannelName(value) {
  return value
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'ticket') {
      await interaction.reply({ ...buildTicketMenu(), ephemeral: true });
    }
    return;
  }

  if (!interaction.isButton()) return;

  if (interaction.customId.startsWith('create_ticket_')) {
    const type = interaction.customId.replace('create_ticket_', '').replace(/_/g, ' ');
    const guild = interaction.guild;
    const user = interaction.user;
    const channelName = normalizeChannelName(`${type}-${user.username}`);

    // Check if user already has a ticket
    const existingChannel = guild.channels.cache.find(channel => channel.name === channelName);
    if (existingChannel) {
      return interaction.reply({ content: 'You already have an open ticket of this type!', flags: MessageFlags.Ephemeral });
    }

    // Create the channel
    const ticketChannel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionsBitField.Flags.ViewChannel],
        },
        {
          id: user.id,
          allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
        },
        {
          id: MODERATOR_ID,
          allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
        },
      ],
    });

    const embed = new EmbedBuilder()
      .setTitle(`Ticket: ${type}`)
      .setDescription('Please describe your issue. A support member will assist you soon.')
      .setColor(0x00ff00);

    const closeButton = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('close_ticket')
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Danger)
      );

    await ticketChannel.send({ embeds: [embed], components: [closeButton] });

    // Mention the moderator and the ticket opener
    await ticketChannel.send(`<@${user.id}> <@${MODERATOR_ID}> New ticket opened!`);

    await interaction.reply({ content: `Ticket created: ${ticketChannel}`, flags: MessageFlags.Ephemeral });
  }

  if (interaction.customId === 'close_ticket') {
    if (!interaction.channel.name.includes('-')) return interaction.reply({ content: 'This is not a ticket channel!', flags: MessageFlags.Ephemeral });
    await interaction.reply('Ticket will be closed in 5 seconds...');
    setTimeout(async () => {
      await interaction.channel.delete();
    }, 5000);
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  if (message.content === '!ticket') {
    const embed = new EmbedBuilder()
      .setTitle('Create a Ticket')
      .setDescription('Choose the type of ticket you want to create:')
      .setColor(0x0099ff);

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('create_ticket_support')
          .setLabel('Support')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('create_ticket_contact_founder')
          .setLabel('Contact Founder')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('create_ticket_partenariat')
          .setLabel('Partenariat')
          .setStyle(ButtonStyle.Success)
      );

    await message.reply({ embeds: [embed], components: [row], allowedMentions: { repliedUser: false } });
  }

  if (message.content.startsWith('+rename ') && message.author.id === '1479594048854687916' && message.channel.name.includes('-')) {
    const newName = message.content.slice(8).trim();
    if (newName) {
      await message.channel.setName(newName);
      await message.reply(`Channel renamed to: ${newName}`);
    } else {
      await message.reply('Please provide a new name after +rename.');
    }
  }

  // Moderation commands - only for the specific user
  if (message.author.id === '1479594048854687916') {
    if (message.content === '!lock') {
      try {
        await message.channel.permissionOverwrites.edit(message.guild.id, {
          SendMessages: false,
        });
        await message.reply('Channel locked.');
      } catch (error) {
        await message.reply(`Error locking channel: ${error.message}`);
      }
    }

    if (message.content === '!unlock') {
      try {
        await message.channel.permissionOverwrites.edit(message.guild.id, {
          SendMessages: true,
        });
        await message.reply('Channel unlocked.');
      } catch (error) {
        await message.reply(`Error unlocking channel: ${error.message}`);
      }
    }

    if (message.content.startsWith('!clear ')) {
      try {
        const amount = parseInt(message.content.split(' ')[1]);
        if (isNaN(amount) || amount < 1 || amount > 100) {
          return message.reply('Please provide a number between 1 and 100.');
        }
        await message.channel.bulkDelete(amount + 1); // +1 to include the command message
        await message.channel.send(`Deleted ${amount} messages.`).then(msg => setTimeout(() => msg.delete(), 5000));
      } catch (error) {
        await message.reply(`Error clearing messages: ${error.message}`);
      }
    }

    if (message.content.startsWith('!role ')) {
      try {
        const args = message.content.split(' ');
        const user = message.mentions.users.first();
        const role = message.mentions.roles.first();
        if (!user || !role) return message.reply('Usage: !role @user @role');
        const member = message.guild.members.cache.get(user.id);
        if (member.roles.cache.has(role.id)) {
          await member.roles.remove(role);
          await message.reply(`Removed ${role.name} from ${user.username}.`);
        } else {
          await member.roles.add(role);
          await message.reply(`Added ${role.name} to ${user.username}.`);
        }
      } catch (error) {
        await message.reply(`Error managing role: ${error.message}`);
      }
    }

    if (message.content.startsWith('!ban ')) {
      try {
        const user = message.mentions.users.first();
        const reason = message.content.split(' ').slice(2).join(' ') || 'No reason provided';
        if (!user) return message.reply('Usage: !ban @user [reason]');
        await message.guild.members.ban(user, { reason });
        await message.reply(`${user.username} has been banned. Reason: ${reason}`);
      } catch (error) {
        await message.reply(`Error banning user: ${error.message}`);
      }
    }

    if (message.content.startsWith('!warn ')) {
      try {
        const user = message.mentions.users.first();
        const reason = message.content.split(' ').slice(2).join(' ') || 'No reason provided';
        if (!user) return message.reply('Usage: !warn @user [reason]');
        const member = message.guild.members.cache.get(user.id);
        await member.send(`You have been warned in ${message.guild.name}. Reason: ${reason}`);
        await message.reply(`${user.username} has been warned. Reason: ${reason}`);
      } catch (error) {
        await message.reply(`Error warning user: ${error.message}`);
      }
    }

    if (message.content.startsWith('!giveaway start ')) {
      try {
        const args = message.content.split(' ');
        const duration = args[2];
        const prize = args.slice(3).join(' ');
        if (!duration || !prize) return message.reply('Usage: !giveaway start [duration] [prize]\nEx: !giveaway start 1h Discord Nitro');

        const ms = parseDuration(duration);
        if (!ms) return message.reply('Invalid duration. Use formats like 1h, 30m, 45s.');

        const embed = new EmbedBuilder()
          .setTitle('🎉 Giveaway!')
          .setDescription(`**Prize:** ${prize}\n**Ends:** <t:${Math.floor((Date.now() + ms) / 1000)}:R>\n**Participants:** 0\n\nReact with 🎉 to enter!`)
          .setColor(0xffd700);

        const giveawayMessage = await message.channel.send({ embeds: [embed] });
        await giveawayMessage.react('🎉');

        giveaways.set(giveawayMessage.id, {
          channel: message.channel,
          prize,
          endTime: Date.now() + ms,
          participants: [],
          message: giveawayMessage
        });

        setTimeout(async () => {
          const giveaway = giveaways.get(giveawayMessage.id);
          if (!giveaway) return;

          const participants = giveaway.participants;
          if (participants.length === 0) {
            await giveaway.channel.send('No one participated in the giveaway.');
          } else {
            const winner = participants[Math.floor(Math.random() * participants.length)];
            await giveaway.channel.send(`Congratulations <@${winner}>! You won **${giveaway.prize}**!`);
          }
          giveaways.delete(giveawayMessage.id);
        }, ms);

        await message.reply('Giveaway started!', { allowedMentions: { repliedUser: false } });
      } catch (error) {
        await message.reply(`Error starting giveaway: ${error.message}`);
      }
    }
  }

  if (message.content === '+cmd') {
    const embed = new EmbedBuilder()
      .setTitle('Liste des Commandes')
      .setDescription('Voici toutes les commandes disponibles :')
      .addFields(
        { name: 'Tickets', value: '`!ticket` : Ouvrir un menu pour créer un ticket\n`!close` : Fermer un ticket (dans un canal de ticket)' },
        { name: 'Modération (Mod seulement)', value: '`+rename [nom]` : Renommer un canal de ticket\n`!lock` : Verrouiller le canal\n`!unlock` : Déverrouiller le canal\n`!clear [nombre]` : Supprimer des messages (1-100)\n`!role @user @role` : Ajouter/retirer un rôle\n`!ban @user [raison]` : Bannir un utilisateur\n`!warn @user [raison]` : Avertir un utilisateur\n`!giveaway start [durée] [prix]` : Lancer un giveaway (ex: !giveaway start 1h Discord Nitro)' },
        { name: 'Info', value: '`+cmd` : Afficher cette liste' }
      )
      .setColor(0x00ff00);
    await message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
  }
});

client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  if (reaction.emoji.name === '🎉' && giveaways.has(reaction.message.id)) {
    const giveaway = giveaways.get(reaction.message.id);
    if (!giveaway.participants.includes(user.id)) {
      giveaway.participants.push(user.id);
    }
  }
});
client.login(process.env.DISCORD_TOKEN);