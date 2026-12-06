module.exports = {
  networks: {
    // Ganache CLI:      npm run ganache   (port 8545, chain id 1337)
    // Ganache desktop:  change port to 7545
    development: {
      host: "127.0.0.1",
      port: 8545,
      network_id: "*",
    },
  },
  compilers: {
    solc: {
      version: "0.8.21",
      settings: {
        optimizer: { enabled: true, runs: 200 },
        evmVersion: "paris",
      },
    },
  },
};
