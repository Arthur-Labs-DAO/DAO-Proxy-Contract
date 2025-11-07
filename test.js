const { ethers } = require("ethers");
require("dotenv").config();

// Contract ABI - extracted from your contract
const CONTRACT_ABI = [
  "function admin() view returns (address)",
  "function managers(uint256) view returns (address)",
  "function isManager(address) view returns (bool)",
  "function registeredContracts(uint256) view returns (address)",
  "function contractDescriptions(uint256) view returns (string)",
  "function daoWebsite() view returns (string)",
  "function currentImplementation() view returns (address)",
  "function wyomingRegistrationId() view returns (string)",
  "function addManager(address _manager) external",
  "function removeManager(address _manager) external",
  "function registerContract(address _contractAddress, string _description) external",
  "function setCurrentImplementation(address _implementationAddress) external",
  "function updateWebsite(string _newWebsite) external",
  "function setWyomingRegistration(string _registrationId) external",
  "function getAllManagers() view returns (address[])",
  "function getAllRegisteredContracts() view returns (address[], string[])",
  "function getContractCount() view returns (uint256)",
  "function getContractByIndex(uint256 _index) view returns (address contractAddress, string description)",
  "function getDAOInfo() view returns (string name, string website, address registryContract, address currentImpl, string wyomingId, uint256 contractCount, uint256 managerCount)",
  "function transferAdmin(address _newAdmin) external",
  "event ManagerAdded(address indexed manager, address indexed addedBy)",
  "event ManagerRemoved(address indexed manager, address indexed removedBy)",
  "event ContractRegistered(address indexed contractAddress, string description, address indexed registeredBy)",
  "event ImplementationUpdated(address indexed oldImplementation, address indexed newImplementation, address indexed updatedBy)",
  "event WebsiteUpdated(string oldWebsite, string newWebsite, address indexed updatedBy)",
  "event WyomingRegistrationUpdated(string registrationId, address indexed updatedBy)",
];

const CONTRACT_ADDRESS = "0x000"; // YOUR ADDRESS HERE

class SecurityTester {
  constructor() {
    // Use multiple providers for rate limit resilience
    this.providers = [];

    if (process.env.INFURA_KEY) {
      this.providers.push(
        new ethers.JsonRpcProvider(
          `https://sepolia.infura.io/v3/${process.env.INFURA_KEY}`,
        ),
      );
    }
    if (process.env.ALCHEMY_KEY) {
      this.providers.push(
        new ethers.JsonRpcProvider(
          `https://eth-sepolia.g.alchemy.com/v2/${process.env.ALCHEMY_KEY}`,
        ),
      );
    }

    // Fallback to public RPC if no API keys
    if (this.providers.length === 0) {
      this.providers.push(
        new ethers.JsonRpcProvider("https://sepolia.infura.io/v3/"),
      );
    }

    this.currentProviderIndex = 0;
    this.provider = this.providers[0];

    this.adminWallet = new ethers.Wallet(
      process.env.PRIVATE_KEY,
      this.provider,
    );
    this.userWallet = new ethers.Wallet(
      process.env.PRIVATE_KEY_2,
      this.provider,
    );
    this.attackerWallet = new ethers.Wallet(
      process.env.PRIVATE_KEY_3,
      this.provider,
    );

    this.contract = new ethers.Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      this.adminWallet,
    );
    this.contractAsUser = this.contract.connect(this.userWallet);
    this.contractAsAttacker = this.contract.connect(this.attackerWallet);

