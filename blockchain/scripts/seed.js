// Fills the deployed contract with sample activity for a demo.
// Usage: npm run seed   (after npm run migrate)
const DonationTransparency = artifacts.require("DonationTransparency");

module.exports = async function (callback) {
  try {
    const accounts = await web3.eth.getAccounts();
    const [charity, a1, a2, a3, a4, , , vendor1, vendor2] = accounts;
    const c = await DonationTransparency.deployed();
    const w = (n) => web3.utils.toWei(String(n), "ether");

    const gifts = [
      [a1, 2, "For the kids at Ramnagar school"],
      [a2, 0.75, ""],
      [a3, 5, "Matching my company's pledge"],
      [a1, 1, "Second round!"],
      [a4, 3.2, "Clean water is a right"],
    ];
    for (const [from, amt, msg] of gifts) {
      await c.donate(msg, { from, value: w(amt) });
      console.log(`  donated ${amt} ETH from ${from.slice(0, 8)}…`);
    }

    await c.withdrawDonation(vendor1, w(4), "Paid AquaPure for 4 school water filters (invoice #1042)", { from: charity });
    await c.withdrawDonation(vendor2, w(1.5), "Installation crew + transport to 2 sites", { from: charity });
    console.log("  2 withdrawals recorded");

    const total = await c.getTotalDonations();
    console.log("  total donated:", web3.utils.fromWei(total, "ether"), "ETH");
    callback();
  } catch (e) {
    callback(e);
  }
};
