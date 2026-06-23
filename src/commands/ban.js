const {
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { sendLog } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Bannit un membre.")
    .addUserOption((option) =>
      option
        .setName("membre")
        .setDescription("Membre a bannir")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("raison")
        .setDescription("Raison")
        .setMaxLength(500)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction, client, config) {
    const user = interaction.options.getUser("membre", true);
    const reason = interaction.options.getString("raison") || "Aucune raison indiquee";
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (member && !member.bannable) {
      await interaction.reply({ content: "Je ne peux pas bannir ce membre.", flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.guild.members.ban(user.id, { reason });

    const embed = new EmbedBuilder()
      .setTitle("Membre banni")
      .setDescription(`${user.tag} a ete banni.`)
      .addFields({ name: "Raison", value: reason })
      .setColor(0xed4245)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await sendLog(client, config, "Ban", `${user.tag} par ${interaction.user.tag}\nRaison: ${reason}`, 0xed4245);
  }
};
