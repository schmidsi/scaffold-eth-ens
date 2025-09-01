"use client";

import { useEffect, useState } from "react";
import type { NextPage } from "next";
import { createPublicClient, http } from "viem";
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
        </div>

        <div className="grow bg-base-300 w-full mt-16 px-8 py-12">
          <div className="flex justify-center items-center gap-12 flex-col md:flex-row"></div>
        </div>
      </div>
    </>
  );
};

export default Home;
