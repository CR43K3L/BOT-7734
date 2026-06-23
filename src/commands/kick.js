const {
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { sendLog } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Expulse un membre.")
    .addUserOption((option) =>
      option
        .setName("membre")
        .setDescription("Membre a expulser")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("raison")
        .setDescription("Raison")
        .setMaxLength(500)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction, client, config) {
    const user = interaction.options.getUser("membre", true);
    const reason = interaction.options.getString("raison") || "Aucune raison indiquee";
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (!member) {
      await interaction.reply({ content: "Membre introuvable.", flags: MessageFlags.Ephemeral });
      return;
    }

    if (!member.kickable) {
      await interaction.reply({ content: "Je ne peux pas expulser ce membre.", flags: MessageFlags.Ephemeral });
      return;
    }

    await member.kick(reason);

    const embed = new EmbedBuilder()
      .setTitle("Membre expulse")
      .setDescription(`${user.tag} a ete expulse.`)
      .addFields({ name: "Raison", value: reason })
      .setColor(0xed4245)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await sendLog(client, config, "Kick", `${user.tag} par ${interaction.user.tag}\nRaison: ${reason}`, 0xed4245);
  }
};
