const fs = require("fs");
const path = require("path");
const DonationTransparency = artifacts.require("DonationTransparency");

module.exports = async function (deployer, network, accounts) {
  const name = "Clean Water Fund";
  const purpose = "Install 10 water filters in rural schools";
  const goal = web3.utils.toWei("50", "ether");

  await deployer.deploy(DonationTransparency, name, purpose, goal, { from: accounts[0] });
  const instance = await DonationTransparency.deployed();

  // Export address + ABI for the Next.js frontend
  const out = path.join(__dirname, "..", "..", "frontend", "src", "lib", "contract.json");
  if (fs.existsSync(path.dirname(out))) {
    const chainId = await web3.eth.getChainId();
    fs.writeFileSync(
      out,
      JSON.stringify({ address: instance.address, chainId: Number(chainId), abi: DonationTransparency.abi }, null, 2)
    );
    console.log("   > Frontend config written to", out);
  }
};
