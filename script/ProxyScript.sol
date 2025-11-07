// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import {Script, console} from "forge-std/Script.sol";
import {ProxyContract} from "../src/ProxyContract.sol";

contract ProxyScript is Script {
    ProxyContract public daoRegistry;

    function setUp() public {}

    function run() public {
        vm.startBroadcast();

        daoRegistry = new ProxyContract();

        console.log("DAO Registry deployed at:", address(daoRegistry));
        console.log("Admin (deployer):", daoRegistry.admin());
        console.log("DAO Website:", daoRegistry.daoWebsite());

        vm.stopBroadcast();
    }
}
