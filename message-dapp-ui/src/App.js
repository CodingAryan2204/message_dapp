import { ethers } from "ethers";
import { useCallback, useEffect, useState } from "react";
import "./App.css";

/* ------------------ SETTINGS ------------------ */
// Where our Message contract lives on Sepolia.
const CONTRACT_ADDRESS = "0x7a20499Bf43500B9C32F5a6cbDa7335013Fe124e";

const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111 written in hexadecimal

// Free public Sepolia servers used for READING the message.
// No wallet needed. If the first one is down, we try the next.
const PUBLIC_RPC_URLS = [
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://sepolia.gateway.tenderly.co",
];

const ETHERSCAN_URL = "https://sepolia.etherscan.io";
const BLOCKSCOUT_URL = "https://eth-sepolia.blockscout.com"; // lighter, faster explorer
const GITHUB_URL = "https://github.com/CodingAryan2204/message_dapp";
const FAUCET_URL = "https://cloud.google.com/application/web3/faucet/ethereum/sepolia";
const METAMASK_URL = "https://metamask.io/download/";

// The ABI tells ethers.js which functions the contract has.
const ABI = [
  "function getMessage() view returns (string)",
  "function setMessage(string x)",
];

/* ------------------ HELPERS ------------------ */
// 0x1234567890abcdef... -> 0x1234…cdef
function shortenAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

// Read the message using a public server (read-only, no MetaMask).
async function readMessageFromChain() {
  let lastError;
  for (const url of PUBLIC_RPC_URLS) {
    try {
      const provider = new ethers.JsonRpcProvider(url, 11155111, {
        staticNetwork: true,
      });
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
      return await contract.getMessage();
    } catch (err) {
      lastError = err; // remember the error and try the next server
    }
  }
  throw lastError;
}

// Turn a technical error into a sentence a person can understand.
function friendlyError(err) {
  if (err?.code === "ACTION_REJECTED" || err?.code === 4001) {
    return "You cancelled the request in MetaMask.";
  }
  if (err?.code === "INSUFFICIENT_FUNDS") {
    return "Not enough Sepolia ETH to pay the gas fee. Get some free test ETH from a faucet.";
  }
  return err?.shortMessage || err?.message || "Something went wrong.";
}

/* ------------------ STATUS BOX ------------------ */
// type: "info" | "pending" | "success" | "error"
function Status({ status }) {
  if (!status) return null;
  return (
    <p className={`status status-${status.type}`} role="status">
      {status.text}
      {status.link && (
        <>
          {" "}
          <a href={status.link} target="_blank" rel="noreferrer">
            View on Etherscan
          </a>
        </>
      )}
    </p>
  );
}

