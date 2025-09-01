"use client";

import { useEffect, useState } from "react";
import { addEnsContracts } from "@ensdomains/ensjs";
import { setTextRecord } from "@ensdomains/ensjs/wallet";
import type { NextPage } from "next";
import { createPublicClient, createWalletClient, custom, http } from "viem";
import { mainnet } from "viem/chains";
import { normalize } from "viem/ens";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";

const publicClient = createPublicClient({
  chain: mainnet,
  transport: http(),
});

interface ENSProfile {
  name?: string;
  bio?: string;
  url?: string;
  location?: string;
}

const commonTextRecordKeys = [
  "description",
  "url",
  "email",
  "twitter",
  "github",
  "discord",
  "telegram",
  "location",
  "avatar",
  "header",
  "com.twitter",
  "com.github",
  "com.discord",
];

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const [ensProfile, setEnsProfile] = useState<ENSProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [connectedEnsName, setConnectedEnsName] = useState<string | null>(null);
  const [textRecordKey, setTextRecordKey] = useState("");
  const [textRecordValue, setTextRecordValue] = useState("");
  const [isSettingRecord, setIsSettingRecord] = useState(false);

  useEffect(() => {
    const fetchENSProfile = async () => {
      if (!connectedAddress) {
        setEnsProfile(null);
        return;
      }

      setIsLoadingProfile(true);
      try {
        // First get the ENS name for the address
        const ensName = await publicClient.getEnsName({
          address: connectedAddress,
        });

        if (!ensName) {
          setEnsProfile(null);
          setConnectedEnsName(null);
          setIsLoadingProfile(false);
          return;
        }

        setConnectedEnsName(ensName);

        // Fetch text records from ENS
        const [name, bio, url, location] = await Promise.all([
          publicClient.getEnsText({
            name: normalize(ensName),
            key: "name",
          }),
          publicClient.getEnsText({
            name: normalize(ensName),
            key: "description",
          }),
          publicClient.getEnsText({
            name: normalize(ensName),
            key: "url",
          }),
          publicClient.getEnsText({
            name: normalize(ensName),
            key: "location",
          }),
        ]);

        setEnsProfile({
          name: name || undefined,
          bio: bio || undefined,
          url: url || undefined,
          location: location || undefined,
        });
      } catch (error) {
        console.error("Error fetching ENS profile:", error);
        setEnsProfile(null);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchENSProfile();
  }, [connectedAddress]);

  return (
    <>
      <div className="flex items-center flex-col grow pt-10">
        <div className="px-5">
          <div className="flex justify-center items-center space-x-2 flex-col">
            <p className="my-2 font-medium">Connected Address:</p>
            <Address address={connectedAddress} />

            {/* ENS Profile Information */}
            {isLoadingProfile && (
              <div className="mt-4 text-center">
                <div className="loading loading-spinner loading-sm"></div>
                <p className="text-sm text-gray-500">Loading ENS profile...</p>
              </div>
            )}

            {!isLoadingProfile && ensProfile && (
              <div className="mt-6 p-4 bg-base-200 rounded-lg max-w-md w-full">
                <h3 className="text-lg font-bold mb-3">ENS Profile</h3>
                <div className="space-y-2">
                  {ensProfile.name && (
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-gray-600">Name:</span>
                      <span className="text-base">{ensProfile.name}</span>
                    </div>
                  )}
                  {ensProfile.bio && (
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-gray-600">Bio:</span>
                      <span className="text-base">{ensProfile.bio}</span>
                    </div>
                  )}
                  {ensProfile.url && (
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-gray-600">Website:</span>
                      <a
                        href={ensProfile.url.startsWith("http") ? ensProfile.url : `https://${ensProfile.url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base link link-primary"
                      >
                        {ensProfile.url}
                      </a>
                    </div>
                  )}
                  {ensProfile.location && (
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-gray-600">Location:</span>
                      <span className="text-base">{ensProfile.location}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!isLoadingProfile && connectedAddress && !ensProfile && (
              <div className="mt-4 text-sm text-gray-500">No ENS profile found for this address</div>
            )}

            {/* Set Text Record Form */}
            {connectedEnsName && (
              <div className="mt-6 p-4 bg-base-200 rounded-lg max-w-md w-full">
                <h3 className="text-lg font-bold mb-3">Set Text Record</h3>
                <p className="text-sm text-gray-600 mb-4">ENS Name: {connectedEnsName}</p>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Record Key</label>
                    <input
                      type="text"
                      value={textRecordKey}
                      onChange={e => setTextRecordKey(e.target.value)}
                      placeholder="e.g., twitter, github, description"
                      className="input input-bordered w-full mt-1"
                      list="record-keys"
                    />
                    <datalist id="record-keys">
                      {commonTextRecordKeys.map(key => (
                        <option key={key} value={key} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Record Value</label>
                    <input
                      type="text"
                      value={textRecordValue}
                      onChange={e => setTextRecordValue(e.target.value)}
                      placeholder="Enter the value for this record"
                      className="input input-bordered w-full mt-1"
                    />
                  </div>
                  <button
                    onClick={async () => {
                      if (!textRecordKey || !connectedEnsName || !window.ethereum) return;

                      setIsSettingRecord(true);
                      try {
                        // Create a wallet client using the browser's ethereum provider
                        const baseWalletClient = createWalletClient({
                          chain: mainnet,
                          transport: custom(window.ethereum),
                        });

                        // Request account if needed
                        const [account] = await baseWalletClient.requestAddresses();

                        // Get the resolver address for the name
                        const resolverAddress = await publicClient.getEnsResolver({
                          name: normalize(connectedEnsName),
                        });

                        if (!resolverAddress) {
                          throw new Error("No resolver found for this ENS name");
                        }

                        // Create a wallet client with ENS support
                        const walletClient = createWalletClient({
                          account,
                          chain: addEnsContracts(mainnet),
                          transport: custom(window.ethereum),
                        });

                        const hash = await setTextRecord(walletClient, {
                          name: connectedEnsName,
                          key: textRecordKey,
                          value: textRecordValue,
                          resolverAddress,
                        });

                        console.log("Transaction hash:", hash);

                        // Wait for transaction confirmation
                        const receipt = await publicClient.waitForTransactionReceipt({ hash });

                        if (receipt.status === "success") {
                          console.log("Text record set successfully!");
                          // Clear form
                          setTextRecordKey("");
                          setTextRecordValue("");
                          // Optionally refresh the profile
                          window.location.reload();
                        }
                      } catch (error) {
                        console.error("Error setting text record:", error);
                      } finally {
                        setIsSettingRecord(false);
                      }
                    }}
                    disabled={!textRecordKey || !textRecordValue || isSettingRecord}
                    className="btn btn-primary w-full"
                  >
                    {isSettingRecord ? (
                      <>
                        <span className="loading loading-spinner loading-sm"></span>
                        Setting Record...
                      </>
                    ) : (
                      "Set Text Record"
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grow bg-base-300 w-full mt-16 px-8 py-12">
          <div className="flex justify-center items-center gap-12 flex-col md:flex-row"></div>
        </div>
      </div>
    </>
  );
};

export default Home;
