const {
  AuditLogEvent,
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  Events,
  EmbedBuilder,
  MessageFlags
} = require("discord.js");
const { getConfig } = require("./config");
const {
  LOG_COLORS,
  channelLine,
  cut,
  fetchAuditExecutor,
  roleLine,
  sendLog,
  userLine
} = require("./logger");
const commands = require("./commands");
const { buildPollButtons, buildPollEmbed, votePoll } = require("./polls");

const config = getConfig();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel, Partials.Message]
});

client.commands = new Collection();

for (const command of commands) {
  client.commands.set(command.data.name, command);
}

function boolText(value) {
  return value ? "Oui" : "Non";
}

function addChange(fields, name, before, after, inline = true) {
  if (before === after) return;
  fields.push({
    name,
    value: `Avant: ${before || "Aucun"}\nApres: ${after || "Aucun"}`,
    inline
  });
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Connecte en tant que ${readyClient.user.tag}`);
  await sendLog(client, config, {
    title: "Bot en ligne",
    description: `Connecte en tant que ${readyClient.user.tag}`,
    color: LOG_COLORS.success,
    thumbnail: readyClient.user.displayAvatarURL({ size: 128 }),
    fields: [
      { name: "Serveurs", value: String(readyClient.guilds.cache.size), inline: true },
      { name: "Commandes", value: String(client.commands.size), inline: true }
    ]
  });
});

client.on(Events.GuildMemberAdd, async (member) => {
  if (config.memberRoleId) {
    await member.roles.add(config.memberRoleId).catch(() => null);
  }

  if (config.welcomeChannelId) {
    const channel = await member.guild.channels.fetch(config.welcomeChannelId).catch(() => null);
    if (channel && channel.isTextBased()) {
      const embed = new EmbedBuilder()
        .setTitle("Bienvenue !")
        .setDescription(`Bienvenue ${member} sur **${member.guild.name}**.`)
        .setColor(0x57f287)
        .setThumbnail(member.user.displayAvatarURL({ size: 128 }))
        .setTimestamp();

      await channel.send({ embeds: [embed] }).catch(() => null);
    }
  }

  await sendLog(client, config, {
    title: "Membre arrive",
    color: LOG_COLORS.success,
    thumbnail: member.user.displayAvatarURL({ size: 128 }),
    fields: [
      { name: "Membre", value: userLine(member.user) },
      { name: "Compte cree", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`, inline: true },
      { name: "Membres serveur", value: String(member.guild.memberCount), inline: true }
    ]
  });
});

client.on(Events.GuildMemberRemove, async (member) => {
  const executor = await fetchAuditExecutor(member.guild, AuditLogEvent.MemberKick, member.id);
  const kickedText = executor ? `Expulse par ${executor.tag}` : "Depart volontaire ou kick non detecte";

  await sendLog(client, config, {
    title: executor ? "Membre expulse" : "Membre parti",
    color: executor ? LOG_COLORS.danger : LOG_COLORS.warning,
    thumbnail: member.user.displayAvatarURL({ size: 128 }),
    fields: [
      { name: "Membre", value: userLine(member.user) },
      { name: "Type", value: kickedText, inline: true },
      { name: "Membres serveur", value: String(member.guild.memberCount), inline: true }
    ]
  });
});

client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  const oldRoles = oldMember.roles.cache;
  const newRoles = newMember.roles.cache;
  const addedRoles = newRoles.filter((role) => !oldRoles.has(role.id));
  const removedRoles = oldRoles.filter((role) => !newRoles.has(role.id));

  if (addedRoles.size || removedRoles.size) {
    await sendLog(client, config, {
      title: "Roles modifies",
      color: LOG_COLORS.info,
      thumbnail: newMember.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Membre", value: userLine(newMember.user) },
        { name: "Ajoutes", value: addedRoles.map((role) => role.toString()).join(", ") || "Aucun" },
        { name: "Retires", value: removedRoles.map((role) => role.toString()).join(", ") || "Aucun" }
      ]
    });
  }

  if (oldMember.nickname !== newMember.nickname) {
    await sendLog(client, config, {
      title: "Pseudo serveur modifie",
      color: LOG_COLORS.warning,
      thumbnail: newMember.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Membre", value: userLine(newMember.user) },
        { name: "Avant", value: oldMember.nickname || oldMember.user.username, inline: true },
        { name: "Apres", value: newMember.nickname || newMember.user.username, inline: true }
      ]
    });
  }

  const oldTimeout = oldMember.communicationDisabledUntilTimestamp;
  const newTimeout = newMember.communicationDisabledUntilTimestamp;
  if (oldTimeout !== newTimeout) {
    await sendLog(client, config, {
      title: newTimeout ? "Timeout applique" : "Timeout retire",
      color: newTimeout ? LOG_COLORS.danger : LOG_COLORS.success,
      thumbnail: newMember.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Membre", value: userLine(newMember.user) },
        { name: "Jusqu'a", value: newTimeout ? `<t:${Math.floor(newTimeout / 1000)}:F>` : "Plus de timeout" }
      ]
    });
  }
});

