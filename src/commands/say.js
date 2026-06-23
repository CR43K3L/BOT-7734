const {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("say")
    .setDescription("Fait parler le bot dans le salon actuel.")
    .addStringOption((option) =>
      option
        .setName("message")
        .setDescription("Message a envoyer")
        .setRequired(true)
        .setMaxLength(1800)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const message = interaction.options.getString("message", true);

    await interaction.reply({ content: "Message envoye.", flags: MessageFlags.Ephemeral });
    await interaction.channel.send(message);
  }
};
