// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

// ⚠️ IMPORTANTE: Instala OpenZeppelin antes de usar este contrato
// npm install @openzeppelin/contracts

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract VerifiableCredentials is Ownable {
    using Counters for Counters.Counter;

    Counters.Counter private _credentialIdCounter;

    struct Credential {
        uint256 id;
        string credentialHash;
        address recipient;
        address issuer;
        string credentialType;
        string title;
        string description;
        string pdfUrl;
        uint256 issuedAt;
        uint256 expiresAt;
        bool isRevoked;
        bool exists;
    }

    struct Issuer {
        address issuerAddress;
        string name;
        string department;
        string position;
        bool isAuthorized;
        bool exists;
    }

    mapping(uint256 => Credential) public credentials;
    mapping(address => Issuer) public issuers;
    mapping(address => uint256[]) public recipientCredentials;
    mapping(address => uint256[]) public issuerCredentials;

    uint256[] public allCredentialIds;
    address[] public allIssuerAddresses;

    event CredentialIssued(
        uint256 indexed credentialId,
        address indexed recipient,
        address indexed issuer,
        string credentialType,
        string title
    );

    event CredentialRevoked(
        uint256 indexed credentialId,
        address indexed issuer,
        string reason
    );

    event IssuerAuthorized(
        address indexed issuer,
        string name,
        string department
    );

    event IssuerRevoked(address indexed issuer, string name);

    constructor() Ownable(msg.sender) {
        _authorizeIssuer(
            msg.sender,
            "Administrador Principal",
            "Tecnología-Blockchain UNI",
            "Administrador del Sistema"
        );
    }

    modifier onlyAuthorizedIssuer() {
        require(
            issuers[msg.sender].isAuthorized && issuers[msg.sender].exists,
            "No estas autorizado como emisor"
        );
        _;
    }

    function authorizeIssuer(
        address _issuer,
        string memory _name,
        string memory _department,
        string memory _position
    ) external onlyOwner {
        _authorizeIssuer(_issuer, _name, _department, _position);
    }

    function revokeIssuer(address _issuer) external onlyOwner {
        require(issuers[_issuer].exists, "El emisor no existe");
        require(_issuer != owner(), "No puedes revocar al owner");

        issuers[_issuer].isAuthorized = false;

        emit IssuerRevoked(_issuer, issuers[_issuer].name);
    }

    function issueCredential(
        address _recipient,
        string memory _credentialType,
        string memory _title,
        string memory _description,
        string memory _pdfUrl,
        string memory _credentialHash,
        uint256 _expiresAt
    ) external onlyAuthorizedIssuer returns (uint256) {
        require(
            _recipient != address(0),
            "Recipient no puede ser address cero"
        );
        require(bytes(_title).length > 0, "Title es requerido");
        require(
            _expiresAt > block.timestamp,
            "La fecha de expiracion debe ser futura"
        );

        _credentialIdCounter.increment();
        uint256 credentialId = _credentialIdCounter.current();

        credentials[credentialId] = Credential({
            id: credentialId,
            credentialHash: _credentialHash,
            recipient: _recipient,
            issuer: msg.sender,
            credentialType: _credentialType,
            title: _title,
            description: _description,
            pdfUrl: _pdfUrl,
            issuedAt: block.timestamp,
            expiresAt: _expiresAt,
            isRevoked: false,
            exists: true
        });

        allCredentialIds.push(credentialId);
        recipientCredentials[_recipient].push(credentialId);
        issuerCredentials[msg.sender].push(credentialId);

        emit CredentialIssued(
            credentialId,
            _recipient,
            msg.sender,
            _credentialType,
            _title
        );

        return credentialId;
    }

    function revokeCredential(
        uint256 _credentialId,
        string memory _reason
    ) external onlyAuthorizedIssuer {
        require(credentials[_credentialId].exists, "Credencial no existe");
        require(
            credentials[_credentialId].issuer == msg.sender ||
                msg.sender == owner(),
            "Solo el emisor original o el owner pueden revocar"
        );
        require(
            !credentials[_credentialId].isRevoked,
            "Credencial ya fue revocada"
        );

        credentials[_credentialId].isRevoked = true;

        emit CredentialRevoked(_credentialId, msg.sender, _reason);
    }

    function getCredential(
        uint256 _credentialId
    ) external view returns (Credential memory) {
        require(credentials[_credentialId].exists, "Credencial no existe");
        return credentials[_credentialId];
    }

    function getCredentialsByRecipient(
        address _recipient
    ) external view returns (uint256[] memory) {
        return recipientCredentials[_recipient];
    }

    function getCredentialsByIssuer(
        address _issuer
    ) external view returns (uint256[] memory) {
        return issuerCredentials[_issuer];
    }

    function getAllCredentials() external view returns (uint256[] memory) {
        return allCredentialIds;
    }

    function getAllIssuers() external view returns (address[] memory) {
        return allIssuerAddresses;
    }

    function isValidCredential(
        uint256 _credentialId
    ) external view returns (bool) {
        if (!credentials[_credentialId].exists) {
            return false;
        }

        if (credentials[_credentialId].isRevoked) {
            return false;
        }

        if (block.timestamp > credentials[_credentialId].expiresAt) {
            return false;
        }

        return true;
    }

    function verifyCredentialHash(
        uint256 _credentialId,
        string memory _providedHash
    ) external view returns (bool) {
        require(credentials[_credentialId].exists, "Credencial no existe");

        return
            keccak256(
                abi.encodePacked(credentials[_credentialId].credentialHash)
            ) == keccak256(abi.encodePacked(_providedHash));
    }

    function _authorizeIssuer(
        address _issuer,
        string memory _name,
        string memory _department,
        string memory _position
    ) internal {
        require(_issuer != address(0), "Issuer no puede ser address cero");
        require(bytes(_name).length > 0, "Name es requerido");

        if (!issuers[_issuer].exists) {
            allIssuerAddresses.push(_issuer);
        }

        issuers[_issuer] = Issuer({
            issuerAddress: _issuer,
            name: _name,
            department: _department,
            position: _position,
            isAuthorized: true,
            exists: true
        });

        emit IssuerAuthorized(_issuer, _name, _department);
    }

    function getCurrentCredentialId() external view returns (uint256) {
        return _credentialIdCounter.current();
    }

    function getStats()
        external
        view
        returns (
            uint256 totalCredentials,
            uint256 totalIssuers,
            uint256 activeCredentials
        )
    {
        totalCredentials = allCredentialIds.length;
        totalIssuers = allIssuerAddresses.length;

        for (uint256 i = 0; i < allCredentialIds.length; i++) {
            uint256 credId = allCredentialIds[i];
            if (
                !credentials[credId].isRevoked &&
                block.timestamp <= credentials[credId].expiresAt
            ) {
                activeCredentials++;
            }
        }
    }
}