client.on(Events.MessageDelete, async (message) => {
  if (!message.guild || message.author?.bot) return;

  const executor = await fetchAuditExecutor(message.guild, AuditLogEvent.MessageDelete, message.author?.id);
  const attachments = message.attachments?.map((attachment) => attachment.url).join("\n");

  await sendLog(client, config, {
    title: "Message supprime",
    color: LOG_COLORS.danger,
    author: {
      name: message.author ? message.author.tag : "Auteur inconnu",
      iconURL: message.author?.displayAvatarURL({ size: 128 })
    },
    fields: [
      { name: "Auteur", value: message.author ? userLine(message.author) : "Inconnu" },
      { name: "Salon", value: channelLine(message.channel) },
      { name: "Supprime par", value: executor ? userLine(executor) : "Inconnu ou suppression par l'auteur" },
      { name: "Contenu", value: cut(message.content || "Message non cache ou sans texte") },
      { name: "Pieces jointes", value: cut(attachments || "Aucune") }
    ]
  });
});

client.on(Events.MessageBulkDelete, async (messages, channel) => {
  if (!channel.guild) return;
  const executor = await fetchAuditExecutor(channel.guild, AuditLogEvent.MessageBulkDelete);

  await sendLog(client, config, {
    title: "Messages supprimes en masse",
    color: LOG_COLORS.danger,
    fields: [
      { name: "Salon", value: channelLine(channel) },
      { name: "Nombre", value: String(messages.size), inline: true },
      { name: "Supprime par", value: executor ? userLine(executor) : "Inconnu" }
    ]
  });
});

client.on(Events.MessageUpdate, async (oldMessage, newMessage) => {
  if (!newMessage.guild || newMessage.author?.bot) return;
  if (oldMessage.content === newMessage.content) return;

  await sendLog(client, config, {
    title: "Message modifie",
    color: LOG_COLORS.warning,
    author: {
      name: newMessage.author.tag,
      iconURL: newMessage.author.displayAvatarURL({ size: 128 })
    },
    fields: [
      { name: "Auteur", value: userLine(newMessage.author) },
      { name: "Salon", value: channelLine(newMessage.channel) },
      { name: "Avant", value: cut(oldMessage.content || "Message non cache") },
      { name: "Apres", value: cut(newMessage.content || "Aucun texte") },
      { name: "Lien", value: `[Aller au message](${newMessage.url})` }
    ]
  });
});

client.on(Events.GuildBanAdd, async (ban) => {
  const executor = await fetchAuditExecutor(ban.guild, AuditLogEvent.MemberBanAdd, ban.user.id);

  await sendLog(client, config, {
    title: "Membre banni",
    color: LOG_COLORS.danger,
    thumbnail: ban.user.displayAvatarURL({ size: 128 }),
    fields: [
      { name: "Membre", value: userLine(ban.user) },
      { name: "Banni par", value: executor ? userLine(executor) : "Inconnu" },
      { name: "Raison", value: ban.reason || "Aucune raison indiquee" }
    ]
  });
});

client.on(Events.GuildBanRemove, async (ban) => {
  const executor = await fetchAuditExecutor(ban.guild, AuditLogEvent.MemberBanRemove, ban.user.id);

  await sendLog(client, config, {
    title: "Membre debanni",
    color: LOG_COLORS.success,
    thumbnail: ban.user.displayAvatarURL({ size: 128 }),
    fields: [
      { name: "Membre", value: userLine(ban.user) },
      { name: "Debanni par", value: executor ? userLine(executor) : "Inconnu" }
    ]
  });
});

client.on(Events.ChannelCreate, async (channel) => {
  if (!channel.guild) return;
  const executor = await fetchAuditExecutor(channel.guild, AuditLogEvent.ChannelCreate, channel.id);

  await sendLog(client, config, {
    title: "Salon cree",
    color: LOG_COLORS.success,
    fields: [
      { name: "Salon", value: channelLine(channel) },
      { name: "Type", value: String(channel.type), inline: true },
      { name: "Cree par", value: executor ? userLine(executor) : "Inconnu" }
    ]
  });
});

client.on(Events.ChannelDelete, async (channel) => {
  if (!channel.guild) return;
  const executor = await fetchAuditExecutor(channel.guild, AuditLogEvent.ChannelDelete, channel.id);

  await sendLog(client, config, {
    title: "Salon supprime",
    color: LOG_COLORS.danger,
    fields: [
      { name: "Salon", value: `${channel.name || "sans-nom"}\nID: ${channel.id}` },
      { name: "Type", value: String(channel.type), inline: true },
      { name: "Supprime par", value: executor ? userLine(executor) : "Inconnu" }
    ]
  });
});