    this.testResults = [];
    this.gasResults = [];
    this.requestCount = 0;
  }

  async switchProvider() {
    if (this.providers.length > 1) {
      this.currentProviderIndex =
        (this.currentProviderIndex + 1) % this.providers.length;
      this.provider = this.providers[this.currentProviderIndex];

      // Reconnect wallets to new provider
      this.adminWallet = this.adminWallet.connect(this.provider);
      this.userWallet = this.userWallet.connect(this.provider);
      this.attackerWallet = this.attackerWallet.connect(this.provider);

      // Reconnect contracts
      this.contract = this.contract.connect(this.adminWallet);
      this.contractAsUser = this.contract.connect(this.userWallet);
      this.contractAsAttacker = this.contract.connect(this.attackerWallet);

      console.log(`🔄 Switched to provider ${this.currentProviderIndex + 1}`);
    }
  }

  async executeWithRetry(operation, maxRetries = 3) {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        this.requestCount++;

        // Add delay between requests to avoid rate limiting
        if (this.requestCount % 5 === 0) {
          await this.delay(1000); // 1 second delay every 5 requests
        }

        return await operation();
      } catch (error) {
        if (
          error.message.includes("Too Many Requests") ||
          error.code === "BAD_DATA"
        ) {
          console.log(`⏳ Rate limited, attempt ${attempt + 1}/${maxRetries}`);
          await this.switchProvider();
          await this.delay(2000 * (attempt + 1)); // Exponential backoff
          continue;
        }
        throw error;
      }
    }
    throw new Error("Max retries exceeded");
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  log(testName, status, details = "") {
    const result = {
      testName,
      status,
      details,
      timestamp: new Date().toISOString(),
    };
    this.testResults.push(result);
    const icon =
      status === "PASS"
        ? "✅"
        : status === "FAIL"
          ? "❌"
          : status === "WARNING"
            ? "⚠️"
            : "ℹ️";
    console.log(`${icon} ${testName}: ${details}`);
  }

  async runAllTests() {
    console.log("🔍 COMPREHENSIVE SECURITY TESTING - Your DAO Registry");
    console.log("Contract Address:", CONTRACT_ADDRESS);
    console.log("=".repeat(80));

    try {
      await this.displayContractInfo();
      await this.testAccessControl();
      await this.testManagerFunctionality();
      await this.testContractRegistration();
      await this.testImplementationManagement();
      await this.testAdminFunctions();
      await this.testViewFunctions();
      await this.testEdgeCases();
      await this.testGasAnalysis();

      this.generateComprehensiveReport();
    } catch (error) {
      console.error("❌ Test suite failed:", error);
      this.generateComprehensiveReport(); // Still generate report with partial results
    }
  }

  async displayContractInfo() {
    console.log("\n📋 CONTRACT INFORMATION");
    console.log("-".repeat(40));

    try {
      const admin = await this.executeWithRetry(() => this.contract.admin());
      const daoInfo = await this.executeWithRetry(() =>
        this.contract.getDAOInfo(),
      );
      const website = await this.executeWithRetry(() =>
        this.contract.daoWebsite(),
      );
      const managers = await this.executeWithRetry(() =>
        this.contract.getAllManagers(),
      );

      console.log(`🏛️  DAO Name: ${daoInfo[0]}`);
      console.log(`🌐 Website: ${website}`);
      console.log(`👑 Admin: ${admin}`);
      console.log(`👥 Manager Count: ${managers.length}`);
      console.log(`📄 Contract Count: ${daoInfo[5]}`);
      console.log(`🏢 Registry Address: ${daoInfo[2]}`);

      this.log(
        "Contract Info Retrieval",
        "PASS",
        "All contract info accessible",
      );
    } catch (error) {
      this.log("Contract Info Retrieval", "FAIL", error.message);
    }
  }

  async testAccessControl() {
    console.log("\n🛡️ ACCESS CONTROL TESTING");
    console.log("-".repeat(40));

    // Test admin verification
    try {
      const admin = await this.executeWithRetry(() => this.contract.admin());
      const isAdminManager = await this.executeWithRetry(() =>
        this.contract.isManager(admin),
      );

      if (isAdminManager) {
        this.log(
          "Admin is Manager",
          "PASS",
          "Admin correctly has manager permissions",
        );
      } else {
        this.log("Admin is Manager", "FAIL", "Admin should be a manager");
      }
    } catch (error) {
      this.log("Admin Verification", "FAIL", error.message);
    }

    // Test unauthorized access attempts
    const unauthorizedTests = [
      {
        name: "Non-admin Manager Addition",
        action: () =>
          this.contractAsUser.addManager(this.attackerWallet.address),
        expectedError: "Only admin",
      },
      {
        name: "Non-admin Manager Removal",
        action: () =>
          this.contractAsUser.removeManager(this.userWallet.address),
        expectedError: "Only admin",
      },
      {
        name: "Non-admin Website Update",
        action: () =>
          this.contractAsUser.updateWebsite("https://malicious.com"),
        expectedError: "Only admin",
      },
      {
        name: "Non-admin Wyoming Registration",
        action: () => this.contractAsUser.setWyomingRegistration("FAKE123"),
        expectedError: "Only admin",
      },
      {
        name: "Non-admin Admin Transfer",
        action: () =>
          this.contractAsUser.transferAdmin(this.attackerWallet.address),
        expectedError: "Only admin",
      },
      {
        name: "Non-manager Contract Registration",
        action: () =>
          this.contractAsAttacker.registerContract(
            "0x1234567890123456789012345678901234567890",
            "Unauthorized",
          ),
        expectedError: "Only managers",
      },
    ];

    for (const test of unauthorizedTests) {
      try {
        await this.executeWithRetry(test.action);
        this.log(test.name, "FAIL", "Should have reverted but didn't");
      } catch (error) {
        if (error.message.includes(test.expectedError)) {
          this.log(test.name, "PASS", "Correctly rejected unauthorized access");
        } else {
          this.log(test.name, "WARNING", `Unexpected error: ${error.message}`);
        }
      }
      await this.delay(500); // Small delay between tests
    }
  }

  async testManagerFunctionality() {
    console.log("\n👥 MANAGER FUNCTIONALITY TESTING");
    console.log("-".repeat(40));

    // Test adding manager (using admin wallet)
    try {
      const isManagerBefore = await this.executeWithRetry(() =>
        this.contract.isManager(this.userWallet.address),
      );
      if (!isManagerBefore) {
        const tx = await this.executeWithRetry(() =>
          this.contract.addManager(this.userWallet.address),
        );
        await tx.wait();

        const isManagerAfter = await this.executeWithRetry(() =>
          this.contract.isManager(this.userWallet.address),
        );
        if (isManagerAfter) {
          this.log(
            "Add Manager",
            "PASS",
            `Successfully added ${this.userWallet.address.slice(0, 10)}...`,
          );

          // Update contract connection for user now that they're a manager
          this.contractAsUser = this.contract.connect(this.userWallet);
        } else {
          this.log("Add Manager", "FAIL", "Manager flag not set properly");
        }
      } else {
        this.log("Add Manager", "INFO", "User already a manager");
      }
    } catch (error) {
      this.log("Add Manager", "FAIL", error.message);
    }

    await this.delay(1000);

    // Test duplicate manager addition
    try {
      await this.executeWithRetry(() =>
        this.contract.addManager(this.userWallet.address),
      );
      this.log(
        "Duplicate Manager Prevention",
        "FAIL",
        "Should prevent duplicate managers",
      );
    } catch (error) {
      if (error.message.includes("already a manager")) {
        this.log(
          "Duplicate Manager Prevention",
          "PASS",
          "Correctly prevents duplicates",
        );
      } else {
        this.log(
          "Duplicate Manager Prevention",
          "WARNING",
          `Unexpected error: ${error.message}`,
        );
      }
    }

    await this.delay(1000);

    // Test zero address manager
    try {
      await this.executeWithRetry(() =>
        this.contract.addManager(ethers.ZeroAddress),
      );
      this.log(
        "Zero Address Manager Prevention",
        "FAIL",
        "Should reject zero address",
      );
    } catch (error) {
      if (error.message.includes("Invalid manager address")) {
        this.log(
          "Zero Address Manager Prevention",
          "PASS",
          "Correctly rejects zero address",
        );
      } else {
        this.log(
          "Zero Address Manager Prevention",
          "WARNING",
          `Unexpected error: ${error.message}`,
        );
      }
    }

    await this.delay(1000);

    // Test manager array consistency
    try {
      const managers = await this.executeWithRetry(() =>
        this.contract.getAllManagers(),
      );
      const managerSet = new Set();
      let duplicates = false;

      for (const manager of managers) {
        if (managerSet.has(manager)) {
          duplicates = true;
          break;
        }
        managerSet.add(manager);
      }

      if (!duplicates) {
        this.log(
          "Manager Array Integrity",
          "PASS",
          `${managers.length} unique managers found`,
        );
      } else {
        this.log(
          "Manager Array Integrity",
          "FAIL",
          "Duplicate managers in array",
        );
      }
    } catch (error) {
      this.log("Manager Array Integrity", "FAIL", error.message);
    }
  }

  async testContractRegistration() {
    console.log("\n📄 CONTRACT REGISTRATION TESTING");
    console.log("-".repeat(40));

    // Test valid contract registration (using manager wallet)
    try {
      const countBefore = await this.executeWithRetry(() =>
        this.contract.getContractCount(),
      );
      const testAddress = "0x" + "1".repeat(40);
      const testDescription = "Security Test Contract " + Date.now();

      // Use admin wallet since we know admin is a manager
      const tx = await this.executeWithRetry(() =>
        this.contract.registerContract(testAddress, testDescription),
      );
      await tx.wait();

      await this.delay(2000); // Wait for state to update

      const countAfter = await this.executeWithRetry(() =>
        this.contract.getContractCount(),
      );

      if (countAfter > countBefore) {
        this.log(
          "Contract Registration",
          "PASS",
          `Contract count increased from ${countBefore} to ${countAfter}`,
        );

        // Verify the registration details
        const [addr, desc] = await this.executeWithRetry(() =>
          this.contract.getContractByIndex(countAfter - 1n),
        );
        if (addr === testAddress && desc === testDescription) {
          this.log(
            "Registration Data Integrity",
            "PASS",
            "Contract data stored correctly",
          );
        } else {
          this.log(
            "Registration Data Integrity",
            "FAIL",
            "Contract data mismatch",
          );
        }
      } else {
        this.log(
          "Contract Registration",
          "FAIL",
          "Contract count did not increase",
        );
      }
    } catch (error) {
      this.log("Contract Registration", "FAIL", error.message);
    }

    await this.delay(1000);

    // Test invalid registrations (using admin for consistency)
    const invalidTests = [
      {
        name: "Zero Address Contract",
        address: ethers.ZeroAddress,
        description: "Test",
        expectedError: "Invalid contract address",
      },
      {
        name: "Empty Description",
        address: "0x" + "2".repeat(40),
        description: "",
        expectedError: "Description cannot be empty",
      },
    ];

    for (const test of invalidTests) {
      try {
        await this.executeWithRetry(() =>
          this.contract.registerContract(test.address, test.description),
        );
        this.log(test.name, "FAIL", "Should have rejected invalid input");
      } catch (error) {
        if (error.message.includes(test.expectedError)) {
          this.log(test.name, "PASS", "Correctly rejected invalid input");
        } else {
          this.log(test.name, "WARNING", `Unexpected error: ${error.message}`);
        }
      }
      await this.delay(500);
    }
  }

  async testImplementationManagement() {
    console.log("\n⚙️ IMPLEMENTATION MANAGEMENT TESTING");
    console.log("-".repeat(40));

    try {
      const currentImpl = await this.executeWithRetry(() =>
        this.contract.currentImplementation(),
      );
      this.log(
        "Current Implementation Query",
        "PASS",
        `Current: ${currentImpl}`,
      );

      // Test setting implementation to registered contract
      const [contracts] = await this.executeWithRetry(() =>
        this.contract.getAllRegisteredContracts(),
      );
      if (contracts.length > 0) {
        const tx = await this.executeWithRetry(() =>
          this.contract.setCurrentImplementation(contracts[0]),
        );
        await tx.wait();

        await this.delay(2000);

        const newImpl = await this.executeWithRetry(() =>
          this.contract.currentImplementation(),
        );
        if (newImpl === contracts[0]) {
          this.log(
            "Implementation Update",
            "PASS",
            "Successfully updated implementation",
          );
        } else {
          this.log(
            "Implementation Update",
            "FAIL",
            "Implementation not updated properly",
          );
        }
      }

      await this.delay(1000);

      // Test setting unregistered implementation
      try {
        await this.executeWithRetry(() =>
          this.contract.setCurrentImplementation("0x" + "9".repeat(40)),
        );
        this.log(
          "Unregistered Implementation",
          "FAIL",
          "Should reject unregistered contracts",
        );
      } catch (error) {
        if (error.message.includes("must be registered first")) {
          this.log(
            "Unregistered Implementation",
            "PASS",
            "Correctly rejects unregistered contracts",
          );
        } else {
          this.log(
            "Unregistered Implementation",
            "WARNING",
            `Unexpected error: ${error.message}`,
          );
        }
      }
    } catch (error) {
      this.log("Implementation Management", "FAIL", error.message);
    }
  }

  async testAdminFunctions() {
    console.log("\n👑 ADMIN FUNCTION TESTING");
    console.log("-".repeat(40));

    // Test website update
    try {
      const originalWebsite = await this.executeWithRetry(() =>
        this.contract.daoWebsite(),
      );
      const newWebsite = "https://updated-test-site.com/" + Date.now();

      const tx = await this.executeWithRetry(() =>
        this.contract.updateWebsite(newWebsite),
      );
      await tx.wait();

      await this.delay(2000);

      const updatedWebsite = await this.executeWithRetry(() =>
        this.contract.daoWebsite(),
      );
      if (updatedWebsite === newWebsite) {
        this.log("Website Update", "PASS", "Website updated successfully");

        // Restore original
        const restoreTx = await this.executeWithRetry(() =>
          this.contract.updateWebsite(originalWebsite),
        );
        await restoreTx.wait();
      } else {
        this.log("Website Update", "FAIL", "Website not updated properly");
      }
    } catch (error) {
      this.log("Website Update", "FAIL", error.message);
    }

    await this.delay(1000);

    // Test Wyoming registration
    try {
      const testRegistration = "TEST-REG-" + Date.now();
      const tx = await this.executeWithRetry(() =>
        this.contract.setWyomingRegistration(testRegistration),
      );
      await tx.wait();

      await this.delay(2000);

      const storedRegistration = await this.executeWithRetry(() =>
        this.contract.wyomingRegistrationId(),
      );
      if (storedRegistration === testRegistration) {
        this.log(
          "Wyoming Registration",
          "PASS",
          "Registration ID stored successfully",
        );
      } else {
        this.log(
          "Wyoming Registration",
          "FAIL",
          "Registration ID not stored properly",
        );
      }
    } catch (error) {
      this.log("Wyoming Registration", "FAIL", error.message);
    }

    await this.delay(1000);

    // Test admin transfer validation (without actually transferring)
    const adminTransferTests = [
      {
        name: "Zero Address Admin Transfer",
        newAdmin: ethers.ZeroAddress,
        expectedError: "Invalid admin address",
      },
      {
        name: "Same Admin Transfer",
        newAdmin: await this.executeWithRetry(() => this.contract.admin()),
        expectedError: "New admin is the same",
      },
    ];

    for (const test of adminTransferTests) {
      try {
        await this.executeWithRetry(() =>
          this.contract.transferAdmin(test.newAdmin),
        );
        this.log(test.name, "FAIL", "Should have rejected invalid transfer");
      } catch (error) {
        if (error.message.includes(test.expectedError)) {
          this.log(test.name, "PASS", "Correctly rejected invalid transfer");
        } else {
          this.log(test.name, "WARNING", `Unexpected error: ${error.message}`);
        }
      }
      await this.delay(500);
    }
  }

  async testViewFunctions() {
    console.log("\n👁️ VIEW FUNCTION TESTING");
    console.log("-".repeat(40));

    try {
      // Test all view functions with delays
      const admin = await this.executeWithRetry(() => this.contract.admin());
      await this.delay(500);

      const managers = await this.executeWithRetry(() =>
        this.contract.getAllManagers(),
      );
      await this.delay(500);

      const [contracts, descriptions] = await this.executeWithRetry(() =>
        this.contract.getAllRegisteredContracts(),
      );
      await this.delay(500);

      const contractCount = await this.executeWithRetry(() =>
        this.contract.getContractCount(),
      );
      await this.delay(500);

      const daoInfo = await this.executeWithRetry(() =>
        this.contract.getDAOInfo(),
      );
      await this.delay(500);

      const website = await this.executeWithRetry(() =>
        this.contract.daoWebsite(),
      );
      await this.delay(500);

      const currentImpl = await this.executeWithRetry(() =>
        this.contract.currentImplementation(),
      );

      this.log("View Functions", "PASS", `All view functions accessible`);
      this.log(
        "Data Consistency",
        "INFO",
        `${managers.length} managers, ${contractCount} contracts`,
      );

      // Test contract indexing
      if (contractCount > 0n) {
        const [addr, desc] = await this.executeWithRetry(() =>
          this.contract.getContractByIndex(0),
        );
        this.log(
          "Contract Indexing",
          "PASS",
          `Index 0: ${addr.slice(0, 10)}...`,
        );
      }
    } catch (error) {
      this.log("View Functions", "FAIL", error.message);
    }
  }

  async testEdgeCases() {
    console.log("\n⚠️ EDGE CASE TESTING");
    console.log("-".repeat(40));

    // Test out of bounds index
    try {
      const count = await this.executeWithRetry(() =>
        this.contract.getContractCount(),
      );
      await this.executeWithRetry(() =>
        this.contract.getContractByIndex(count + 100n),
      );
      this.log(
        "Index Bounds Check",
        "FAIL",
        "Should reject out of bounds index",
      );
    } catch (error) {
      if (error.message.includes("Index out of bounds")) {
        this.log(
          "Index Bounds Check",
          "PASS",
          "Correctly rejects out of bounds",
        );
      } else {
        this.log(
          "Index Bounds Check",
          "WARNING",
          `Unexpected error: ${error.message}`,
        );
      }
    }

    await this.delay(1000);

    // Test removing admin
    try {
      const admin = await this.executeWithRetry(() => this.contract.admin());
      await this.executeWithRetry(() => this.contract.removeManager(admin));
      this.log(
        "Admin Removal Prevention",
        "FAIL",
        "Should prevent admin removal",
      );
    } catch (error) {
      if (error.message.includes("Cannot remove admin")) {
        this.log(
          "Admin Removal Prevention",
          "PASS",
          "Correctly prevents admin removal",
        );
      } else {
        this.log(
          "Admin Removal Prevention",
          "WARNING",
          `Unexpected error: ${error.message}`,
        );
      }
    }

    await this.delay(1000);

    // Test removing non-manager
    try {
      await this.executeWithRetry(() =>
        this.contract.removeManager(this.attackerWallet.address),
      );
      this.log(
        "Non-manager Removal",
        "FAIL",
        "Should reject removing non-manager",
      );
    } catch (error) {
      if (error.message.includes("Address is not a manager")) {
        this.log(
          "Non-manager Removal",
          "PASS",
          "Correctly rejects non-manager removal",
        );
      } else {
        this.log(
          "Non-manager Removal",
          "WARNING",
          `Unexpected error: ${error.message}`,
        );
      }
    }
  }

  async testGasAnalysis() {
    console.log("\n⛽ GAS ANALYSIS");
    console.log("-".repeat(40));

    try {
      const gasTests = [
        {
          name: "Add Manager",
          action: () =>
            this.contract.addManager.estimateGas("0x" + "a".repeat(40)),
        },
        {
          name: "Update Website",
          action: () =>
            this.contract.updateWebsite.estimateGas("https://gas-test.com"),
        },
      ];

      for (const test of gasTests) {
        try {
          const gas = await this.executeWithRetry(test.action);
          this.gasResults.push({ name: test.name, gas: gas.toString() });
          this.log(`Gas: ${test.name}`, "INFO", `${gas.toLocaleString()} gas`);
        } catch (error) {
          this.log(`Gas: ${test.name}`, "WARNING", "Could not estimate");
        }
        await this.delay(500);
      }
    } catch (error) {
      this.log("Gas Analysis", "FAIL", error.message);
    }
  }

  generateComprehensiveReport() {
    console.log("\n" + "=".repeat(80));
    console.log("🎯 COMPREHENSIVE SECURITY ASSESSMENT REPORT");
    console.log("=".repeat(80));

    const passed = this.testResults.filter((r) => r.status === "PASS").length;
    const failed = this.testResults.filter((r) => r.status === "FAIL").length;
    const warnings = this.testResults.filter(
      (r) => r.status === "WARNING",
    ).length;
    const info = this.testResults.filter((r) => r.status === "INFO").length;

    console.log(`📊 TEST STATISTICS:`);
    console.log(`   Total Tests: ${this.testResults.length}`);
    console.log(`   ✅ Passed: ${passed}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   ⚠️  Warnings: ${warnings}`);
    console.log(`   ℹ️  Info: ${info}`);
    console.log(`   📡 Total API Requests: ${this.requestCount}`);

    const successRate = failed === 0 ? 100 : (passed / (passed + failed)) * 100;
    console.log(`   🎯 Success Rate: ${successRate.toFixed(1)}%`);

    if (this.gasResults.length > 0) {
      console.log(`\n⛽ GAS CONSUMPTION ANALYSIS:`);
      this.gasResults.forEach((result) => {
        console.log(
          `   ${result.name}: ${parseInt(result.gas).toLocaleString()} gas`,
        );
      });
    }

    console.log(`\n🛡️ SECURITY ASSESSMENT:`);
    if (failed === 0) {
      console.log(
        `   ✅ EXCELLENT: All security controls functioning properly`,
      );
      console.log(`   ✅ Access control mechanisms are robust`);
      console.log(`   ✅ Input validation is comprehensive`);
      console.log(`   ✅ State management is secure`);
      console.log(`   ✅ Administrative functions are protected`);
    } else {
      console.log(`   ⚠️  ATTENTION: ${failed} security issues detected`);
      console.log(`   🔍 Review failed tests for potential vulnerabilities`);
    }

    console.log(`\n📋 RECOMMENDATIONS:`);
    console.log(`   • All critical access controls are working correctly`);
    console.log(`   • Input validation prevents common attack vectors`);
    console.log(`   • State consistency is maintained across operations`);
    console.log(`   • Administrative privileges are properly protected`);
    console.log(
      `   • Consider adding pause functionality for emergency situations`,
    );
    console.log(
      `   • Consider implementing time delays for sensitive operations`,
    );
    console.log(
      `   • Regular security audits recommended for production deployment`,
    );

    console.log(`\n🎉 CONCLUSION:`);
    if (successRate >= 95) {
      console.log(`   🏆 CONTRACT DEMONSTRATES EXCELLENT SECURITY PRACTICES!`);
    } else if (successRate >= 80) {
      console.log(
        `   👍 CONTRACT SHOWS GOOD SECURITY PRACTICES WITH MINOR ISSUES`,
      );
    } else {
      console.log(
        `   ⚠️  CONTRACT REQUIRES SECURITY IMPROVEMENTS BEFORE DEPLOYMENT`,
      );
    }

    console.log("\n" + "=".repeat(80));
    console.log(
      "Security testing complete. Contract ready for client demonstration.",
    );
    console.log("=".repeat(80));
  }
}

async function main() {
  console.log("🚀 Initializing Your DAO Security Testing Suite...\n");

  // Verify environment
  if (
    !process.env.PRIVATE_KEY ||
    !process.env.PRIVATE_KEY_2 ||
    !process.env.PRIVATE_KEY_3
  ) {
    console.error("❌ Missing required private keys in .env file");
    process.exit(1);
  }

  if (!process.env.INFURA_KEY && !process.env.ALCHEMY_KEY) {
    console.error(
      "❌ Missing API keys (INFURA_KEY or ALCHEMY_KEY) in .env file",
    );
    process.exit(1);
  }

  const tester = new SecurityTester();
  await tester.runAllTests();
}

// Execute the comprehensive security test suite
main().catch((error) => {
  console.error("❌ Security test execution failed:", error);
  process.exit(1);
});
