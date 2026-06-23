const ping = require("./ping");
const server = require("./server");
const say = require("./say");
const kick = require("./kick");
const ban = require("./ban");
const clear = require("./clear");
const ticket = require("./ticket");
const close = require("./close");
const poll = require("./poll");
const pollclose = require("./pollclose");

module.exports = [
  ping,
  server,
  say,
  kick,
  ban,
  clear,
  ticket,
  close,
  poll,
  pollclose
];