client.on(Events.ChannelUpdate, async (oldChannel, newChannel) => {
  if (!newChannel.guild) return;

  const fields = [
    { name: "Salon", value: channelLine(newChannel) }
  ];

  addChange(fields, "Nom", oldChannel.name, newChannel.name);
  addChange(fields, "Sujet", oldChannel.topic, newChannel.topic, false);
  addChange(fields, "NSFW", boolText(oldChannel.nsfw), boolText(newChannel.nsfw));
  addChange(fields, "Slowmode", `${oldChannel.rateLimitPerUser || 0}s`, `${newChannel.rateLimitPerUser || 0}s`);
  addChange(fields, "Categorie", oldChannel.parent?.name, newChannel.parent?.name);

  if (fields.length === 1) return;

  const executor = await fetchAuditExecutor(newChannel.guild, AuditLogEvent.ChannelUpdate, newChannel.id);
  fields.push({ name: "Modifie par", value: executor ? userLine(executor) : "Inconnu" });

  await sendLog(client, config, {
    title: "Salon modifie",
    color: LOG_COLORS.warning,
    fields
  });
});

client.on(Events.RoleCreate, async (role) => {
  const executor = await fetchAuditExecutor(role.guild, AuditLogEvent.RoleCreate, role.id);

  await sendLog(client, config, {
    title: "Role cree",
    color: LOG_COLORS.success,
    fields: [
      { name: "Role", value: roleLine(role) },
      { name: "Cree par", value: executor ? userLine(executor) : "Inconnu" }
    ]
  });
});

client.on(Events.RoleDelete, async (role) => {
  const executor = await fetchAuditExecutor(role.guild, AuditLogEvent.RoleDelete, role.id);

  await sendLog(client, config, {
    title: "Role supprime",
    color: LOG_COLORS.danger,
    fields: [
      { name: "Role", value: `${role.name}\nID: ${role.id}` },
      { name: "Supprime par", value: executor ? userLine(executor) : "Inconnu" }
    ]
  });
});

client.on(Events.RoleUpdate, async (oldRole, newRole) => {
  const fields = [
    { name: "Role", value: roleLine(newRole) }
  ];

  addChange(fields, "Nom", oldRole.name, newRole.name);
  addChange(fields, "Couleur", oldRole.hexColor, newRole.hexColor);
  addChange(fields, "Mentionnable", boolText(oldRole.mentionable), boolText(newRole.mentionable));
  addChange(fields, "Affiche separement", boolText(oldRole.hoist), boolText(newRole.hoist));

  if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) {
    fields.push({
      name: "Permissions",
      value: "Les permissions du role ont ete modifiees.",
      inline: false
    });
  }

  if (fields.length === 1) return;

  const executor = await fetchAuditExecutor(newRole.guild, AuditLogEvent.RoleUpdate, newRole.id);
  fields.push({ name: "Modifie par", value: executor ? userLine(executor) : "Inconnu" });

  await sendLog(client, config, {
    title: "Role modifie",
    color: LOG_COLORS.warning,
    fields
  });
});

client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
  const oldChannel = oldState.channel;
  const newChannel = newState.channel;

  if (oldChannel?.id === newChannel?.id) return;

  const title = !oldChannel ? "Vocal rejoint" : !newChannel ? "Vocal quitte" : "Vocal deplace";
  const color = !oldChannel ? LOG_COLORS.success : !newChannel ? LOG_COLORS.warning : LOG_COLORS.info;
  const fields = [
    { name: "Membre", value: userLine(newState.member.user) }
  ];

  if (!oldChannel || !newChannel) {
    fields.push({ name: "Salon", value: channelLine(newChannel || oldChannel) });
  } else {
    fields.push(
      { name: "Avant", value: channelLine(oldChannel), inline: true },
      { name: "Apres", value: channelLine(newChannel), inline: true }
    );
  }

  await sendLog(client, config, {
    title,
    color,
    thumbnail: newState.member.user.displayAvatarURL({ size: 128 }),
    fields
  });
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton() && interaction.customId.startsWith("poll:")) {
    const [, messageId, choiceIndexText] = interaction.customId.split(":");
    const choiceIndex = Number(choiceIndexText);
    const poll = votePoll(messageId, interaction.user.id, choiceIndex);

    if (!poll) {
      await interaction.reply({ content: "Ce sondage est termine ou introuvable.", flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.message.edit({
      embeds: [buildPollEmbed(poll)],
      components: buildPollButtons(poll)
    });

    await interaction.reply({
      content: `Vote enregistre: ${poll.choices[choiceIndex]}`,
      flags: MessageFlags.Ephemeral
    });
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction, client, config);
    await sendLog(client, config, {
      title: "Commande utilisee",
      color: LOG_COLORS.neutral,
      thumbnail: interaction.user.displayAvatarURL({ size: 128 }),
      fields: [
        { name: "Commande", value: `/${interaction.commandName}`, inline: true },
        { name: "Utilisateur", value: userLine(interaction.user) },
        { name: "Salon", value: interaction.channel ? channelLine(interaction.channel) : "Inconnu" }
      ]
    });
  } catch (error) {
    console.error(error);

    const payload = {
      content: "Une erreur est survenue pendant cette commande.",
      flags: MessageFlags.Ephemeral
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(() => null);
    } else {
      await interaction.reply(payload).catch(() => null);
    }
  }
});

client.login(config.token);
