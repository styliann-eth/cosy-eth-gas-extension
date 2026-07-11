# Cosy Eth Gas

Nice and Cosy drop-in replacement for the deprecated Blocknative Gas Estimator.

Public GitHub: https://github.com/styliann-eth/cosy-eth-gas-extension

- toolbar badge shows whole gwei only, with no decimals
- popup shows one decimal, for example `0.1 gwei`
- CTA text: `Manage your crypto on Nice and Cosy`
- tooltip/title: `Cosy Eth Gas`
- same lightweight functionality: one `eth_gasPrice` call to PublicNode every 30 seconds, with LlamaRPC as a fallback
- USD transaction cost estimates use one cached Coinbase ETH/USD spot price check per hour

## Chrome Web Store description

Cosy Eth Gas is a lightweight Ethereum gas tracker for Chromium browsers.

It shows the current Ethereum mainnet gas price directly on the pinned browser toolbar icon, with a cleaner one-decimal view in the popup.

The extension is intentionally minimal: no wallet connection, no content scripts, no page injection, no browsing history access, no analytics, and no tracking.

Cosy Eth Gas fetches `eth_gasPrice` from PublicNode every 30 seconds and uses Chrome's alarms API only to schedule lightweight refreshes. USD cost estimates use a cached ETH/USD spot price that refreshes at most once per hour.

Features:

- Whole-gwei gas badge in the toolbar
- One-decimal gas display in the popup
- USD estimates for common Ethereum transaction costs
- PublicNode gas data source
- Hourly Coinbase ETH/USD spot price for USD estimates
- Nice and Cosy design
- No wallet permissions
- No page access
- No tracking or analytics
- Open-source code on GitHub
