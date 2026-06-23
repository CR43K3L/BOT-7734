const { MessageFlags, SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Verifie si le bot repond."),

  async execute(interaction) {
    await interaction.reply({ content: `Pong ! ${interaction.client.ws.ping}ms`, flags: MessageFlags.Ephemeral });
  }
};
