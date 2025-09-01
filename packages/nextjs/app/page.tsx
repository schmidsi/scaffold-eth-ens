"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { NextPage } from "next";
import { createPublicClient, http } from "viem";
import { mainnet } from "viem/chains";
import { normalize } from "viem/ens";
import { useAccount } from "wagmi";
import { BugAntIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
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

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const [ensProfile, setEnsProfile] = useState<ENSProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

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
          setIsLoadingProfile(false);
          return;
        }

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
          <h1 className="text-center">
            <span className="block text-2xl mb-2">Welcome to</span>
            <span className="block text-4xl font-bold">Scaffold-ETH 2</span>
          </h1>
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
          </div>

          <p className="text-center text-lg">
            Get started by editing{" "}
            <code className="italic bg-base-300 text-base font-bold max-w-full break-words break-all inline-block">
              packages/nextjs/app/page.tsx
            </code>
          </p>
          <p className="text-center text-lg">
            Edit your smart contract{" "}
            <code className="italic bg-base-300 text-base font-bold max-w-full break-words break-all inline-block">
              YourContract.sol
            </code>{" "}
            in{" "}
            <code className="italic bg-base-300 text-base font-bold max-w-full break-words break-all inline-block">
              packages/hardhat/contracts
            </code>
          </p>
        </div>

        <div className="grow bg-base-300 w-full mt-16 px-8 py-12">
          <div className="flex justify-center items-center gap-12 flex-col md:flex-row">
            <div className="flex flex-col bg-base-100 px-10 py-10 text-center items-center max-w-xs rounded-3xl">
              <BugAntIcon className="h-8 w-8 fill-secondary" />
              <p>
                Tinker with your smart contract using the{" "}
                <Link href="/debug" passHref className="link">
                  Debug Contracts
                </Link>{" "}
                tab.
              </p>
            </div>
            <div className="flex flex-col bg-base-100 px-10 py-10 text-center items-center max-w-xs rounded-3xl">
              <MagnifyingGlassIcon className="h-8 w-8 fill-secondary" />
              <p>
                Explore your local transactions with the{" "}
                <Link href="/blockexplorer" passHref className="link">
                  Block Explorer
                </Link>{" "}
                tab.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Home;
