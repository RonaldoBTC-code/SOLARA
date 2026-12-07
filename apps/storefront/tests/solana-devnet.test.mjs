import test from 'node:test'
import assert from 'node:assert/strict'
import { ComputeBudgetProgram, Keypair, PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js'
import { Buffer } from 'buffer'
import bs58 from 'bs58'
import { buildDevnetTransfer, isDevnetReceipt, matchesDevnetTransfer } from '../src/lib/solana-devnet.ts'

test('checkout builds one direct 1 USDC Devnet transfer to the fixed demo recipient', () => {
  const payer = Keypair.generate().publicKey
  const reference = Keypair.generate().publicKey
  const transaction = buildDevnetTransfer(payer, reference, PublicKey.default.toBase58())
  assert.ok(transaction.feePayer.equals(payer))
  assert.equal(transaction.instructions.length, 3)
  const transfer = transaction.instructions[2]
  assert.equal(transfer.programId.toBase58(), 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
  assert.equal(transfer.keys[1].pubkey.toBase58(), '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')
  const [recipientTokenAccount] = PublicKey.findProgramAddressSync([
    new PublicKey('Wdip4qTLHXX7rLQxx31HnmLf55GJzMNXyCJB8ko7ZoJ').toBytes(),
    transfer.programId.toBytes(), transfer.keys[1].pubkey.toBytes(),
  ], new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'))
  assert.ok(transfer.keys[2].pubkey.equals(recipientTokenAccount))
  assert.deepEqual(transfer.keys[4], { pubkey: reference, isSigner: false, isWritable: false })
  assert.deepEqual([...transfer.data], [12, 64, 66, 15, 0, 0, 0, 0, 0, 6])
})

test('accepts Phantom assertions and rejects unrelated instructions or fee changes', () => {
  const payer = Keypair.generate().publicKey
  const reference = Keypair.generate().publicKey
  const build = () => buildDevnetTransfer(payer, reference, PublicKey.default.toBase58())
  const expected = build()
  const assertion = new TransactionInstruction({
    programId: new PublicKey('L2TExMFKdjpN9kozasaurPirfHy9P8sbXoAN1qA3S95'),
    keys: [{ pubkey: payer, isWritable: false, isSigner: false }],
    data: Buffer.alloc(1),
  })
  assert.ok(matchesDevnetTransfer(expected, build().add(assertion)))
  assert.equal(matchesDevnetTransfer(expected, build().add(SystemProgram.transfer({
    fromPubkey: payer, toPubkey: Keypair.generate().publicKey, lamports: 1,
  }))), false)
  const higherFee = build()
  higherFee.instructions[1] = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1000 })
  assert.equal(matchesDevnetTransfer(expected, higherFee), false)
})

test('encodes the CJ checkout total in USDC and rejects a changed amount', () => {
  const payer = Keypair.generate().publicKey
  const reference = Keypair.generate().publicKey
  const blockhash = PublicKey.default.toBase58()
  const transaction = buildDevnetTransfer(payer, reference, blockhash, 1184)
  assert.equal(transaction.instructions[2].data.readBigUInt64LE(1), 11_840_000n)
  assert.equal(matchesDevnetTransfer(transaction, buildDevnetTransfer(payer, reference, blockhash)), false)
  assert.throws(() => buildDevnetTransfer(payer, reference, blockhash, 11.84), RangeError)
})

test('restores only well-formed Devnet receipts', () => {
  const receipt = {
    signature: bs58.encode(new Uint8Array(64)),
    payer: Keypair.generate().publicKey.toBase58(),
    reference: Keypair.generate().publicKey.toBase58(),
    lastValidBlockHeight: 10,
  }
  assert.equal(isDevnetReceipt(receipt), true)
  assert.equal(isDevnetReceipt({ ...receipt, signature: 'invalid' }), false)
  assert.equal(isDevnetReceipt({ ...receipt, payer: 'invalid' }), false)
  assert.equal(isDevnetReceipt({ ...receipt, lastValidBlockHeight: -1 }), false)
})
