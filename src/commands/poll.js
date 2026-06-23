const {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { buildPollButtons, buildPollEmbed, createPoll } = require("../polls");
const { LOG_COLORS, sendLog, userLine } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Cree un sondage avec boutons de vote.")
    .addStringOption((option) =>
      option
        .setName("question")
        .setDescription("Question du sondage")
        .setRequired(true)
        .setMaxLength(250)
    )
    .addStringOption((option) =>
      option
        .setName("choix1")
        .setDescription("Premier choix")
        .setRequired(true)
        .setMaxLength(80)
    )
    .addStringOption((option) =>
      option
        .setName("choix2")
        .setDescription("Deuxieme choix")
        .setRequired(true)
        .setMaxLength(80)
    )
    .addStringOption((option) =>
      option
        .setName("choix3")
        .setDescription("Troisieme choix")
        .setMaxLength(80)
    )
    .addStringOption((option) =>
      option
        .setName("choix4")
        .setDescription("Quatrieme choix")
        .setMaxLength(80)
    )
    .addStringOption((option) =>
      option
        .setName("choix5")
        .setDescription("Cinquieme choix")
        .setMaxLength(80)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction, client, config) {
    const question = interaction.options.getString("question", true);
    const choices = [1, 2, 3, 4, 5]
      .map((index) => interaction.options.getString(`choix${index}`))
      .filter(Boolean);

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const message = await interaction.channel.send({
      embeds: [
        {
          title: "Creation du sondage...",
          description: "Les boutons arrivent.",
          color: 0x5865f2
        }
      ]
    });

    const poll = createPoll({
      messageId: message.id,
      question,
      choices,
      authorId: interaction.user.id
    });

    await message.edit({
      embeds: [buildPollEmbed(poll)],
      components: buildPollButtons(poll)
    });

    await interaction.editReply(`Sondage cree: ${message.url}`);

    await sendLog(client, config, {
      title: "Sondage cree",
      color: LOG_COLORS.info,
      thumbnail: interaction.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Createur", value: userLine(interaction.user) },
        { name: "Question", value: question },
        { name: "Choix", value: choices.map((choice, index) => `${index + 1}. ${choice}`).join("\n") },
        { name: "Salon", value: `${interaction.channel}\nID: ${interaction.channel.id}` }
      ]
    });
  }
};
