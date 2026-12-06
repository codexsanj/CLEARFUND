// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

/// @title Donation Transparency System
/// @notice A charity registers a fundraising purpose; donors send ETH; every
///         donation and every withdrawal is recorded on-chain so anyone can
///         audit how the money moved.
contract DonationTransparency {
    struct Donation {
        address donor;
        uint256 amount;
        string message;
        uint256 timestamp;
    }

    struct Withdrawal {
        address to;
        uint256 amount;
        string reason;
        uint256 timestamp;
    }

    address public immutable charity;      // the account that registered the purpose
    string public charityName;
    string public purpose;
    uint256 public goal;                    // in wei, 0 = no goal

    uint256 private totalDonated;
    uint256 private totalWithdrawn;
    bool private locked;

    Donation[] private donations;
    Withdrawal[] private withdrawals;
    mapping(address => uint256) public donatedBy;
    uint256 public donorCount;

    event DonationReceived(address indexed donor, uint256 amount, string message, uint256 timestamp);
    event FundsWithdrawn(address indexed to, uint256 amount, string reason, uint256 timestamp);

    modifier onlyCharity() {
        require(msg.sender == charity, "Only the charity can withdraw");
        _;
    }

    modifier nonReentrant() {
        require(!locked, "Reentrant call");
        locked = true;
        _;
        locked = false;
    }

    constructor(string memory _charityName, string memory _purpose, uint256 _goal) {
        require(bytes(_charityName).length > 0, "Name required");
        require(bytes(_purpose).length > 0, "Purpose required");
        charity = msg.sender;
        charityName = _charityName;
        purpose = _purpose;
        goal = _goal;
    }

    /// @notice Donate ETH to the cause. The message is optional (can be "").
    function donate(string calldata message) public payable {
        require(msg.value > 0, "Donation must be greater than 0");
        require(bytes(message).length <= 140, "Message too long");

        if (donatedBy[msg.sender] == 0) donorCount++;
        donatedBy[msg.sender] += msg.value;
        totalDonated += msg.value;
        donations.push(Donation(msg.sender, msg.value, message, block.timestamp));

        emit DonationReceived(msg.sender, msg.value, message, block.timestamp);
    }

    /// @notice Plain ETH transfers count as donations too.
    receive() external payable {
        require(msg.value > 0, "Donation must be greater than 0");
        if (donatedBy[msg.sender] == 0) donorCount++;
        donatedBy[msg.sender] += msg.value;
        totalDonated += msg.value;
        donations.push(Donation(msg.sender, msg.value, "", block.timestamp));
        emit DonationReceived(msg.sender, msg.value, "", block.timestamp);
    }

    /// @notice Charity withdraws funds. A public reason is mandatory.
    function withdrawDonation(address payable to, uint256 amount, string calldata reason)
        external
        onlyCharity
        nonReentrant
    {
        require(to != address(0), "Invalid recipient");
        require(amount > 0, "Amount must be greater than 0");
        require(amount <= address(this).balance, "Insufficient balance");
        require(bytes(reason).length > 0, "A reason is required");

        // Effects before interaction (checks-effects-interactions)
        totalWithdrawn += amount;
        withdrawals.push(Withdrawal(to, amount, reason, block.timestamp));
        emit FundsWithdrawn(to, amount, reason, block.timestamp);

        (bool ok, ) = to.call{value: amount}("");
        require(ok, "Transfer failed");
    }

    // ---------- Views ----------

    function getTotalDonations() external view returns (uint256) {
        return totalDonated;
    }

    function getTotalWithdrawn() external view returns (uint256) {
        return totalWithdrawn;
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    function getDonationHistory() external view returns (Donation[] memory) {
        return donations;
    }

    function getWithdrawalHistory() external view returns (Withdrawal[] memory) {
        return withdrawals;
    }

    function getSummary()
        external
        view
        returns (
            address _charity,
            string memory _name,
            string memory _purpose,
            uint256 _goal,
            uint256 _totalDonated,
            uint256 _totalWithdrawn,
            uint256 _balance,
            uint256 _donationCount,
            uint256 _withdrawalCount,
            uint256 _donorCount
        )
    {
        return (
            charity,
            charityName,
            purpose,
            goal,
            totalDonated,
            totalWithdrawn,
            address(this).balance,
            donations.length,
            withdrawals.length,
            donorCount
        );
    }
}
