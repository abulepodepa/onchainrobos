/* NeonPunky — mint UI (no build step, ethers UMD from vendor) */
(function () {
  const C = window.CONFIG;
  const ABI = [
    "function totalSupply() view returns (uint256)",
    "function price() view returns (uint256)",
    "function MAX_SUPPLY() view returns (uint256)",
    "function balanceOf(address) view returns (uint256)",
    "function mint(uint256 count) payable",
  ];

  let provider, signer, account, contract;

  const $ = (id) => document.getElementById(id);
  const short = (a) => (a ? a.slice(0, 6) + "…" + a.slice(-4) : "");
  const fmt = (wei, d = 6) => (Number(ethers.formatEther(wei)).toFixed(d)).replace(/0+$/, "").replace(/\.$/, "");

  function setStatus(msg, kind) {
    const el = $("status");
    if (!el) return;
    el.textContent = msg || "";
    el.dataset.kind = kind || "";
  }

  async function ensureChain() {
    const hex = "0x" + C.CHAIN_ID.toString(16);
    try {
      await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
    } catch (e) {
      if (e.code === 4902 || /Unrecognized chain/i.test(e.message || "")) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: hex,
            chainName: C.CHAIN_NAME,
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: [C.RPC],
            blockExplorerUrls: [C.EXPLORER],
          }],
        });
      } else {
        throw e;
      }
    }
  }

  async function connect() {
    if (!window.ethereum) {
      setStatus("No wallet found. Install MetaMask or open this page in a wallet browser.", "err");
      return;
    }
    try {
      await ensureChain();
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      account = accounts[0];
      provider = new ethers.BrowserProvider(window.ethereum, "any");
      signer = await provider.getSigner();
      window.ethereum.on?.("accountsChanged", () => location.reload());
      window.ethereum.on?.("chainChanged", () => location.reload());
      const btn = $("connect");
      if (btn) btn.textContent = short(account);
      setStatus("Connected on " + C.CHAIN_NAME, "ok");
      await refresh();
    } catch (e) {
      setStatus((e && (e.shortMessage || e.message)) || "Connection rejected", "err");
    }
  }

  async function readContract() {
    if (!C.CONTRACT) return null;
    provider = provider || new ethers.JsonRpcProvider(C.RPC, C.CHAIN_ID, { staticNetwork: true });
    return new ethers.Contract(C.CONTRACT, ABI, signer || provider);
  }

  async function refresh() {
    const supplyEl = $("supply");
    const priceEl = $("price");
    if (priceEl) priceEl.textContent = C.PRICE + " ETH";
    if (supplyEl) supplyEl.textContent = "—";

    const c = await readContract();
    if (!c) {
      if (supplyEl) supplyEl.textContent = "not deployed";
      updateQuote();
      return;
    }
    try {
      const [supply, price] = await Promise.all([c.totalSupply(), c.price()]);
      if (supplyEl) supplyEl.textContent = Number(supply).toLocaleString() + " / " + C.MAX_SUPPLY.toLocaleString();
      if (priceEl) priceEl.textContent = fmt(price) + " ETH";
      if (account) {
        const bal = await c.balanceOf(account);
        const mine = $("mine");
        if (mine) mine.textContent = Number(bal).toLocaleString();
      }
    } catch (e) {
      if (supplyEl) supplyEl.textContent = "read error";
    }
    updateQuote();
  }

  function count() {
    const el = $("count");
    const n = Math.max(1, Math.min(C.MAX_PER_TX, parseInt(el?.value || "1", 10) || 1));
    if (el) el.value = n;
    return n;
  }

  function updateQuote() {
    const q = $("quote");
    if (!q) return;
    const total = (parseFloat(C.PRICE) * count()).toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
    q.textContent = total + " ETH for " + count() + " robo" + (count() > 1 ? "s" : "");
  }

  async function mint() {
    if (!C.CONTRACT) {
      setStatus("Contract is not deployed yet — minting opens right after deploy.", "err");
      return;
    }
    if (!signer) {
      await connect();
      if (!signer) return;
    }
    const n = count();
    const btn = $("mintBtn");
    try {
      btn.disabled = true;
      btn.textContent = "Confirm in wallet…";
      const c = new ethers.Contract(C.CONTRACT, ABI, signer);
      const price = await c.price();
      const tx = await c.mint(n, { value: price * BigInt(n) });
      setStatus("Transaction sent: " + short(tx.hash), "ok");
      btn.textContent = "Mining…";
      await tx.wait();
      setStatus("Minted " + n + " Onchain Robos. Transaction " + short(tx.hash), "ok");
      await refresh();
    } catch (e) {
      setStatus((e && (e.shortMessage || e.reason || e.message)) || "Mint failed", "err");
    } finally {
      btn.disabled = false;
      btn.textContent = "MINT";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("connect")?.addEventListener("click", connect);
    $("mintBtn")?.addEventListener("click", mint);
    $("count")?.addEventListener("input", updateQuote);
    $("plus")?.addEventListener("click", () => { const el = $("count"); el.value = Math.min(C.MAX_PER_TX, count() + 1); updateQuote(); });
    $("minus")?.addEventListener("click", () => { const el = $("count"); el.value = Math.max(1, count() - 1); updateQuote(); });
    document.querySelectorAll("[data-max]").forEach((b) => b.addEventListener("click", () => { $("count").value = C.MAX_PER_TX; updateQuote(); }));
    refresh();
  });
})();
