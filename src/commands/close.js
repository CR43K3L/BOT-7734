const {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { LOG_COLORS, sendLog, userLine } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("close")
    .setDescription("Ferme le ticket actuel.")
    .addStringOption((option) =>
      option
        .setName("raison")
        .setDescription("Raison de la fermeture")
        .setMaxLength(300)
    ),

  async execute(interaction, client, config) {
    const channel = interaction.channel;
    const reason = interaction.options.getString("raison") || "Aucune raison indiquee";

    if (!channel || !channel.name.startsWith("ticket-")) {
      await interaction.reply({ content: "Cette commande doit etre utilisee dans un salon ticket.", flags: MessageFlags.Ephemeral });
      return;
    }

    const isStaff = config.modoRoleId && interaction.member.roles.cache.has(config.modoRoleId);
    const canManage = interaction.member.permissions.has(PermissionFlagsBits.ManageChannels);

    if (!isStaff && !canManage) {
      await interaction.reply({ content: "Tu n'as pas la permission de fermer ce ticket.", flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.reply({ content: `Ticket ferme. Raison: ${reason}` });
    await sendLog(client, config, {
      title: "Ticket ferme",
      color: LOG_COLORS.warning,
      thumbnail: interaction.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Salon", value: `${channel.name}\nID: ${channel.id}` },
        { name: "Ferme par", value: userLine(interaction.user) },
        { name: "Raison", value: reason }
      ]
    });

    setTimeout(() => {
      channel.delete(reason).catch(() => null);
    }, 3000);
  }
};
