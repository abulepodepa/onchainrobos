/* Onchain Robos — site config */
window.CONFIG = {
  CHAIN_ID: 4663,
  CHAIN_NAME: "Robinhood Chain",
  RPC: "https://rpc.mainnet.chain.robinhood.com",
  EXPLORER: "https://robin.etherscan.io",
  CONTRACT: "",                       /* filled after deploy */
  PRICE: "0.000173",                 /* ETH ≈ $0.25 at deploy time */
  PRICE_STEP: "0.000173",            /* +$0.25 worth per batch */
  BATCH_SIZE: 500,
  MAX_SUPPLY: 5555,
  MAX_PER_TX: 100,
  OPENSEA: "",                        /* filled once listed */
  IMG_BASE: "https://abulepodepa.github.io/onchainrobos/img/tokens",
  METADATA: "https://abulepodepa.github.io/onchainrobos/metadata/",
  SITE: "https://onchain-robos.vercel.app",
};
