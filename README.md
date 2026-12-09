# Message DApp – Ethereum Sepolia

A tiny decentralised app (DApp) that stores **one public message** on the **Ethereum Sepolia testnet** using a Solidity smart contract. Anyone can read the message, and anyone with a wallet can replace it.

**Live app:** https://message-dapp-aryan-3daf.vercel.app/

![Screenshot of the Message DApp](docs/screenshot.png)

## How to use it

**Reading the message** needs nothing: open the app and the current message loads automatically. Click **Get Message** to refresh it.

**Writing a new message** needs a wallet:

1. Install the [MetaMask](https://metamask.io/download/) browser extension.
2. Switch MetaMask to the **Sepolia** test network. If you're on another network, the app shows a **Switch to Sepolia** button.
3. Get free test ETH from a [Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) to pay the gas fee.
4. Click **Connect MetaMask**.
5. Type a message, click **Set Message**, and confirm in MetaMask. The app shows when the transaction is pending and when it's confirmed.

Test ETH has no real value, so trying it costs nothing.

## Tech used

| Part | Tool |
| --- | --- |
| Smart contract | [Solidity](https://soliditylang.org/) |
| Compile and deploy | [Hardhat](https://hardhat.org/) |
| Front end | [React](https://react.dev/) (Create React App) |
| Talking to Ethereum | [ethers.js](https://docs.ethers.org/v6/) v6 |
| Hosting | [Vercel](https://vercel.com/) |

## The contract

- **Network:** Ethereum Sepolia testnet (chain ID 11155111)
- **Address:** `0x7a20499Bf43500B9C32F5a6cbDa7335013Fe124e`
- **View it on:** [Etherscan](https://sepolia.etherscan.io/address/0x7a20499Bf43500B9C32F5a6cbDa7335013Fe124e) or [Blockscout](https://eth-sepolia.blockscout.com/address/0x7a20499Bf43500B9C32F5a6cbDa7335013Fe124e) (lighter and often faster)
- **Source:** [`message-dapp/contracts/message.sol`](message-dapp/contracts/message.sol)

It has two functions:

- `getMessage()` returns the stored message. It's free to call because it only reads.
- `setMessage(string)` replaces the message. It's a transaction, so it costs a little gas.

## How the app reads without a wallet

Reading uses a free public Sepolia server (`ethereum-sepolia-rpc.publicnode.com`, with `sepolia.gateway.tenderly.co` as a backup) through an ethers.js `JsonRpcProvider`. Writing goes through MetaMask with a `BrowserProvider`, because changing data on the blockchain must be signed by a wallet.

## Project structure

```
message-dapp/       Hardhat project: Solidity contract and deploy script
message-dapp-ui/    React front end (what Vercel hosts)
docs/               Screenshot for this README
```

## Run it on your computer

You need [Node.js](https://nodejs.org/) installed.

```bash
cd message-dapp-ui
npm install
npm start
```

Then open http://localhost:3000.

## Deploying

The app is on Vercel with **Root Directory** set to `message-dapp-ui`. Every push to the `main` branch on GitHub redeploys it automatically.
