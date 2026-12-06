# Clearfund: Donation Transparency System

A charity registers a fundraising purpose. Donors send ETH to a smart contract. The contract records every
donation **and** every withdrawal (with a mandatory public reason), so anyone can audit how the money moved.

```
donation-dapp/
├── blockchain/   Solidity contract + Truffle tests, deployed to Ganache
└── frontend/     Next.js + React + Tailwind dApp (ethers v6, Skiper UI motion)
```

## Why Ganache and not Hyperledger?

| | Ethereum + Ganache (used) | Hyperledger Fabric |
|---|---|---|
| Who can read the ledger | Anyone | Only approved network members |
| Contract language | Solidity | Go / JavaScript chaincode |
| Setup | One npm command | Docker, CAs, peers, orderers, channels |
| Fit for *public* donation transparency | ✅ The whole point | ❌ Private by design |

Hyperledger is built for private business networks where outsiders shouldn't see data. A transparency system
needs the opposite: a ledger every donor can inspect. So **Hyperledger isn't needed**.

## Smart contract: `blockchain/contracts/DonationTransparency.sol`

| Function | Who | What it does |
|---|---|---|
| `constructor(name, purpose, goal)` | charity | Registers the fundraising purpose; deployer becomes the charity |
| `donate(message)` *payable* | anyone | Records donor, amount, message, time; emits `DonationReceived` |
| `getTotalDonations()` | anyone | Total ever donated (never goes down) |
| `withdrawDonation(to, amount, reason)` | charity only | Sends ETH out, **reason required**; emits `FundsWithdrawn` |
| `getDonationHistory()` | anyone | Every donation record |
| `getWithdrawalHistory()` | anyone | Every withdrawal record |
| `getBalance()`, `getTotalWithdrawn()`, `getSummary()` | anyone | Vault balance and stats |

Safety: rejects zero donations, `onlyCharity` modifier, balance check, reentrancy guard, and
checks-effects-interactions ordering.

## Run it

Needs Node.js 18+. Use three terminals.

**1. Start Ganache** (local blockchain, chain id 1337, port 8545, 10 accounts × 1000 ETH)
```powershell
cd donation-dapp/blockchain
npm install
npm run ganache
```

**2. Test, deploy and seed**
```powershell
cd donation-dapp/blockchain
npm test            # 10 contract tests
npm run migrate     # deploys + writes frontend/src/lib/contract.json
npm run seed        # optional: 5 sample donations + 2 withdrawals
```

**3. Start the frontend**
```powershell
cd donation-dapp/frontend
npm install
npm run dev         # http://localhost:3000
```

> **Troubleshooting:** if `npm install` in `blockchain/` fails on a native build step (common on new Node
> versions on Windows), run `npm install --ignore-scripts` instead. Ganache's warning that "µWS is not compatible" is
> harmless. It falls back to a pure-JS server.

> Using the **Ganache desktop app** instead? Set the port to `7545` in `truffle-config.js` and set
> `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:7545` in `frontend/.env.local`.

## Using the dApp

- **Connect wallet → Ganache dev account** lets you demo without MetaMask. Account `#0` is the charity
  (deployer) and can withdraw. The others are donors.
- **Connect wallet → MetaMask** also works. The app offers to add/switch to the Ganache network. Import a
  Ganache private key into MetaMask (shown in the Ganache terminal output) to get test ETH.
- Every transaction shows a **Sign → Mining → Confirmed** tracker with tx hash, block and gas used.
- The **Public ledger** lists every donation/withdrawal with block number and tx hash.
- The **Self-audit** panel recomputes on every block that
  `balance = raised − withdrawn`, that `getDonationHistory()` matches the event log, and that every withdrawal
  has a reason.

### Demo script (for the CCA presentation)
1. Show Ganache running and `npm test` passing.
2. Connect as donor `#5` and donate 1 ETH with a message. Watch the toast, the stats, the flow diagram and the ledger update.
3. Show that the withdraw panel is locked for donors.
4. Switch to account `#0` (charity) and withdraw 2 ETH to Vendor 1 with a reason.
5. Scroll to Self-audit. All checks are green.

### Truffle console demo
```powershell
cd donation-dapp/blockchain
npm run console
```
```js
const c = await DonationTransparency.deployed()
const acc = await web3.eth.getAccounts()
await c.donate("hello", { from: acc[1], value: web3.utils.toWei("1") })
web3.utils.fromWei(await c.getTotalDonations())
await c.getDonationHistory()
await c.withdrawDonation(acc[8], web3.utils.toWei("0.5"), "Bought supplies", { from: acc[0] })
await c.getWithdrawalHistory()
```

## Credits

- UI motion: free components from **[Skiper UI](https://skiper-ui.com)**: `TextRoll` (skiper58),
  `CharacterV1` scroll characters (skiper31), animated links (skiper40). Attribution is required for the free tier
  and is included in the footer.
- Visual direction (warm paper, ink, one yellow accent, flow diagrams) inspired by ghostlabshq.xyz. No assets
  or branding copied.
