// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract ProxyContract {
    address public admin;
    address[] public managers;
    mapping(address => bool) public isManager;
    address[] public registeredContracts;
    string[] public contractDescriptions;
    string public daoWebsite = "https://arthurlabs.net/";
    address public currentImplementation;
    string public constant DAO_NAME = "Arthur Labs DAO";
    string public wyomingRegistrationId;

    event ManagerAdded(address indexed manager, address indexed addedBy);
    event ManagerRemoved(address indexed manager, address indexed removedBy);
    event ContractRegistered(
        address indexed contractAddress,
        string description,
        address indexed registeredBy
    );
    event ImplementationUpdated(
        address indexed oldImplementation,
        address indexed newImplementation,
        address indexed updatedBy
    );
    event WebsiteUpdated(
        string oldWebsite,
        string newWebsite,
        address indexed updatedBy
    );
    event WyomingRegistrationUpdated(
        string registrationId,
        address indexed updatedBy
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    modifier onlyManagerOrAdmin() {
        require(
            isManager[msg.sender] || msg.sender == admin,
            "Only managers or admin can perform this action"
        );
        _;
    }

    constructor() {
        admin = msg.sender;
        managers.push(admin);
        isManager[admin] = true;
        emit ManagerAdded(admin, admin);
    }

    function addManager(address _manager) external onlyAdmin {
        require(_manager != address(0), "Invalid manager address");
        require(!isManager[_manager], "Address is already a manager");

        managers.push(_manager);
        isManager[_manager] = true;

        emit ManagerAdded(_manager, msg.sender);
    }

    function removeManager(address _manager) external onlyAdmin {
        require(isManager[_manager], "Address is not a manager");
        require(_manager != admin, "Cannot remove admin");

        isManager[_manager] = false;

        for (uint i = 0; i < managers.length; i++) {
            if (managers[i] == _manager) {
                managers[i] = managers[managers.length - 1];
                managers.pop();
                break;
            }
        }

        emit ManagerRemoved(_manager, msg.sender);
    }

    function registerContract(
        address _contractAddress,
        string calldata _description
    ) external onlyManagerOrAdmin {
        require(_contractAddress != address(0), "Invalid contract address");
        require(bytes(_description).length > 0, "Description cannot be empty");

        registeredContracts.push(_contractAddress);
        contractDescriptions.push(_description);

        address oldImplementation = currentImplementation;
        currentImplementation = _contractAddress;

        emit ContractRegistered(_contractAddress, _description, msg.sender);
        emit ImplementationUpdated(
            oldImplementation,
            _contractAddress,
            msg.sender
        );
    }

    function setCurrentImplementation(
        address _implementationAddress
    ) external onlyManagerOrAdmin {
        require(
            _implementationAddress != address(0),
            "Invalid implementation address"
        );

        bool found = false;
        for (uint i = 0; i < registeredContracts.length; i++) {
            if (registeredContracts[i] == _implementationAddress) {
                found = true;
                break;
            }
        }
        require(found, "Implementation must be registered first");

        address oldImplementation = currentImplementation;
        currentImplementation = _implementationAddress;

        emit ImplementationUpdated(
            oldImplementation,
            _implementationAddress,
            msg.sender
        );
    }

    function updateWebsite(string calldata _newWebsite) external onlyAdmin {
        string memory oldWebsite = daoWebsite;
        daoWebsite = _newWebsite;

        emit WebsiteUpdated(oldWebsite, _newWebsite, msg.sender);
    }

    function setWyomingRegistration(
        string calldata _registrationId
    ) external onlyAdmin {
        wyomingRegistrationId = _registrationId;

        emit WyomingRegistrationUpdated(_registrationId, msg.sender);
    }

    function getAllManagers() external view returns (address[] memory) {
        return managers;
    }

    function getAllRegisteredContracts()
        external
        view
        returns (address[] memory, string[] memory)
    {
        return (registeredContracts, contractDescriptions);
    }

    function getContractCount() external view returns (uint256) {
        return registeredContracts.length;
    }

    function getContractByIndex(
        uint256 _index
    )
        external
        view
        returns (address contractAddress, string memory description)
    {
        require(_index < registeredContracts.length, "Index out of bounds");
        return (registeredContracts[_index], contractDescriptions[_index]);
    }

    function getDAOInfo()
        external
        view
        returns (
            string memory name,
            string memory website,
            address registryContract,
            address currentImpl,
            string memory wyomingId,
            uint256 contractCount,
            uint256 managerCount
        )
    {
        return (
            DAO_NAME,
            daoWebsite,
            address(this),
            currentImplementation,
            wyomingRegistrationId,
            registeredContracts.length,
            managers.length
        );
    }

    function transferAdmin(address _newAdmin) external onlyAdmin {
        require(_newAdmin != address(0), "Invalid admin address");
        require(_newAdmin != admin, "New admin is the same as current admin");

        address oldAdmin = admin;
        admin = _newAdmin;

        if (!isManager[_newAdmin]) {
            managers.push(_newAdmin);
            isManager[_newAdmin] = true;
            emit ManagerAdded(_newAdmin, oldAdmin);
        }
    }
}
