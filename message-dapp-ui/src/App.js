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

// Plain-language explanations of the technical words on this page.
const GLOSSARY = [
  {
    term: "Blockchain",
    meaning:
      "A shared record kept on thousands of computers around the world instead of on one company's server. Everyone has a copy, so nobody can secretly change or delete what's in it.",
  },
  {
    term: "Ethereum",
    meaning:
      "One of the biggest blockchains. Besides sending money, it can run small programs called smart contracts.",
  },
  {
    term: "Smart contract",
    meaning:
      "A small program stored on the blockchain that always follows its own rules. The one behind this page does just two things: remember a message, and show it to anyone who asks.",
  },
  {
    term: "Solidity",
    meaning: "The programming language the smart contract is written in.",
  },
  {
    term: "Sepolia (testnet)",
    meaning:
      "A practice copy of Ethereum. It works the same way but uses free play money, so trying things out costs nothing.",
  },
  {
    term: "Wallet (MetaMask)",
    meaning:
      "A free browser extension that holds your blockchain account. You use it to approve actions, a bit like signing your name. Websites never see your password or secret phrase.",
  },
  {
    term: "Transaction",
    meaning:
      "A request to change something on the blockchain, like posting a new message. You approve it in your wallet and the network saves it within a few seconds.",
  },
  {
    term: "Gas and test ETH",
    meaning:
      "Every change to the blockchain has a small fee called gas, paid in ETH (Ethereum's currency). On Sepolia, ETH is free test money you can get from a \"faucet\" website.",
  },
  {
    term: "DApp",
    meaning:
      "Short for decentralised app: a website whose data lives on a blockchain instead of a company's server.",
  },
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
    return "You clicked Cancel in MetaMask, so nothing was sent. You can try again any time.";
  }
  if (err?.code === "INSUFFICIENT_FUNDS") {
    return "Your wallet doesn't have enough test ETH to pay the small network fee. Get some for free from a faucet (see step 3 of the step-by-step guide below).";
  }
  return err?.shortMessage || err?.message || "Something went wrong. Please try again.";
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
            See the public receipt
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
    setReadStatus({ type: "pending", text: "Loading the latest message…" });
    try {
      const msg = await readMessageFromChain();
      setStoredMessage(msg);
      setReadStatus(null);
    } catch (err) {
      console.error(err);
      setReadStatus({
        type: "error",
        text: "Couldn't load the message right now. Check your internet connection and try again.",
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
    setWriteStatus({
      type: "pending",
      text: "A MetaMask window should open. Choose your account and click Connect.",
    });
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
    setWriteStatus({
      type: "pending",
      text: "A MetaMask window should open. Click Switch network to approve.",
    });
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
      setWriteStatus({
        type: "success",
        text: "Done. You're on Sepolia, the free practice network.",
      });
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
          setWriteStatus({
            type: "success",
            text: "Done. Sepolia was added to MetaMask and selected.",
          });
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
      setWriteStatus({
        type: "pending",
        text: "A MetaMask window should open. Check the small test fee and click Confirm.",
      });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      const tx = await contract.setMessage(newMessage);
      setWriteStatus({
        type: "pending",
        text: "Sent! The network is saving your message. This usually takes 10–30 seconds.",
        link: `${ETHERSCAN_URL}/tx/${tx.hash}`,
      });

      await tx.wait();
      setWriteStatus({
        type: "success",
        text: "Done! Your message is saved on the blockchain and everyone can see it now.",
        link: `${ETHERSCAN_URL}/tx/${tx.hash}`,
      });
      setNewMessage("");
      loadMessage();
    } catch (err) {
      console.error(err);
      setWriteStatus({ type: "error", text: `Your message wasn't posted. ${friendlyError(err)}` });
    } finally {
      setBusy(false);
    }
  }

  /* ---- What the "Post your own message" card shows ---- */
  function renderWalletArea() {
    if (!hasWallet) {
      return (
        <p className="note">
          To post a message you need a free crypto wallet: a browser extension
          that lets you approve actions, like a digital signature.{" "}
          <a href={METAMASK_URL} target="_blank" rel="noreferrer">
            Install MetaMask
          </a>{" "}
          to send a message. You don't need one just to read.
        </p>
      );
    }

    if (!account) {
      return (
        <>
          <p className="note">
            First connect your wallet. This only shares your public account
            address, never your password or secret phrase.
          </p>
          <button className="btn btn-primary" onClick={connectWallet}>
            Connect wallet (MetaMask)
          </button>
        </>
      );
    }

    if (!onSepolia) {
      return (
        <div className="note note-warning">
          <p>
            Your wallet is on a different network. This page uses{" "}
            <strong>Sepolia</strong>, a free practice network, so nothing costs
            real money.
          </p>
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
          {busy ? "Posting…" : "Post message"}
        </button>
      </form>
    );
  }

  return (
    <main className="page">
      {/* -------- Intro in plain words -------- */}
      <header className="card hero">
        <p className="eyebrow">Message DApp</p>
        <h1>A public noticeboard that no one owns</h1>
        <p className="lead">
          There's one message pinned here. Anyone in the world can read it, and
          anyone can replace it with their own. It isn't stored by a company:
          it's kept on the <strong>Ethereum blockchain</strong>, a shared record
          copied across thousands of computers, so nobody can secretly edit or
          delete it.
        </p>
        <p className="small">
          New to this? Words like <em>blockchain</em> and <em>wallet</em> are
          explained in <a href="#glossary">Words you might not know</a> below.
        </p>
      </header>

      {/* -------- Current message (no wallet needed) -------- */}
      <section className="card">
        <h2>The message right now</h2>
        <blockquote className="message">
          {storedMessage === null
            ? "…"
            : storedMessage || <em>No message has been posted yet.</em>}
        </blockquote>
        <button className="btn" onClick={loadMessage}>
          Refresh
        </button>
        <Status status={readStatus} />
      </section>

      {/* -------- Send a message (needs MetaMask) -------- */}
      <section className="card">
        <div className="card-header">
          <h2>Post your own message</h2>
          {account && (
            <span className="account" title={`Your wallet address: ${account}`}>
              {shortenAddress(account)}
            </span>
          )}
        </div>
        {renderWalletArea()}
        <Status status={writeStatus} />
      </section>

      {/* -------- How it works -------- */}
      <section className="card">
        <h2>How it works</h2>
        <ol className="flow">
          <li>
            <strong>You write a message</strong> and click Post message.
          </li>
          <li>
            <strong>Your wallet asks you to approve it</strong>, like signing
            your name. This proves the message really came from you.
          </li>
          <li>
            <strong>The network saves it</strong> in a few seconds. A small
            program on the blockchain (a <em>smart contract</em>) swaps the old
            message for yours, and everyone sees the new one.
          </li>
        </ol>
        <p className="small">
          Every change is public and permanent: the history of every message
          ever posted stays visible to anyone.
        </p>
      </section>

      {/* -------- Step-by-step guide -------- */}
      <section className="card">
        <h2>First time? Step-by-step guide</h2>
        <p className="small">
          This page runs on <strong>Sepolia</strong>, a practice version of
          Ethereum that uses free test money, so trying it costs nothing.
        </p>
        <ol className="steps">
          <li>
            <strong>Install a wallet.</strong> Add the free{" "}
            <a href={METAMASK_URL} target="_blank" rel="noreferrer">
              MetaMask
            </a>{" "}
            extension to your browser and follow its setup.
          </li>
          <li>
            <strong>Switch to the practice network.</strong> Click Connect
            wallet above. If MetaMask is on another network, this page shows a
            Switch to Sepolia button.
          </li>
          <li>
            <strong>Get free test money.</strong> Posting needs a tiny fee (called{" "}
            <em>gas</em>). Get free Sepolia ETH from a{" "}
            <a href={FAUCET_URL} target="_blank" rel="noreferrer">
              faucet
            </a>
            , a website that gives out test money.
          </li>
          <li>
            <strong>Post.</strong> Type your message, click Post message, and
            click Confirm in the MetaMask window.
          </li>
        </ol>
        <p className="note note-safety">
          <strong>Stay safe:</strong> never type your MetaMask secret recovery
          phrase into any website. This page will never ask for it.
        </p>
      </section>

      {/* -------- Glossary -------- */}
      <section className="card" id="glossary">
        <h2>Words you might not know</h2>
        <dl className="glossary">
          {GLOSSARY.map(({ term, meaning }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* -------- For developers -------- */}
      <footer className="card footer">
        <h2>Built with</h2>
        <p className="tech">
          <span>Solidity</span>
          <span>Hardhat</span>
          <span>React</span>
          <span>ethers.js</span>
          <span>Vercel</span>
        </p>
        <p className="small">
          See the smart contract and every message ever posted on a public
          blockchain explorer:
        </p>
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
      </footer>
    </main>
  );
}

export default App;
