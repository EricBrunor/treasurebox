"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

import { TreasureBoxAddresses } from "@/abi/TreasureBoxAddresses";
import { TreasureBoxABI } from "@/abi/TreasureBoxABI";

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

type TreasureBoxInfoType = {
  abi: typeof TreasureBoxABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getTreasureBoxByChainId(
  chainId: number | undefined
): TreasureBoxInfoType {
  if (!chainId) {
    return { abi: TreasureBoxABI.abi };
  }

  const entry =
    TreasureBoxAddresses[chainId.toString() as keyof typeof TreasureBoxAddresses];

  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: TreasureBoxABI.abi, chainId };
  }

  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: TreasureBoxABI.abi,
  };
}

export const useTreasureBox = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [rewardTypeHandle, setRewardTypeHandle] = useState<string | undefined>(undefined);
  const [rewardAmountHandle, setRewardAmountHandle] = useState<string | undefined>(undefined);
  const [clearRewardType, setClearRewardType] = useState<ClearValueType | undefined>(undefined);
  const [clearRewardAmount, setClearRewardAmount] = useState<ClearValueType | undefined>(undefined);
  const [isOpening, setIsOpening] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const clearRewardTypeRef = useRef<ClearValueType>(undefined);
  const clearRewardAmountRef = useRef<ClearValueType>(undefined);
  const treasureBoxRef = useRef<TreasureBoxInfoType | undefined>(undefined);
  const isOpeningRef = useRef<boolean>(isOpening);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isRefreshingRef = useRef<boolean>(isRefreshing);

  const isDecrypted = rewardTypeHandle && rewardTypeHandle === clearRewardTypeRef.current?.handle &&
                      rewardAmountHandle && rewardAmountHandle === clearRewardAmountRef.current?.handle;

  const treasureBox = useMemo(() => {
    const c = getTreasureBoxByChainId(chainId);
    treasureBoxRef.current = c;

    // Only show message when chainId is defined and address is not configured
    if (chainId !== undefined && !c.address) {
      setMessage(`TreasureBox deployment not found for chainId=${chainId}.`);
    } else {
      // Clear message when chainId is undefined or address exists
      setMessage("");
    }

    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!treasureBox) {
      return undefined;
    }
    return (Boolean(treasureBox.address) && treasureBox.address !== ethers.ZeroAddress);
  }, [treasureBox]);

  const canOpen = useMemo(() => {
    return (
      treasureBox.address &&
      instance &&
      ethersSigner &&
      !isOpening &&
      !isRefreshing
    );
  }, [treasureBox.address, instance, ethersSigner, isOpening, isRefreshing]);

  const canDecrypt = useMemo(() => {
    return (
      treasureBox.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isDecrypting &&
      rewardTypeHandle &&
      rewardAmountHandle &&
      rewardTypeHandle !== ethers.ZeroHash &&
      rewardAmountHandle !== ethers.ZeroHash &&
      (rewardTypeHandle !== clearRewardTypeRef.current?.handle || rewardAmountHandle !== clearRewardAmountRef.current?.handle)
    );
  }, [
    treasureBox.address,
    instance,
    ethersSigner,
    isRefreshing,
    isDecrypting,
    rewardTypeHandle,
    rewardAmountHandle,
    clearRewardTypeRef,
    clearRewardAmountRef,
  ]);

  const canRefresh = useMemo(() => {
    return treasureBox.address && ethersReadonlyProvider && !isRefreshing;
  }, [treasureBox.address, ethersReadonlyProvider, isRefreshing]);

  const refreshHandles = useCallback(() => {
    console.log("[useTreasureBox] call refreshHandles()");
    if (isRefreshingRef.current) {
      return;
    }

    if (
      !treasureBoxRef.current ||
      !treasureBoxRef.current?.chainId ||
      !treasureBoxRef.current?.address ||
      !ethersReadonlyProvider
    ) {
      setRewardTypeHandle(undefined);
      setRewardAmountHandle(undefined);
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = treasureBoxRef.current.chainId;
    const thisTreasureBoxAddress = treasureBoxRef.current.address;

    const thisTreasureBoxContract = new ethers.Contract(
      thisTreasureBoxAddress,
      treasureBoxRef.current.abi,
      ethersReadonlyProvider
    );

    Promise.all([
      thisTreasureBoxContract.getRewardType(),
      thisTreasureBoxContract.getRewardAmount(),
    ])
      .then(([rewardType, rewardAmount]) => {
        console.log("[useTreasureBox] getRewardType()=" + rewardType);
        console.log("[useTreasureBox] getRewardAmount()=" + rewardAmount);
        if (
          sameChain.current(thisChainId) &&
          thisTreasureBoxAddress === treasureBoxRef.current?.address
        ) {
          setRewardTypeHandle(rewardType);
          setRewardAmountHandle(rewardAmount);
        }

        isRefreshingRef.current = false;
        setIsRefreshing(false);
      })
      .catch((e) => {
        setMessage("TreasureBox contract call failed! error=" + e);

        isRefreshingRef.current = false;
        setIsRefreshing(false);
      });
  }, [ethersReadonlyProvider, ethersSigner, sameChain]);

  useEffect(() => {
    refreshHandles();
  }, [refreshHandles]);

  const openTreasureBox = useCallback(() => {
    if (isOpeningRef.current || isRefreshingRef.current) {
      return;
    }

    if (!treasureBox.address || !instance || !ethersSigner) {
      return;
    }

    const thisChainId = chainId;
    const thisTreasureBoxAddress = treasureBox.address;
    const thisEthersSigner = ethersSigner;
    const thisTreasureBoxContract = new ethers.Contract(
      thisTreasureBoxAddress,
      treasureBox.abi,
      thisEthersSigner
    );

    isOpeningRef.current = true;
    setIsOpening(true);
    setMessage("Generating encrypted random number...");

    const run = async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));

      const isStale = () =>
        thisTreasureBoxAddress !== treasureBoxRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisEthersSigner);

      try {
        // Generate a random number between 0-99
        const randomValue = Math.floor(Math.random() * 100);
        
        const input = instance.createEncryptedInput(
          thisTreasureBoxAddress,
          thisEthersSigner.address
        );
        input.add32(randomValue);

        setMessage("Encrypting random number...");
        const enc = await input.encrypt();

        if (isStale()) {
          setMessage("Ignore openTreasureBox");
          return;
        }

        setMessage("Calling openTreasureBox...");

        const tx: ethers.TransactionResponse =
          await thisTreasureBoxContract.openTreasureBox(
            enc.handles[0],
            enc.inputProof
          );

        setMessage(`Wait for tx:${tx.hash}...`);

        const receipt = await tx.wait();

        setMessage(`Treasure box opened! status=${receipt?.status}`);

        if (isStale()) {
          setMessage("Ignore openTreasureBox");
          return;
        }

        refreshHandles();
      } catch (e) {
        setMessage(`openTreasureBox Failed! error=${e}`);
      } finally {
        isOpeningRef.current = false;
        setIsOpening(false);
      }
    };

    run();
  }, [
    ethersSigner,
    treasureBox.address,
    treasureBox.abi,
    instance,
    chainId,
    refreshHandles,
    sameChain,
    sameSigner,
  ]);

  const decryptRewards = useCallback(() => {
    if (isRefreshingRef.current || isDecryptingRef.current) {
      return;
    }

    if (!treasureBox.address || !instance || !ethersSigner) {
      return;
    }

    if (
      rewardTypeHandle === clearRewardTypeRef.current?.handle &&
      rewardAmountHandle === clearRewardAmountRef.current?.handle
    ) {
      return;
    }

    if (!rewardTypeHandle || !rewardAmountHandle) {
      setClearRewardType(undefined);
      setClearRewardAmount(undefined);
      clearRewardTypeRef.current = undefined;
      clearRewardAmountRef.current = undefined;
      return;
    }

    if (rewardTypeHandle === ethers.ZeroHash || rewardAmountHandle === ethers.ZeroHash) {
      setClearRewardType({ handle: rewardTypeHandle, clear: BigInt(0) });
      setClearRewardAmount({ handle: rewardAmountHandle, clear: BigInt(0) });
      clearRewardTypeRef.current = { handle: rewardTypeHandle, clear: BigInt(0) };
      clearRewardAmountRef.current = { handle: rewardAmountHandle, clear: BigInt(0) };
      return;
    }

    const thisChainId = chainId;
    const thisTreasureBoxAddress = treasureBox.address;
    const thisRewardTypeHandle = rewardTypeHandle;
    const thisRewardAmountHandle = rewardAmountHandle;
    const thisEthersSigner = ethersSigner;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("Start decrypt...");

    const run = async () => {
      const isStale = () =>
        thisTreasureBoxAddress !== treasureBoxRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisEthersSigner);

      try {
        const sig: FhevmDecryptionSignature | null =
          await FhevmDecryptionSignature.loadOrSign(
            instance,
            [treasureBox.address as `0x${string}`],
            ethersSigner,
            fhevmDecryptionSignatureStorage
          );

        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return;
        }

        if (isStale()) {
          setMessage("Ignore FHEVM decryption");
          return;
        }

        setMessage("Call FHEVM userDecrypt...");

        const res = await instance.userDecrypt(
          [
            { handle: thisRewardTypeHandle, contractAddress: thisTreasureBoxAddress },
            { handle: thisRewardAmountHandle, contractAddress: thisTreasureBoxAddress },
          ],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        setMessage("FHEVM userDecrypt completed!");

        if (isStale()) {
          setMessage("Ignore FHEVM decryption");
          return;
        }

        const resRecord = res as Record<string, string | bigint | boolean>;
        setClearRewardType({ handle: thisRewardTypeHandle, clear: resRecord[thisRewardTypeHandle] });
        setClearRewardAmount({ handle: thisRewardAmountHandle, clear: resRecord[thisRewardAmountHandle] });
        clearRewardTypeRef.current = {
          handle: thisRewardTypeHandle,
          clear: resRecord[thisRewardTypeHandle],
        };
        clearRewardAmountRef.current = {
          handle: thisRewardAmountHandle,
          clear: resRecord[thisRewardAmountHandle],
        };

        const rewardType = Number(resRecord[thisRewardTypeHandle]);
        const rewardAmount = Number(resRecord[thisRewardAmountHandle]);
        const rewardNames = ["None", "Token", "NFT", "Points"];
        setMessage(
          `Reward: ${rewardNames[rewardType] || "Unknown"} (${rewardAmount})`
        );
      } finally {
        isDecryptingRef.current = false;
        setIsDecrypting(false);
      }
    };

    run();
  }, [
    fhevmDecryptionSignatureStorage,
    ethersSigner,
    treasureBox.address,
    instance,
    rewardTypeHandle,
    rewardAmountHandle,
    chainId,
    sameChain,
    sameSigner,
  ]);

  return {
    contractAddress: treasureBox.address,
    canOpen,
    canDecrypt,
    canRefresh,
    openTreasureBox,
    decryptRewards,
    refreshHandles,
    isDecrypted,
    message,
    rewardType: clearRewardType?.clear,
    rewardAmount: clearRewardAmount?.clear,
    rewardTypeHandle,
    rewardAmountHandle,
    isDecrypting,
    isRefreshing,
    isOpening,
    isDeployed,
  };
};

