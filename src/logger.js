const { AuditLogEvent, EmbedBuilder } = require("discord.js");

const LOG_COLORS = {
  success: 0x2ecc71,
  info: 0x5865f2,
  warning: 0xe67e22,
  danger: 0xe74c3c,
  neutral: 0x95a5a6
};

const LOG_META = {
  "Bot en ligne": ["BOT", "Online"],
  "Commande utilisee": ["BOT", "Command Used"],

  "Membre arrive": ["MEMBER", "Member Joined"],
  "Membre parti": ["MEMBER", "Member Left"],
  "Membre expulse": ["MODERATION", "Member Kicked"],
  "Membre banni": ["MODERATION", "Member Banned"],
  "Membre debanni": ["MODERATION", "Member Unbanned"],
  "Roles modifies": ["MEMBER", "Roles Updated"],
  "Pseudo serveur modifie": ["MEMBER", "Nickname Updated"],
  "Timeout applique": ["MODERATION", "Timeout Added"],
  "Timeout retire": ["MODERATION", "Timeout Removed"],

  "Message supprime": ["MESSAGE", "Message Deleted"],
  "Messages supprimes en masse": ["MESSAGE", "Bulk Delete"],
  "Message modifie": ["MESSAGE", "Message Edited"],

  "Salon cree": ["CHANNEL", "Channel Created"],
  "Salon modifie": ["CHANNEL", "Channel Updated"],
  "Salon supprime": ["CHANNEL", "Channel Deleted"],

  "Role cree": ["ROLE", "Role Created"],
  "Role modifie": ["ROLE", "Role Updated"],
  "Role supprime": ["ROLE", "Role Deleted"],

  "Vocal rejoint": ["MEMBER", "Voice Joined"],
  "Vocal quitte": ["MEMBER", "Voice Left"],
  "Vocal deplace": ["MEMBER", "Voice Moved"],

  "Ticket ouvert": ["TICKET", "Ticket Opened"],
  "Ticket ferme": ["TICKET", "Ticket Closed"],

  "Sondage cree": ["POLL", "Poll Created"],
  "Sondage ferme": ["POLL", "Poll Closed"],
  "Kick": ["MODERATION", "Member Kicked"],
  "Ban": ["MODERATION", "Member Banned"]
};

const FIELD_NAMES = {
  "Membre": "User",
  "Auteur": "User",
  "Utilisateur": "User",
  "Createur": "User",
  "Ferme par": "Closed By",
  "Banni par": "Banned By",
  "Debanni par": "Unbanned By",
  "Supprime par": "Deleted By",
  "Cree par": "Created By",
  "Modifie par": "Updated By",
  "Commande": "Command",
  "Salon": "Channel",
  "Avant": "Before",
  "Apres": "After",
  "Ajoutes": "Added",
  "Retires": "Removed",
  "Raison": "Reason",
  "Sujet": "Subject",
  "Question": "Question",
  "Choix": "Choices",
  "Votes": "Votes",
  "Contenu": "Content",
  "Pieces jointes": "Attachments",
  "Role": "Role",
  "Roles": "Roles",
  "Type": "Type",
  "Nombre": "Amount",
  "Lien": "Link",
  "Jusqu'a": "Until",
  "Compte cree": "Account Created",
  "Membres serveur": "Server Members",
  "Serveurs": "Guilds",
  "Commandes": "Commands",
  "Nom": "Name",
  "Couleur": "Color",
  "Mentionnable": "Mentionable",
  "Affiche separement": "Hoisted",
  "Permissions": "Permissions",
  "NSFW": "NSFW",
  "Slowmode": "Slowmode",
  "Categorie": "Category"
};

const FIELD_ICONS = {
  User: "👤",
  Channel: "#️⃣",
  Command: "⌨️",
  Reason: "📝",
  Content: "💬",
  Attachments: "📎",
  Role: "🏷️",
  Roles: "🏷️",
  Before: "◀️",
  After: "▶️",
  Added: "➕",
  Removed: "➖",
  Type: "ℹ️",
  Amount: "🔢",
  Link: "🔗",
  Until: "⏱️",
  Votes: "📊",
  Question: "❔",
  Choices: "📋",
  Subject: "📌",
  Guilds: "🌐",
  Commands: "⌨️",
  default: "•"
};

function cut(text, max = 1024) {
  if (!text) return "Aucun";
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

function userLine(user) {
  if (!user) return "Inconnu";
  return `${user}\n\`${user.tag || user.username}\`\nID: \`${user.id}\``;
}

function channelLine(channel) {
  if (!channel) return "Inconnu";
  return `${channel}\n\`${channel.name || "sans-nom"}\`\nID: \`${channel.id}\``;
}

function roleLine(role) {
  if (!role) return "Inconnu";
  return `${role}\n\`${role.name}\`\nID: \`${role.id}\``;
}

function getMeta(title) {
  const [category, action] = LOG_META[title] || ["SERVER", title];
  return { category, action };
}

function cleanGuildName(guild) {
  return (guild?.name || "Server").toUpperCase();
}

function fieldName(name) {
  return FIELD_NAMES[name] || name;
}

function styledFieldName(name) {
  const cleanName = fieldName(name);
  return `${FIELD_ICONS[cleanName] || FIELD_ICONS.default} ${cleanName}`;
}

function formatFooter(guild, category) {
  return `${guild?.name || "Server"} ${category} Logs`;
}

function buildLogEmbed(options, guild) {
  const meta = getMeta(options.title);
  const iconURL = options.author?.iconURL || guild?.iconURL({ size: 128 }) || undefined;

  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${cleanGuildName(guild)} - ${meta.category} Logs`,
      iconURL
    })
    .setDescription(`**[${meta.category}] ${meta.action}**`)
    .setColor(options.color || LOG_COLORS.info)
    .setTimestamp()
    .setFooter({ text: formatFooter(guild, meta.category) });

  if (options.description) {
    embed.setDescription(`**[${meta.category}] ${meta.action}**\n\n${cut(options.description, 3500)}`);
  }
  if (options.thumbnail) embed.setThumbnail(options.thumbnail);

  for (const field of options.fields || []) {
    if (!field || !field.name) continue;
    embed.addFields({
      name: styledFieldName(field.name),
      value: cut(String(field.value || "Aucun")),
      inline: Boolean(field.inline)
    });
  }

  return embed;
}

async function sendLog(client, config, titleOrOptions, description, color = LOG_COLORS.info) {
  if (!config.logChannelId) return;

  const channel = await client.channels.fetch(config.logChannelId).catch(() => null);
  if (!channel || !channel.isTextBased()) return;

  const options = typeof titleOrOptions === "string"
    ? { title: titleOrOptions, description, color }
    : titleOrOptions;

  const embed = buildLogEmbed(options, channel.guild);
  await channel.send({ embeds: [embed] }).catch(() => null);
}

async function fetchAuditExecutor(guild, type, targetId) {
  const logs = await guild.fetchAuditLogs({ type, limit: 3 }).catch(() => null);
  const entry = logs?.entries.find((item) => {
    const sameTarget = !targetId || item.target?.id === targetId;
    return sameTarget && Date.now() - item.createdTimestamp < 8000;
  });

  return entry?.executor || null;
}

module.exports = {
  AuditLogEvent,
  LOG_COLORS,
  channelLine,
  cut,
  fetchAuditExecutor,
  roleLine,
  sendLog,
  userLine
};
