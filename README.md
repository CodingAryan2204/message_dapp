# Message DApp – Ethereum Sepolia

**A public noticeboard that no one owns.** There's one message pinned here. Anyone in the world can read it, and anyone can replace it with their own. It isn't stored by a company: it's kept on the Ethereum blockchain, a shared record copied across thousands of computers, so nobody can secretly edit or delete it.

In technical terms: a decentralised app (DApp) that stores one public message in a Solidity smart contract on the Ethereum Sepolia testnet. The page explains every technical term in plain language, so people new to blockchain can use it too.

**Live app:** https://message-dapp-aryan-3daf.vercel.app/

![Screenshot of the Message DApp](docs/screenshot.png)

## How to use it

**Reading the message** needs nothing: open the app and the current message loads automatically. Click **Refresh** to check for a newer one.

**Posting a new message** needs a free crypto wallet:

1. Install the [MetaMask](https://metamask.io/download/) browser extension.
2. Click **Connect wallet (MetaMask)**. If MetaMask is on another network, the app shows a **Switch to Sepolia** button.
3. Get free test ETH from a [Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) to pay the small network fee (gas).
4. Type a message, click **Post message**, and click **Confirm** in MetaMask. The app tells you when it's being saved and when it's done.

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
