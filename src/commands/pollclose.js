const {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");
const { buildPollButtons, buildPollEmbed, closePoll } = require("../polls");
const { LOG_COLORS, sendLog, userLine } = require("../logger");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("pollclose")
    .setDescription("Ferme un sondage cree par le bot.")
    .addStringOption((option) =>
      option
        .setName("message_id")
        .setDescription("ID du message du sondage")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction, client, config) {
    const messageId = interaction.options.getString("message_id", true);
    const poll = closePoll(messageId);

    if (!poll) {
      await interaction.reply({ content: "Sondage introuvable. Verifie l'ID du message.", flags: MessageFlags.Ephemeral });
      return;
    }

    const message = await interaction.channel.messages.fetch(messageId).catch(() => null);
    if (!message) {
      await interaction.reply({ content: "Je connais ce sondage, mais je ne trouve pas son message dans ce salon.", flags: MessageFlags.Ephemeral });
      return;
    }

    await message.edit({
      embeds: [buildPollEmbed(poll)],
      components: buildPollButtons(poll)
    });

    await interaction.reply({ content: "Sondage ferme.", flags: MessageFlags.Ephemeral });

    await sendLog(client, config, {
      title: "Sondage ferme",
      color: LOG_COLORS.warning,
      thumbnail: interaction.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Ferme par", value: userLine(interaction.user) },
        { name: "Question", value: poll.question },
        { name: "Votes", value: String(poll.votes.size), inline: true }
      ]
    });
  }
};
