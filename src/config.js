require("dotenv").config();

const required = ["DISCORD_TOKEN", "CLIENT_ID", "GUILD_ID"];

function getConfig() {
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Variables .env manquantes: ${missing.join(", ")}`);
  }

  return {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    guildId: process.env.GUILD_ID,
    welcomeChannelId: process.env.WELCOME_CHANNEL_ID || null,
    logChannelId: process.env.LOG_CHANNEL_ID || null,
    ticketCategoryId: process.env.TICKET_CATEGORY_ID || null,
    memberRoleId: process.env.MEMBER_ROLE_ID || null,
    modoRoleId: process.env.MODO_ROLE_ID || null
  };
}

module.exports = { getConfig };
