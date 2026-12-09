import { ComputeBudgetInstruction, ComputeBudgetProgram, Connection, Keypair, PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js'
import { Buffer } from 'buffer'
import bs58 from 'bs58'

const genesisHash = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG'
const mint = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')
const recipient = new PublicKey('Wdip4qTLHXX7rLQxx31HnmLf55GJzMNXyCJB8ko7ZoJ')
const tokenProgram = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
const associatedTokenProgram = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
const lighthouseProgram = new PublicKey('L2TExMFKdjpN9kozasaurPirfHy9P8sbXoAN1qA3S95')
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

export const formatDevnetUsdc = (cents: number) => usdcNumber.format(cents / 100)

const usdcNumber = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 2 })

function toUsdcMinorUnits(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 1 || BigInt(cents) * 10_000n > 0xffffffffffffffffn) {
    throw new RangeError('Importe de prueba inválido.')
  }
  return BigInt(cents) * 10_000n
}

export function buildDevnetTransfer(payer: PublicKey, reference: PublicKey, blockhash: string, amountCents = 100) {
  // SPL Token TransferChecked: instruction discriminator, u64 amount, u8 decimals.
  const data = Buffer.alloc(10)
  data[0] = 12
  new DataView(data.buffer, data.byteOffset, data.byteLength).setBigUint64(1, toUsdcMinorUnits(amountCents), true)
  data[9] = decimals

  return new Transaction({ feePayer: payer, recentBlockhash: blockhash }).add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 100_000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 0 }),
    new TransactionInstruction({
      programId: tokenProgram,
      data,
      keys: [
        { pubkey: tokenAccount(payer), isSigner: false, isWritable: true },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: destination, isSigner: false, isWritable: true },
        { pubkey: payer, isSigner: true, isWritable: false },
        { pubkey: reference, isSigner: false, isWritable: false },
      ],
    }),
  )
}

export function matchesDevnetTransfer(expected: Transaction, signed: Transaction) {
  if (!expected.feePayer || !signed.feePayer?.equals(expected.feePayer)
      || signed.recentBlockhash !== expected.recentBlockhash) return false

  const before = expected.compileMessage()
  const after = signed.compileMessage()
  if (after.header.numRequiredSignatures !== 1 || after.accountKeys.some((key, index) =>
    after.isAccountWritable(index) && !before.accountKeys.some((original, originalIndex) =>
      key.equals(original) && before.isAccountWritable(originalIndex)))) return false

  let tokenInstructions = 0
  let limits = 0
  let prices = 0
  let assertions = 0
  const originalTransfer = expected.instructions.find((instruction) => instruction.programId.equals(tokenProgram))
  if (!originalTransfer) return false

  for (const instruction of signed.instructions) {
    if (instruction.programId.equals(tokenProgram)) {
      tokenInstructions++
      if (!instruction.data.equals(originalTransfer.data) || instruction.keys.length !== originalTransfer.keys.length
          || !instruction.keys.every(({ pubkey }, index) => pubkey.equals(originalTransfer.keys[index].pubkey))) return false
    } else if (instruction.programId.equals(ComputeBudgetProgram.programId)) {
      if (instruction.keys.length) return false
      const kind = ComputeBudgetInstruction.decodeInstructionType(instruction)
      if (kind === 'SetComputeUnitLimit') {
        limits++
        const { units } = ComputeBudgetInstruction.decodeSetComputeUnitLimit(instruction)
        if (units < 1 || units > 100_000) return false
      } else if (kind === 'SetComputeUnitPrice') {
        prices++
        if (ComputeBudgetInstruction.decodeSetComputeUnitPrice(instruction).microLamports !== 0n) return false
      } else return false
    } else if (instruction.programId.equals(lighthouseProgram)) {
      // Phantom may attach its account assertions. The message cannot add writable accounts or signers.
      assertions++
    } else return false
  }
  return tokenInstructions === 1 && limits <= 1 && prices <= 1 && assertions <= 3
}

export async function signDevnetPayment(onSigned: (receipt: DevnetReceipt) => void, amountCents = 100) {
  const amount = toUsdcMinorUnits(amountCents)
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
    throw new Error(`La cuenta de Phantom necesita al menos ${formatDevnetUsdc(amountCents)} USDC de Solana Devnet.`)
  }
  if (!destinationInfo?.owner.equals(tokenProgram)) {
    throw new Error('La cuenta receptora de Devnet no está disponible.')
  }

  const reference = Keypair.generate().publicKey
  const transaction = buildDevnetTransfer(payer, reference, block.blockhash, amountCents)
  const expected = buildDevnetTransfer(payer, reference, block.blockhash, amountCents)
  const fee = (await connection.getFeeForMessage(transaction.compileMessage())).value
  if (fee === null) throw new Error('Devnet no devolvió la comisión de red. Inténtalo de nuevo.')
  if (lamports < fee) throw new Error('La cuenta de Phantom necesita SOL de Devnet para la comisión de red.')

  const signed = await provider.signTransaction(transaction)
  if (!signed.signature || !signed.verifySignatures()) {
    throw new Error('Phantom no devolvió una firma válida para la cuenta conectada.')
  }
  if (!matchesDevnetTransfer(expected, signed)) {
    throw new Error('Phantom cambió la transferencia de prueba. SOLARA no la envió a Devnet.')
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

export async function checkDevnetPayment(receipt: DevnetReceipt, amountCents = 100): Promise<DevnetResult> {
  const amount = toUsdcMinorUnits(amountCents)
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
