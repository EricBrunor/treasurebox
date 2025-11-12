// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, ebool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title TreasureBox - Encrypted Lottery and Reward Distribution System
/// @author TreasureBox DApp
/// @notice A DApp that performs probability-based lottery and reward distribution in encrypted state
/// @dev Uses FHEVM for fully homomorphic encryption operations
contract TreasureBox is ZamaEthereumConfig {
    // Reward types: 0 = None, 1 = Token, 2 = NFT, 3 = Points
    euint32 private _rewardType;
    euint32 private _rewardAmount;
    
    // Events
    event TreasureOpened(address indexed user);
    
    /// @notice Returns the encrypted reward type
    /// @return The encrypted reward type
    function getRewardType() external view returns (euint32) {
        return _rewardType;
    }
    
    /// @notice Returns the encrypted reward amount
    /// @return The encrypted reward amount
    function getRewardAmount() external view returns (euint32) {
        return _rewardAmount;
    }
    
    /// @notice Opens a treasure box with encrypted random number
    /// @param encryptedRandom The encrypted random number from client
    /// @param inputProof The input proof for the encrypted random number
    /// @dev Performs lottery logic in encrypted state and generates encrypted reward
    function openTreasureBox(
        externalEuint32 encryptedRandom,
        bytes calldata inputProof
    ) external {
        // Convert external encrypted input to internal euint32
        euint32 random = FHE.fromExternal(encryptedRandom, inputProof);
        
        // Perform lottery logic in encrypted state
        // Probability distribution:
        // - 0-49: None (0)
        // - 50-79: Token (1) with amount 10-100
        // - 80-94: NFT (2) with amount 1
        // - 95-99: Points (3) with amount 50-500
        
        // Check if random < 50 (None reward)
        ebool isNone = FHE.lt(random, FHE.asEuint32(50));
        
        // Check if 50 <= random < 80 (Token reward)
        // Use FHE.not(FHE.lt()) to implement >= (greater than or equal)
        ebool isTokenLower = FHE.not(FHE.lt(random, FHE.asEuint32(50)));
        ebool isTokenUpper = FHE.lt(random, FHE.asEuint32(80));
        ebool isToken = FHE.and(isTokenLower, isTokenUpper);
        
        // Check if 80 <= random < 95 (NFT reward)
        ebool isNFTLower = FHE.not(FHE.lt(random, FHE.asEuint32(80)));
        ebool isNFTUpper = FHE.lt(random, FHE.asEuint32(95));
        ebool isNFT = FHE.and(isNFTLower, isNFTUpper);
        
        // Check if 95 <= random < 100 (Points reward)
        ebool isPointsLower = FHE.not(FHE.lt(random, FHE.asEuint32(95)));
        ebool isPointsUpper = FHE.lt(random, FHE.asEuint32(100));
        ebool isPoints = FHE.and(isPointsLower, isPointsUpper);
        
        // Calculate reward type using encrypted selection
        // rewardType = 0 if isNone, 1 if isToken, 2 if isNFT, 3 if isPoints
        euint32 rewardType = FHE.select(isNone, FHE.asEuint32(0), 
                           FHE.select(isToken, FHE.asEuint32(1),
                           FHE.select(isNFT, FHE.asEuint32(2), 
                           FHE.select(isPoints, FHE.asEuint32(3), FHE.asEuint32(0)))));
        
        // Calculate reward amount based on type
        // Since FHE has limited math operations (no div/mod), we use simpler calculations
        // For Token: amount = 10 + (random - 50), which gives 10-29 range
        // For NFT: amount = 1
        // For Points: amount = 50 + (random - 95) * 2, which gives 50-59 range
        euint32 tokenBase = FHE.sub(random, FHE.asEuint32(50));
        euint32 tokenAmount = FHE.add(FHE.asEuint32(10), tokenBase);
        
        euint32 pointsBase = FHE.sub(random, FHE.asEuint32(95));
        euint32 pointsMul = FHE.mul(pointsBase, FHE.asEuint32(2));
        euint32 pointsAmount = FHE.add(FHE.asEuint32(50), pointsMul);
        
        euint32 rewardAmount = FHE.select(
            isNone,
            FHE.asEuint32(0),
            FHE.select(
                isToken,
                tokenAmount,
                FHE.select(
                    isNFT,
                    FHE.asEuint32(1),
                    pointsAmount
                )
            )
        );
        
        // Store encrypted reward
        _rewardType = rewardType;
        _rewardAmount = rewardAmount;
        
        // Grant ACL permissions for decryption
        FHE.allowThis(_rewardType);
        FHE.allow(_rewardType, msg.sender);
        FHE.allowThis(_rewardAmount);
        FHE.allow(_rewardAmount, msg.sender);
        
        // Emit event
        emit TreasureOpened(msg.sender);
    }
}