/* ------------------ THE APP ------------------ */
function App() {
  // Is MetaMask (or another wallet) in this browser?
  const hasWallet = typeof window !== "undefined" && !!window.ethereum;

  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [storedMessage, setStoredMessage] = useState(null);
  const [readStatus, setReadStatus] = useState(null);
  const [writeStatus, setWriteStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const onSepolia = chainId === SEPOLIA_CHAIN_ID;

  /* ---- Read the stored message (works for everyone) ---- */
  const loadMessage = useCallback(async () => {
    setReadStatus({ type: "pending", text: "Reading the message from Sepolia…" });
    try {
      const msg = await readMessageFromChain();
      setStoredMessage(msg);
      setReadStatus(null);
    } catch (err) {
      console.error(err);
      setReadStatus({
        type: "error",
        text: "Couldn't reach the Sepolia network. Please try again in a moment.",
      });
    }
  }, []);

  // Load the message once when the page opens.
  useEffect(() => {
    loadMessage();
  }, [loadMessage]);

  /* ---- Keep track of the wallet's account and network ---- */
  useEffect(() => {
    if (!hasWallet) return;

    // Without opening a popup, ask whether we're already connected.
    window.ethereum.request({ method: "eth_accounts" }).then((accounts) => {
      setAccount(accounts[0] || "");
    });
    window.ethereum.request({ method: "eth_chainId" }).then(setChainId);

    // Update the page when the user switches account or network in MetaMask.
    const handleAccounts = (accounts) => setAccount(accounts[0] || "");
    const handleChain = (id) => setChainId(id);
    window.ethereum.on("accountsChanged", handleAccounts);
    window.ethereum.on("chainChanged", handleChain);

    // Stop listening when the component goes away.
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccounts);
      window.ethereum.removeListener("chainChanged", handleChain);
    };
  }, [hasWallet]);

  /* ---- Connect MetaMask ---- */
  async function connectWallet() {
    setWriteStatus({ type: "pending", text: "Connecting… check the MetaMask popup." });
    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0] || "");
      setChainId(await window.ethereum.request({ method: "eth_chainId" }));
      setWriteStatus({ type: "success", text: "Wallet connected." });
    } catch (err) {
      setWriteStatus({ type: "error", text: friendlyError(err) });
    }
  }

  /* ---- Switch MetaMask to Sepolia ---- */
  async function switchToSepolia() {
    setWriteStatus({ type: "pending", text: "Switching network… check MetaMask." });
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
      setWriteStatus({ type: "success", text: "Switched to Sepolia." });
    } catch (err) {
      // Error 4902 means MetaMask doesn't know Sepolia yet, so we add it.
      if (err?.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: SEPOLIA_CHAIN_ID,
                chainName: "Sepolia",
                nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
                rpcUrls: [PUBLIC_RPC_URLS[0]],
                blockExplorerUrls: [ETHERSCAN_URL],
              },
            ],
          });
          setWriteStatus({ type: "success", text: "Sepolia added and selected." });
        } catch (addErr) {
          setWriteStatus({ type: "error", text: friendlyError(addErr) });
        }
      } else {
        setWriteStatus({ type: "error", text: friendlyError(err) });
      }
    }
  }

  /* ---- Write a new message (needs MetaMask) ---- */
  async function sendMessage(event) {
    event.preventDefault(); // stop the form from reloading the page

    if (!newMessage.trim()) {
      setWriteStatus({ type: "error", text: "Please type a message first." });
      return;
    }

    setBusy(true);
    try {
      setWriteStatus({ type: "pending", text: "Confirm the transaction in MetaMask…" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      const tx = await contract.setMessage(newMessage);
      setWriteStatus({
        type: "pending",
        text: "Transaction pending… waiting for Sepolia to include it (usually 10–30 seconds).",
        link: `${ETHERSCAN_URL}/tx/${tx.hash}`,
      });

      await tx.wait();
      setWriteStatus({
        type: "success",
        text: "Confirmed! Your message is now on the blockchain.",
        link: `${ETHERSCAN_URL}/tx/${tx.hash}`,
      });
      setNewMessage("");
      loadMessage();
    } catch (err) {
      console.error(err);
      setWriteStatus({ type: "error", text: `Transaction failed: ${friendlyError(err)}` });
    } finally {
      setBusy(false);
    }
  }

  /* ---- What the "Send a message" card shows ---- */
  function renderWalletArea() {
    if (!hasWallet) {
      return (
        <p className="note">
          <a href={METAMASK_URL} target="_blank" rel="noreferrer">
            Install MetaMask
          </a>{" "}
          to send a message. You can still read the current message above
          without it.
        </p>
      );
    }

    if (!account) {
      return (
        <button className="btn btn-primary" onClick={connectWallet}>
          Connect MetaMask
        </button>
      );
    }

    if (!onSepolia) {
      return (
        <div className="note note-warning">
          <p>MetaMask is on a different network. This app uses the Sepolia testnet.</p>
          <button className="btn btn-primary" onClick={switchToSepolia}>
            Switch to Sepolia
          </button>
        </div>
      );
    }

    return (
      <form className="send-form" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Type your message"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          disabled={busy}
          maxLength={280}
          aria-label="New message"
        />
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Sending…" : "Set Message"}
        </button>
      </form>
    );
  }

  return (
    <main className="page">
      {/* -------- About / How to use -------- */}
      <section className="card">
        <h1>Message DApp</h1>
        <p className="lead">
          A tiny decentralised app that stores one public message on the{" "}
          <strong>Ethereum Sepolia testnet</strong> using a Solidity smart
          contract. Anyone can read it. Anyone with a wallet can replace it.
        </p>

        <p className="tech">
          <span>Solidity</span>
          <span>Hardhat</span>
          <span>React</span>
          <span>ethers.js</span>
          <span>Vercel</span>
        </p>

        <details className="how-to" open>
          <summary>How to try it</summary>
          <ol>
            <li>
              Install the{" "}
              <a href={METAMASK_URL} target="_blank" rel="noreferrer">
                MetaMask
              </a>{" "}
              browser extension.
            </li>
            <li>Switch MetaMask to the Sepolia test network (the app can do this for you).</li>
            <li>
              Get free test ETH from a{" "}
              <a href={FAUCET_URL} target="_blank" rel="noreferrer">
                Sepolia faucet
              </a>{" "}
              to pay the gas fee.
            </li>
            <li>Click <em>Connect MetaMask</em>.</li>
            <li>Type a message, click <em>Set Message</em>, and confirm in MetaMask.</li>
          </ol>
          <p className="small">Test ETH has no real value, so trying it costs nothing.</p>
        </details>

        <p className="links">
          <a href={`${ETHERSCAN_URL}/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">
            Contract on Etherscan
          </a>
          <a href={`${BLOCKSCOUT_URL}/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">
            Contract on Blockscout
          </a>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            Source code on GitHub
          </a>
        </p>
      </section>

      {/* -------- Current message (no wallet needed) -------- */}
      <section className="card">
        <h2>Current message</h2>
        <blockquote className="message">
          {storedMessage === null
            ? "…"
            : storedMessage || <em>No message has been set yet.</em>}
        </blockquote>
        <button className="btn" onClick={loadMessage}>
          Get Message
        </button>
        <Status status={readStatus} />
      </section>

      {/* -------- Send a message (needs MetaMask) -------- */}
      <section className="card">
        <div className="card-header">
          <h2>Send a message</h2>
          {account && (
            <span className="account" title={account}>
              {shortenAddress(account)}
            </span>
          )}
        </div>
        {renderWalletArea()}
        <Status status={writeStatus} />
      </section>
    </main>
  );
}

export default App;
