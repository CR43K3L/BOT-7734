const {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { LOG_COLORS, channelLine, sendLog, userLine } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ticket")
    .setDescription("Cree un ticket prive avec le staff.")
    .addStringOption((option) =>
      option
        .setName("sujet")
        .setDescription("Sujet du ticket")
        .setRequired(true)
        .setMaxLength(80)
    ),

  async execute(interaction, client, config) {
    const subject = interaction.options.getString("sujet", true);
    const safeName = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 18);

    const overwrites = [
      {
        id: interaction.guild.roles.everyone,
        deny: [PermissionFlagsBits.ViewChannel]
      },
      {
        id: interaction.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory
        ]
      }
    ];

    if (config.modoRoleId) {
      overwrites.push({
        id: config.modoRoleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageMessages
        ]
      });
    }

    const channel = await interaction.guild.channels.create({
      name: `ticket-${safeName}`,
      type: ChannelType.GuildText,
      parent: config.ticketCategoryId || undefined,
      topic: `Ticket de ${interaction.user.tag}: ${subject}`,
      permissionOverwrites: overwrites
    });

    await channel.send({
      content: `${interaction.user}${config.modoRoleId ? ` <@&${config.modoRoleId}>` : ""}`,
      embeds: [
        {
          title: "Ticket ouvert",
          description: `Sujet: ${subject}\nUn membre du staff va te repondre ici.`,
          color: 0x5865f2
        }
      ]
    });

    await interaction.reply({
      content: `Ticket cree: ${channel}`,
      flags: MessageFlags.Ephemeral
    });

    await sendLog(client, config, {
      title: "Ticket ouvert",
      color: LOG_COLORS.info,
      thumbnail: interaction.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Auteur", value: userLine(interaction.user) },
        { name: "Salon", value: channelLine(channel) },
        { name: "Sujet", value: subject }
      ]
    });
  }
};
