# Introduction

This is a simple DAO Proxy Contract registration, from Watson Lewis-Rodriguez at Arthur Labs to build out a simple and easy way to register for a DAO.

I am not a lawyer, this is not here to fulfill or serve any mainnet DAO registrations. Although there was a 31 test summary (as seen inside of test.js), this should not be used in production without consultation from your organization, partners, and attorneys.

This is simply a tool to easily register and deploy your own smart contract for your DAO.

# Technicals

This is a smart contract repository that holds; 1. A Solidity contract inside of `src/ProxcyContract.sol` that you can deploy immediately, and all future Solidity contracts or addresses tied to your DAO, 2. A script to deploy it (WARNING: Although this worked for me just fine for my specific usecase, you may need to modify this appropriately, I may get to that in the near future if I am available to), 3. A `/test.js` file that handles security testing, and 4. A deploy and broadcast `forge` command.

## Deploying your smart contract

Before running any tests, you need to deploy your smart contract, that can be done with this command:

```
forge script script/ProxyScript.sol:ProxyScript \
  --rpc-url $SEPOLIA_RPC_URL \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY
```
