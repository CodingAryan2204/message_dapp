import { ethers } from "ethers";
import { useState } from "react";

const CONTRACT_ADDRESS = "0x7a20499Bf43500B9C32F5a6cbDa7335013Fe124e";

const ABI = [
  {
    "inputs": [],
    "name": "getMessage",
    "outputs": [{ "internalType": "string", "name": "", "type": "string" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "x", "type": "string" }],
    "name": "setMessage",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

function App() {
  const [account, setAccount] = useState("");
  const [message, setMessage] = useState("");
  const [storedMessage, setStoredMessage] = useState("");

  /* ------------------ FORCE SEPOLIA ------------------ */
  async function switchToSepolia() {
    const sepoliaChainId = "0xaa36a7"; // 11155111

    const currentChainId = await window.ethereum.request({
      method: "eth_chainId",
    });

    if (currentChainId !== sepoliaChainId) {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: sepoliaChainId }],
      });
    }
  }

  /* ------------------ CONNECT WALLET ------------------ */
  async function connectWallet() {
    if (!window.ethereum) {
      alert("MetaMask not installed");
      return;
    }

    await switchToSepolia();

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });

    setAccount(accounts[0]);
  }

  /* ------------------ GET CONTRACT ------------------ */
  async function getContract() {
    await switchToSepolia();

    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();

    return new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
  }

  /* ------------------ SET MESSAGE ------------------ */
  async function setMessageOnChain() {
    try {
      const contract = await getContract();
      const tx = await contract.setMessage(message);
      await tx.wait();
      alert("Message set successfully!");
    } catch (err) {
      console.error(err);
      alert("Transaction failed");
    }
  }

  /* ------------------ GET MESSAGE ------------------ */
  async function getMessageFromChain() {
    try {
      const contract = await getContract();
      const msg = await contract.getMessage();
      setStoredMessage(msg);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch message");
    }
  }

  return (
    <div style={{ padding: "20px" }}>
      <h2>Message DApp (Sepolia)</h2>

      <button onClick={connectWallet}>Connect MetaMask</button>
      <p><b>Account:</b> {account}</p>

      <hr />

      <input
        type="text"
        placeholder="Enter message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <br /><br />

      <button onClick={setMessageOnChain}>Set Message</button>
      <button onClick={getMessageFromChain}>Get Message</button>

      <p><b>Stored Message:</b> {storedMessage}</p>
    </div>
  );
}

export default App;
