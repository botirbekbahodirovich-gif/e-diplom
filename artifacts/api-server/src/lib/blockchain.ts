import { ethers } from "ethers";
import { createHash } from "crypto";
import { logger } from "./logger";

const SEPOLIA_RPC = process.env.ETHEREUM_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";

export interface AnchorResult {
  txHash: string;
  blockNumber: number;
  blockTimestamp: Date;
}

export interface BlockcertsCertificate {
  "@context": string[];
  type: string[];
  id: string;
  issuer: string;
  issuanceDate: string;
  credentialSubject: {
    id: string;
    name: string;
    email: string;
    degree: string;
    fieldOfStudy: string;
    institution: string;
    issueDate: string;
    graduationYear: number;
    gpa?: string;
  };
  signature?: {
    type: string;
    merkleRoot: string;
    targetHash: string;
    anchors: Array<{
      sourceId: string;
      type: string;
      chain: string;
    }>;
  };
  _certHash?: string;
}

export function buildBlockcertsDocument(params: {
  id: number;
  recipientName: string;
  recipientEmail: string;
  degree: string;
  fieldOfStudy: string;
  institution: string;
  issueDate: string;
  graduationYear: number;
  gpa?: string | null;
  txHash?: string | null;
  blockNumber?: number | null;
  certificateHash?: string | null;
}): BlockcertsCertificate {
  const doc: BlockcertsCertificate = {
    "@context": [
      "https://www.w3.org/2018/credentials/v1",
      "https://w3id.org/blockcerts/schema/3.0/context.json",
    ],
    type: ["VerifiableCredential", "BlockcertsCertificate"],
    id: `urn:uuid:diploma-${params.id}`,
    issuer: `did:web:${params.institution.toLowerCase().replace(/\s+/g, "-")}.edu.uz`,
    issuanceDate: new Date(params.issueDate).toISOString(),
    credentialSubject: {
      id: `mailto:${params.recipientEmail}`,
      name: params.recipientName,
      email: params.recipientEmail,
      degree: params.degree,
      fieldOfStudy: params.fieldOfStudy,
      institution: params.institution,
      issueDate: params.issueDate,
      graduationYear: params.graduationYear,
      ...(params.gpa ? { gpa: params.gpa } : {}),
    },
  };

  if (params.txHash) {
    doc.signature = {
      type: "MerkleProofSignature2019",
      merkleRoot: params.certificateHash || "",
      targetHash: params.certificateHash || "",
      anchors: [
        {
          sourceId: params.txHash,
          type: "ETHData",
          chain: "ethereumSepolia",
        },
      ],
    };
  }

  doc._certHash = params.certificateHash || undefined;

  return doc;
}

export function hashDocument(doc: BlockcertsCertificate): string {
  const normalized = JSON.stringify({
    id: doc.id,
    issuer: doc.issuer,
    issuanceDate: doc.issuanceDate,
    credentialSubject: doc.credentialSubject,
  });
  return "0x" + createHash("sha256").update(normalized).digest("hex");
}

export async function anchorToBlockchain(
  certHash: string
): Promise<AnchorResult> {
  const privateKey = process.env.ETHEREUM_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("ETHEREUM_PRIVATE_KEY environment variable not set. Please add it to anchor certificates on Sepolia.");
  }

  const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC);
  const wallet = new ethers.Wallet(privateKey, provider);

  logger.info({ certHash }, "Anchoring certificate hash to Sepolia blockchain");

  const tx = await wallet.sendTransaction({
    to: wallet.address,
    value: 0n,
    data: ethers.hexlify(ethers.toUtf8Bytes(`blockcerts:${certHash}`)),
  });

  const receipt = await tx.wait();

  if (!receipt) {
    throw new Error("Transaction failed — no receipt returned");
  }

  const block = await provider.getBlock(receipt.blockNumber);
  const blockTimestamp = block ? new Date(block.timestamp * 1000) : new Date();

  logger.info(
    { txHash: receipt.hash, blockNumber: receipt.blockNumber },
    "Certificate anchored successfully"
  );

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    blockTimestamp,
  };
}

export async function verifyOnBlockchain(
  txHash: string,
  certHash: string
): Promise<{ valid: boolean; blockNumber: number | null; message: string }> {
  try {
    const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC);
    const tx = await provider.getTransaction(txHash);

    if (!tx) {
      return { valid: false, blockNumber: null, message: "Transaction not found on Sepolia blockchain" };
    }

    const txData = ethers.toUtf8String(tx.data);
    const expectedData = `blockcerts:${certHash}`;

    if (!txData.includes(certHash)) {
      return {
        valid: false,
        blockNumber: tx.blockNumber,
        message: `Certificate hash mismatch. Expected: ${certHash.slice(0, 16)}...`,
      };
    }

    return {
      valid: true,
      blockNumber: tx.blockNumber,
      message: `Verified on Ethereum Sepolia at block ${tx.blockNumber}`,
    };
  } catch (err) {
    logger.warn({ err, txHash }, "Blockchain verification error");
    return {
      valid: false,
      blockNumber: null,
      message: err instanceof Error ? err.message : "Blockchain verification failed",
    };
  }
}
