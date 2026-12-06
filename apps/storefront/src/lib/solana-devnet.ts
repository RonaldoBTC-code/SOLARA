import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js'
import { Buffer } from 'buffer'
import bs58 from 'bs58'

const genesisHash = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG'
const mint = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')
const recipient = new PublicKey('Wdip4qTLHXX7rLQxx31HnmLf55GJzMNXyCJB8ko7ZoJ')
const tokenProgram = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
const associatedTokenProgram = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
const amount = 1_000_000n
const decimals = 6
const connection = new Connection('https://api.devnet.solana.com', {
  commitment: 'confirmed',
  disableRetryOnRateLimit: true,
  fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(12000) }),
})

function tokenAccount(owner: PublicKey) {
  return PublicKey.findProgramAddressSync([owner.toBuffer(), tokenProgram.toBuffer(), mint.toBuffer()], associatedTokenProgram)[0]
}

const destination = tokenAccount(recipient)

type PhantomProvider = {
  isPhantom?: boolean
  connect(): Promise<{ publicKey: { toBase58(): string } }>
  signTransaction(transaction: Transaction): Promise<Transaction>
}

export type DevnetReceipt = {
  signature: string
  payer: string
  reference: string
  lastValidBlockHeight: number
}

export type DevnetResult = 'pending' | 'finalized' | 'failed' | 'expired'

export function isDevnetReceipt(value: unknown): value is DevnetReceipt {
  if (!value || typeof value !== 'object') return false
  const receipt = value as Partial<DevnetReceipt>
  try {
    return typeof receipt.signature === 'string' && bs58.decode(receipt.signature).length === 64
      && typeof receipt.payer === 'string' && new PublicKey(receipt.payer).toBase58() === receipt.payer
      && typeof receipt.reference === 'string' && new PublicKey(receipt.reference).toBase58() === receipt.reference
      && Number.isSafeInteger(receipt.lastValidBlockHeight) && Number(receipt.lastValidBlockHeight) > 0
  } catch {
    return false
  }
}

async function assertDevnet() {
  if (await connection.getGenesisHash() !== genesisHash) throw new Error('No se pudo verificar Solana Devnet.')
}

export function buildDevnetTransfer(payer: PublicKey, reference: PublicKey, blockhash: string) {
  // SPL Token TransferChecked: instruction discriminator, u64 amount, u8 decimals.
  const data = Buffer.alloc(10)
  data[0] = 12
  new DataView(data.buffer, data.byteOffset, data.byteLength).setBigUint64(1, amount, true)
  data[9] = decimals

  return new Transaction({ feePayer: payer, recentBlockhash: blockhash }).add(new TransactionInstruction({
    programId: tokenProgram,
    data,
    keys: [
      { pubkey: tokenAccount(payer), isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: destination, isSigner: false, isWritable: true },
      { pubkey: payer, isSigner: true, isWritable: false },
      { pubkey: reference, isSigner: false, isWritable: false },
    ],
  }))
}

export async function signDevnetPayment(onSigned: (receipt: DevnetReceipt) => void) {
  const provider = (window as Window & { phantom?: { solana?: PhantomProvider } }).phantom?.solana
  if (!provider?.isPhantom) throw new Error('Abre esta página en un navegador con la extensión Phantom.')
  await assertDevnet()
  const { publicKey } = await provider.connect()
  const payer = new PublicKey(publicKey.toBase58())
  if (payer.equals(recipient)) throw new Error('Elige una cuenta de Phantom distinta de la cuenta receptora de pruebas.')

  const source = tokenAccount(payer)
  const [sourceInfo, destinationInfo, lamports, block] = await Promise.all([
    connection.getAccountInfo(source),
    connection.getAccountInfo(destination),
    connection.getBalance(payer),
    connection.getLatestBlockhash(),
  ])
  if (!sourceInfo || BigInt((await connection.getTokenAccountBalance(source)).value.amount) < amount) {
    throw new Error('La cuenta de Phantom necesita al menos 1 USDC de Solana Devnet.')
  }
  if (!destinationInfo?.owner.equals(tokenProgram)) {
    throw new Error('La cuenta receptora de Devnet no está disponible.')
  }

  const reference = Keypair.generate().publicKey
  const transaction = buildDevnetTransfer(payer, reference, block.blockhash)
  const expectedMessage = transaction.serializeMessage()
  const fee = (await connection.getFeeForMessage(transaction.compileMessage())).value
  if (fee === null) throw new Error('Devnet no devolvió la comisión de red. Inténtalo de nuevo.')
  if (lamports < fee) throw new Error('La cuenta de Phantom necesita SOL de Devnet para la comisión de red.')

  const signed = await provider.signTransaction(transaction)
  if (!signed.signature || !expectedMessage.equals(signed.serializeMessage()) || !signed.verifySignatures()) {
    throw new Error('La firma de Phantom no coincide con la transferencia de prueba.')
  }
  const receipt = {
    signature: bs58.encode(signed.signature),
    payer: payer.toBase58(),
    reference: reference.toBase58(),
    lastValidBlockHeight: block.lastValidBlockHeight,
  }
  // Save the signature before broadcasting, so a lost RPC response cannot trigger another transfer.
  const serialized = signed.serialize()
  onSigned(receipt)
  await connection.sendRawTransaction(serialized, { maxRetries: 3, preflightCommitment: 'confirmed' })
  return receipt
}

export async function checkDevnetPayment(receipt: DevnetReceipt): Promise<DevnetResult> {
  await assertDevnet()
  const status = (await connection.getSignatureStatuses([receipt.signature], { searchTransactionHistory: true })).value[0]
  if (status?.err) return 'failed'
  if (!status) {
    return await connection.getBlockHeight('finalized') > receipt.lastValidBlockHeight ? 'expired' : 'pending'
  }
  if (status.confirmationStatus !== 'finalized') return 'pending'

  const parsed = await connection.getParsedTransaction(receipt.signature, {
    commitment: 'finalized', maxSupportedTransactionVersion: 0,
  })
  if (!parsed) return 'pending'
  const { accountKeys, instructions } = parsed.transaction.message
  const source = tokenAccount(new PublicKey(receipt.payer)).toBase58()
  const referenceFound = accountKeys.some(({ pubkey, signer, writable }) =>
    pubkey.toBase58() === receipt.reference && !signer && !writable)
  const payerSigned = accountKeys.some(({ pubkey, signer }) => pubkey.toBase58() === receipt.payer && signer)
  const transferFound = instructions.some((ix) => {
    if (!('parsed' in ix) || !ix.programId.equals(tokenProgram) || ix.parsed?.type !== 'transferChecked') return false
    const info = ix.parsed.info
    return info.source === source && info.destination === destination.toBase58() && info.mint === mint.toBase58()
      && info.tokenAmount?.amount === amount.toString() && info.tokenAmount?.decimals === decimals
  })
  return parsed.meta && !parsed.meta.err && referenceFound && payerSigned && transferFound ? 'finalized' : 'failed'
}
