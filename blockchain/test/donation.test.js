const DonationTransparency = artifacts.require("DonationTransparency");

const toWei = (n) => web3.utils.toWei(String(n), "ether");

async function expectRevert(promise, reason) {
  try {
    await promise;
  } catch (err) {
    assert.include(err.message, reason, `Expected "${reason}", got "${err.message}"`);
    return;
  }
  assert.fail(`Expected revert with "${reason}"`);
}

contract("DonationTransparency", (accounts) => {
  const [charity, alice, bob, vendor] = accounts;
  let c;

  beforeEach(async () => {
    c = await DonationTransparency.new("Clean Water Fund", "Water filters", toWei(10), { from: charity });
  });

  it("registers the charity and purpose", async () => {
    assert.equal(await c.charity(), charity);
    assert.equal(await c.purpose(), "Water filters");
    assert.equal((await c.goal()).toString(), toWei(10));
  });

  it("accepts donations and tracks the total", async () => {
    await c.donate("for the kids", { from: alice, value: toWei(1) });
    await c.donate("", { from: bob, value: toWei(2) });
    await c.donate("again", { from: alice, value: toWei(0.5) });

    assert.equal((await c.getTotalDonations()).toString(), toWei(3.5));
    assert.equal((await c.getBalance()).toString(), toWei(3.5));
    assert.equal((await c.donorCount()).toString(), "2");
    assert.equal((await c.donatedBy(alice)).toString(), toWei(1.5));
  });

  it("emits DonationReceived", async () => {
    const tx = await c.donate("hi", { from: alice, value: toWei(1) });
    const ev = tx.logs.find((l) => l.event === "DonationReceived");
    assert.equal(ev.args.donor, alice);
    assert.equal(ev.args.amount.toString(), toWei(1));
    assert.equal(ev.args.message, "hi");
  });

  it("rejects zero-value donations", async () => {
    await expectRevert(c.donate("", { from: alice, value: 0 }), "Donation must be greater than 0");
  });

  it("returns the full donation history", async () => {
    await c.donate("one", { from: alice, value: toWei(1) });
    await c.donate("two", { from: bob, value: toWei(2) });
    const h = await c.getDonationHistory();
    assert.equal(h.length, 2);
    assert.equal(h[0].donor, alice);
    assert.equal(h[1].message, "two");
    assert.equal(h[1].amount.toString(), toWei(2));
  });

  it("lets the charity withdraw with a public reason", async () => {
    await c.donate("", { from: alice, value: toWei(5) });
    const before = BigInt(await web3.eth.getBalance(vendor));

    const tx = await c.withdrawDonation(vendor, toWei(2), "Bought 4 filters", { from: charity });
    const after = BigInt(await web3.eth.getBalance(vendor));

    assert.equal((after - before).toString(), toWei(2));
    assert.equal((await c.getBalance()).toString(), toWei(3));
    assert.equal((await c.getTotalWithdrawn()).toString(), toWei(2));
    // total donated never goes down
    assert.equal((await c.getTotalDonations()).toString(), toWei(5));

    const ev = tx.logs.find((l) => l.event === "FundsWithdrawn");
    assert.equal(ev.args.reason, "Bought 4 filters");

    const w = await c.getWithdrawalHistory();
    assert.equal(w.length, 1);
    assert.equal(w[0].to, vendor);
  });

  it("blocks non-charity withdrawals", async () => {
    await c.donate("", { from: alice, value: toWei(1) });
    await expectRevert(c.withdrawDonation(alice, toWei(1), "mine", { from: alice }), "Only the charity can withdraw");
  });

  it("blocks withdrawing more than the balance", async () => {
    await c.donate("", { from: alice, value: toWei(1) });
    await expectRevert(c.withdrawDonation(vendor, toWei(2), "too much", { from: charity }), "Insufficient balance");
  });

  it("requires a reason for withdrawals", async () => {
    await c.donate("", { from: alice, value: toWei(1) });
    await expectRevert(c.withdrawDonation(vendor, toWei(1), "", { from: charity }), "A reason is required");
  });

  it("returns a summary", async () => {
    await c.donate("", { from: alice, value: toWei(4) });
    await c.withdrawDonation(vendor, toWei(1), "filters", { from: charity });
    const s = await c.getSummary();
    assert.equal(s._totalDonated.toString(), toWei(4));
    assert.equal(s._totalWithdrawn.toString(), toWei(1));
    assert.equal(s._balance.toString(), toWei(3));
    assert.equal(s._donationCount.toString(), "1");
    assert.equal(s._withdrawalCount.toString(), "1");
  });
});
