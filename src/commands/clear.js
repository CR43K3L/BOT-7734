const {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { sendLog } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Supprime plusieurs messages.")
    .addIntegerOption((option) =>
      option
        .setName("nombre")
        .setDescription("Nombre de messages a supprimer")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction, client, config) {
    const amount = interaction.options.getInteger("nombre", true);

    if (!interaction.channel || !interaction.channel.isTextBased()) {
      await interaction.reply({ content: "Cette commande doit etre utilisee dans un salon texte.", flags: MessageFlags.Ephemeral });
      return;
    }

    const deleted = await interaction.channel.bulkDelete(amount, true);

    await interaction.reply({
      content: `${deleted.size} message(s) supprime(s).`,
      flags: MessageFlags.Ephemeral
    });

    await sendLog(client, config, "Messages supprimes", `${deleted.size} message(s) par ${interaction.user.tag}.`);
  }
};
