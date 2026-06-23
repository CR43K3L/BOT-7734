const { REST, Routes } = require("discord.js");
const { getConfig } = require("./config");
const commands = require("./commands");

const config = getConfig();
const rest = new REST({ version: "10" }).setToken(config.token);

async function main() {
  const body = commands.map((command) => command.data.toJSON());

  console.log(`Deploiement de ${body.length} commande(s)...`);

  await rest.put(
    Routes.applicationGuildCommands(config.clientId, config.guildId),
    { body }
  );

  console.log("Commandes deployees sur le serveur.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
