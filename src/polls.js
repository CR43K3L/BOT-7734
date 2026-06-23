const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");

const pollStore = new Map();
const choiceIcons = ["1", "2", "3", "4", "5"];

function createPoll({ messageId, question, choices, authorId }) {
  const poll = {
    messageId,
    question,
    choices,
    authorId,
    votes: new Map(),
    createdAt: Date.now(),
    closed: false
  };

  pollStore.set(messageId, poll);
  return poll;
}

function getPoll(messageId) {
  return pollStore.get(messageId);
}

function votePoll(messageId, userId, choiceIndex) {
  const poll = getPoll(messageId);
  if (!poll || poll.closed) return null;

  poll.votes.set(userId, choiceIndex);
  return poll;
}

function closePoll(messageId) {
  const poll = getPoll(messageId);
  if (!poll) return null;

  poll.closed = true;
  return poll;
}

function countVotes(poll) {
  const counts = poll.choices.map(() => 0);

  for (const choiceIndex of poll.votes.values()) {
    counts[choiceIndex] += 1;
  }

  return counts;
}

function progressBar(count, total) {
  const blocks = 10;
  const filled = total === 0 ? 0 : Math.round((count / total) * blocks);
  return `${"█".repeat(filled)}${"░".repeat(blocks - filled)}`;
}

function buildPollEmbed(poll) {
  const counts = countVotes(poll);
  const total = poll.votes.size;
  const lines = poll.choices.map((choice, index) => {
    const count = counts[index];
    const percent = total === 0 ? 0 : Math.round((count / total) * 100);
    return `**${choiceIcons[index]}. ${choice}**\n${progressBar(count, total)} ${count} vote(s) - ${percent}%`;
  });

  return new EmbedBuilder()
    .setTitle(poll.closed ? "Sondage termine" : "Sondage")
    .setDescription(`**${poll.question}**\n\n${lines.join("\n\n")}`)
    .setColor(poll.closed ? 0x99aab5 : 0x5865f2)
    .setFooter({ text: `${total} vote(s) au total` })
    .setTimestamp(poll.createdAt);
}

function buildPollButtons(poll) {
  const row = new ActionRowBuilder();

  poll.choices.forEach((choice, index) => {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`poll:${poll.messageId}:${index}`)
        .setLabel(choiceIcons[index])
        .setStyle(ButtonStyle.Primary)
        .setDisabled(poll.closed)
    );
  });

  return [row];
}

module.exports = {
  buildPollButtons,
  buildPollEmbed,
  closePoll,
  createPoll,
  getPoll,
  votePoll
};
