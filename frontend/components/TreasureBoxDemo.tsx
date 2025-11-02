"use client";

import { useState, useEffect } from "react";
import { useFhevm } from "../fhevm/useFhevm";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useTreasureBox } from "@/hooks/useTreasureBox";

export const TreasureBoxDemo = () => {
  const [isBoxOpening, setIsBoxOpening] = useState(false);
  const [isBoxOpen, setIsBoxOpen] = useState(false);
  const [isBoxClosing, setIsBoxClosing] = useState(false);
  
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const treasureBox = useTreasureBox({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  // 处理打开宝箱的动画
  const handleOpenTreasureBox = async () => {
    setIsBoxOpening(true);
    setIsBoxOpen(true);
    
    // 等待动画完成后再调用实际的打开函数
    setTimeout(async () => {
      await treasureBox.openTreasureBox();
      setTimeout(() => {
        setIsBoxOpening(false);
      }, 1000);
    }, 800);
  };

  // 当解密成功后重置宝箱状态
  useEffect(() => {
    if (treasureBox.isDecrypted && isBoxOpen) {
      // 延迟一段时间后开始关闭宝箱动画
      const timer = setTimeout(() => {
        setIsBoxClosing(true);
        // 等待关闭动画完成后重置状态
        setTimeout(() => {
          setIsBoxOpen(false);
          setIsBoxClosing(false);
        }, 600); // 动画持续时间
      }, 2000); // 2秒后开始关闭
      
      return () => clearTimeout(timer);
    }
  }, [treasureBox.isDecrypted, isBoxOpen]);

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-2xl card-shadow p-12 max-w-md text-center">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Connect Your Wallet</h2>
          <p className="text-gray-600 mb-8">Please connect your MetaMask wallet to access the Treasure Box lottery system</p>
          <button
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 px-6 rounded-xl transition-colors duration-200 flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isConnected}
            onClick={connect}
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M22.05 9.528l-9.8-9.528-9.75 9.528 1.85 1.528 1.85-1.528v10.472c0 1.104.896 2 2 2h10c1.104 0 2-.896 2-2v-10.472l1.85 1.528 1.85-1.528zm-14.05 8.472v-6h4v6h-4z"/>
            </svg>
            <span>Connect MetaMask</span>
          </button>
        </div>
      </div>
    );
  }

  // Only show deployment error when chainId is defined and contract is not deployed
  if (chainId !== undefined && treasureBox.isDeployed === false) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-2xl card-shadow p-10 max-w-xl">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Contract Not Deployed</h3>
              <p className="text-gray-600 mb-1">
                The TreasureBox contract is not deployed on <span className="font-mono text-gray-900">chainId={chainId}</span>
              </p>
              <p className="text-gray-500 text-sm mt-3">
                Please deploy the contract first using the backend deployment script before accessing this application.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const rewardNames = ["None", "Token", "NFT", "Points"];

  return (
    <div className="space-y-6">
      {/* Status Message Banner */}
      {treasureBox.message && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-blue-800 text-sm font-medium">{treasureBox.message}</p>
          </div>
        </div>
      )}

      {/* Main Action Area */}
      <div className="bg-white rounded-2xl card-shadow p-8">
        <div className="text-center mb-8">
          {/* 宝箱动画 */}
          <div className={`treasure-box-container relative mx-auto mb-4 ${isBoxOpening ? 'opening' : ''}`} style={{ width: '200px', height: '200px', perspective: '1000px' }}>
            <svg viewBox="0 0 200 200" className="w-full h-full treasure-bounce">
              {/* 宝箱底部 */}
              <g>
                <rect x="40" y="100" width="120" height="80" fill="#8B4513" stroke="#654321" strokeWidth="3" rx="5"/>
                <rect x="45" y="105" width="110" height="70" fill="#A0522D" rx="3"/>
                <rect x="50" y="110" width="100" height="60" fill="#CD853F"/>
                {/* 锁扣 */}
                <rect x="90" y="130" width="20" height="30" fill="#FFD700" stroke="#DAA520" strokeWidth="2" rx="2"/>
                <circle cx="100" cy="145" r="5" fill="#8B6914"/>
              </g>
              
              {/* 宝箱顶盖（可动画） */}
              <g className={`treasure-box-lid ${isBoxOpen && !isBoxClosing ? 'opening' : ''} ${isBoxClosing ? 'closing' : ''}`} style={{ transformOrigin: '100px 100px' }}>
                <rect x="40" y="50" width="120" height="50" fill="#8B4513" stroke="#654321" strokeWidth="3" rx="5"/>
                <rect x="45" y="55" width="110" height="40" fill="#A0522D" rx="3"/>
                <rect x="50" y="60" width="100" height="30" fill="#CD853F"/>
                {/* 金色装饰条 */}
                <rect x="40" y="72" width="120" height="6" fill="#FFD700"/>
                <circle cx="60" cy="75" r="4" fill="#DAA520"/>
                <circle cx="100" cy="75" r="4" fill="#DAA520"/>
                <circle cx="140" cy="75" r="4" fill="#DAA520"/>
              </g>

              {/* 光芒效果（宝箱打开时显示） */}
              {isBoxOpen && !isBoxClosing && (
                <g className="treasure-shine">
                  <line x1="100" y1="100" x2="70" y2="40" stroke="#FFD700" strokeWidth="3" opacity="0.8"/>
                  <line x1="100" y1="100" x2="100" y2="30" stroke="#FFD700" strokeWidth="4" opacity="0.9"/>
                  <line x1="100" y1="100" x2="130" y2="40" stroke="#FFD700" strokeWidth="3" opacity="0.8"/>
                  <circle cx="100" cy="90" r="15" fill="#FFD700" opacity="0.6"/>
                  <circle cx="100" cy="90" r="10" fill="#FFF" opacity="0.8"/>
                </g>
              )}
            </svg>
          </div>
          
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Your Treasure Box</h2>
          <p className="text-gray-600">Open the box to discover encrypted rewards</p>
        </div>

        {/* Reward Display */}
        {treasureBox.isDecrypted && treasureBox.rewardType !== undefined && (
          <div className="mb-8 p-6 bg-green-50 border border-green-200 rounded-xl">
            <div className="flex items-center justify-center space-x-3 mb-3">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-2xl font-bold text-green-900">🎉 Reward Unlocked!</h3>
            </div>
            <div className="text-center">
              <p className="text-lg text-gray-700 mb-1">
                You received: <span className="font-bold text-green-700">{rewardNames[Number(treasureBox.rewardType)] || "Unknown"}</span>
              </p>
              <p className="text-3xl font-bold text-green-800">{String(treasureBox.rewardAmount || 0)}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-4">
          <button
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500 flex items-center justify-center space-x-2"
            disabled={!treasureBox.canOpen || isBoxOpening}
            onClick={handleOpenTreasureBox}
          >
            {treasureBox.isOpening || isBoxOpening ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Opening Treasure Box...</span>
              </>
            ) : treasureBox.canOpen ? (
              <>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span>🎁 Open Treasure Box</span>
              </>
            ) : (
              <span>Unable to Open</span>
            )}
          </button>

          <button
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500 flex items-center justify-center space-x-2"
            disabled={!treasureBox.canDecrypt}
            onClick={treasureBox.decryptRewards}
          >
            {treasureBox.isDecrypting ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Decrypting Rewards...</span>
              </>
            ) : treasureBox.isDecrypted ? (
              <>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Rewards Decrypted: {rewardNames[Number(treasureBox.rewardType) || 0]} ({treasureBox.rewardAmount || 0})</span>
              </>
            ) : treasureBox.canDecrypt ? (
              <>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <span>🔓 Decrypt Rewards</span>
              </>
            ) : (
              <span>Nothing to Decrypt</span>
            )}
          </button>

          <button
            className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500 flex items-center justify-center space-x-2"
            disabled={!treasureBox.canRefresh}
            onClick={treasureBox.refreshHandles}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>{treasureBox.canRefresh ? "🔄 Refresh Handles" : "Treasure Box Unavailable"}</span>
          </button>
        </div>
      </div>

      {/* Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Connection Info */}
        <div className="bg-white rounded-xl card-shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <h3 className="text-lg font-bold text-gray-900">Connection Details</h3>
          </div>
          <div className="space-y-3">
            <InfoRow label="Chain ID" value={chainId !== undefined ? chainId : "Not available"} />
            <InfoRow 
              label="Wallet Address" 
              value={ethersSigner ? shortenAddress(ethersSigner.address) : "Not connected"} 
              fullValue={ethersSigner ? ethersSigner.address : undefined}
            />
            <InfoRow label="FHEVM Instance" value={fhevmInstance ? "Ready" : "Not initialized"} status={fhevmInstance ? "success" : "pending"} />
          </div>
        </div>

        {/* Contract Info */}
        <div className="bg-white rounded-xl card-shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-bold text-gray-900">Contract Information</h3>
          </div>
          <div className="space-y-3">
            <InfoRow 
              label="Contract Address" 
              value={treasureBox.contractAddress ? shortenAddress(treasureBox.contractAddress) : "Not deployed"} 
              fullValue={treasureBox.contractAddress}
            />
          </div>
        </div>
      </div>

      {/* Encrypted Data Section */}
      <div className="bg-white rounded-xl card-shadow p-6">
        <div className="flex items-center space-x-2 mb-4">
          <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="text-lg font-bold text-gray-900">Encrypted Reward Data</h3>
        </div>
        <div className="space-y-3">
          <InfoRow 
            label="Reward Type Handle" 
            value={treasureBox.rewardTypeHandle ? shortenHandle(treasureBox.rewardTypeHandle) : "Not available"} 
            fullValue={treasureBox.rewardTypeHandle}
          />
          <InfoRow 
            label="Reward Amount Handle" 
            value={treasureBox.rewardAmountHandle ? shortenHandle(treasureBox.rewardAmountHandle) : "Not available"} 
            fullValue={treasureBox.rewardAmountHandle}
          />
          {treasureBox.isDecrypted && (
            <>
              <div className="pt-3 border-t border-gray-200">
                <InfoRow 
                  label="Decrypted Type" 
                  value={treasureBox.rewardType !== undefined ? rewardNames[Number(treasureBox.rewardType)] || "Unknown" : "Not decrypted"}
                  status="success"
                />
                <InfoRow 
                  label="Decrypted Amount" 
                  value={treasureBox.rewardAmount !== undefined ? String(treasureBox.rewardAmount) : "Not decrypted"}
                  status="success"
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper Components
function InfoRow({ 
  label, 
  value, 
  fullValue, 
  status 
}: { 
  label: string; 
  value: string | number; 
  fullValue?: string;
  status?: "success" | "pending" | "error";
}) {
  return (
    <div className="flex items-start justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm font-medium text-gray-600">{label}</span>
      <div className="flex items-center space-x-2">
        {status && (
          <span className={`w-2 h-2 rounded-full ${
            status === "success" ? "bg-green-500" : 
            status === "pending" ? "bg-yellow-500" : 
            "bg-red-500"
          }`} />
        )}
        <span 
          className="text-sm font-mono text-gray-900 text-right max-w-xs truncate" 
          title={fullValue || String(value)}
        >
          {value}
        </span>
      </div>
    </div>
  );
}

// Helper Functions
function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function shortenHandle(handle: string): string {
  if (!handle || handle.length < 20) return handle;
  return `${handle.slice(0, 10)}...${handle.slice(-10)}`;
}

